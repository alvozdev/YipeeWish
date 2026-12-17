"""Original YippeeWish mixes. Python 3, NumPy, SciPy, ffmpeg+libmp3lame.
Reproduce: python render.py ./audio
Every tone/noise burst is synthesized here; no recordings or sampled instruments.
"""
import subprocess,sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io.wavfile import write

SR=44100
R=np.random.default_rng(20261217)
TWOPI=2*np.pi
def sine(p): return np.sin(TWOPI*p)
def noise(t): return R.uniform(-1,1,len(t))
def hz(n): return 440*2**((n-69)/12)
def cut(t, on=.004, off=.06): return np.minimum(1,t/on)*np.clip((t[-1]-t)/off,0,1)
def band(x,f1,f2): return signal.sosfilt(signal.butter(2,[f1,f2],fs=SR,btype='bandpass',output='sos'),x)
def partial(p, weights): return sum(w*sine(p*(i+1)) for i,w in enumerate(weights) if w)
def synth(v,n,d):
    f=hz(n)
    tail={'plk':.42,'ep':.37,'cel':.65,'string':.37,'organ':.1,'vibe':.42,'brass':.09}.get(v,.065)
    t=np.arange(max(128,round((d+tail)*SR)))/SR;p=t*f
    if v=='plk':
        # Karplus–Strong style comb response with damped harmonics and pick transient.
        harmonics=sum(((-1)**(k//2))*k**-1.37*np.exp(-t*(1.45+k*.82))*sine(k*p+k*k*.012) for k in range(1,min(25,int(17000/f))))
        y=.84*harmonics+.13*band(noise(t),800,5500)*np.exp(-t*110)
        return y*cut(t,.004,.18)
    if v=='ep':
        y=.80*sine(p+.54*np.exp(-7*t)*sine(3.0004*p))+.15*sine(2.0015*p)*np.exp(-3*t)+.07*sine(6.918*p)*np.exp(-16*t)
        return y*np.exp(-t*2.1)*cut(t,.010,.24)*(1+.12*sine(t*4.3))
    if v=='cel':
        y=.77*sine(p)+.25*sine(2.007*p)*np.exp(-2*t)+.16*sine(4.01*p)*np.exp(-6*t)+.10*sine(5.42*p)*np.exp(-13*t)
        return y*np.exp(-t*3.3)*cut(t,.003,.2)
    if v=='string':
        y=sum(partial(p*det+.029*sine(t*5.1+det)+det*1.37,[1,.41,.29,.20,.13,.09,.09,.05]) for det in [.996,.999,1.002,1.006])/5.7
        return y*cut(t,min(.24,d*.46),.30)*(.9+.1*sine(t*.67))
    if v=='vibe':
        y=.80*sine(p)+.13*sine(4.010*p)*np.exp(-5*t)
        return y*np.exp(-t*1.95)*cut(t,.009,.18)*(1+.25*sine(t*5.2))
    if v=='organ':
        return .64*partial(p,[1,.43,.52,.15,0,.10])*cut(t,.016,.1)
    if v=='brass':
        env=np.minimum(1,t/.028)*(.61+.39*np.exp(-t*4.1))
        return partial(p+.020*sine(t*6.1),[.73,.40,.24,.13,.10,.06])*env*cut(t,.008,.082)
    if v=='pulse':
        y=.6*partial(p,[1,0,.25,0,.10,0,.043])+.18*sine(p*.997)
        return y*(.58+.42*np.exp(-t*20))*cut(t,.012,.06)
    if v in ('bass','round','sub'):
        weights={'bass':[.75,.39,.22,.09,.05],'round':[.92,.17,.05],'sub':[1,.13]}[v]
        return partial(p,weights)*(.48+.52*np.exp(-t*7))*cut(t,.008,.060)
    if v=='kick':
        phase=47*t+5.5*(1-np.exp(-33*t))
        return .94*sine(phase)*np.exp(-t*15)*cut(t,.002,.025)
    if v=='snare':
        return (.83*band(noise(t),950,7500)*np.exp(-t*22)+.24*sine(178*t)*np.exp(-t*42))*cut(t,.003,.04)
    if v=='hat':
        return 1.1*band(noise(t),6300,14200)*np.exp(-t*35)*cut(t,.004,.04)
    if v=='brush':
        return 1.3*band(noise(t),2200,8100)*np.exp(-t*15)*cut(t,.017,.055)
    if v=='shaker':
        return 1.5*band(noise(t),3400,11100)*np.exp(-t*25)*cut(t,.012,.04)
    if v in ('conga','wood'):
        f0=193 if v=='conga' else 875
        return (.66*sine(f0*t+.26*(1-np.exp(-46*t)))+.18*sine(f0*1.61*t)+.12*band(noise(t),1100,5000))*np.exp(-t*(24 if v=='conga' else 52))*cut(t,.003,.025)
    raise ValueError(v)

class Mix:
    def __init__(self,bpm,bars=8,beats=4,room=.18):
        self.bpm=bpm;self.spb=60/bpm;self.beats=beats;self.room=room
        self.n=round(bars*beats*self.spb*SR)
        self.l=np.zeros((self.n,2)); self.rev=np.zeros_like(self.l)
    def add(self,v,b,n,d,g=.4,pan=0,wet=1):
        y=synth(v,n,d*self.spb)*g
        y=y[:,None]*np.sqrt([.5*(1-pan),.5*(1+pan)])
        at=round(b*self.spb*SR)%self.n; k=min(len(y),self.n-at)
        self.l[at:at+k]+=y[:k];self.rev[at:at+k]+=wet*y[:k]
        if k<len(y): self.l[:len(y)-k]+=y[k:];self.rev[:len(y)-k]+=wet*y[k:]
    def chord(self,v,b,notes,d,g,pan=0,roll=.012):
        for i,n in enumerate(notes): self.add(v,b+i*roll,n,d,g*(1-i*.075),pan+(i-(len(notes)-1)/2)*.10)
    def phrase(self,v,offset,notes,g=.44,pan=0):
        for i,row in enumerate(notes):
            b,n,d,*level=row; self.add(v,offset+b,n,d,g*(level[0] if level else 1),pan+(.06 if i%2 else -.06))
    def hit(self,v,b,g,d=.14,pan=0): self.add(v,b,45,d,g,pan,0 if v=='kick' else .34)
    def output(self,path):
        l=self.l
        for del_,g,swap in [(.029,.31,True),(.057,.25,False),(.091,.17,True),(.131,.16,False),(.198,.11,True),(.277,.075,False),(.407,.042,True)]:
            l+=np.roll(self.rev[:,::-1] if swap else self.rev,round(del_*SR),axis=0)*g*self.room
        # High-pass only below the musical range; circular padding avoids filter state jumps.
        pad=SR; wrap=np.vstack((l[-pad:],l,l[:pad]))
        l=signal.sosfiltfilt(signal.butter(2,36,fs=SR,btype='highpass',output='sos'),wrap,axis=0)[pad:-pad]
        rms=np.sqrt(np.mean(l*l))
        l*=.089/rms
        l=.79*np.tanh(l/.79)
        wav=path.with_suffix('.wav')
        write(wav,SR,np.int16(l*32767))
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-map_metadata','-1','-c:a','libmp3lame','-b:a','64k','-joint_stereo','1',str(path.with_suffix('.mp3'))],check=True)
        dec=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path.with_suffix('.mp3')),'-f','s16le','-']),dtype='int16').reshape(-1,2)/32768
        peak=np.max(np.abs(dec)); seam=np.max(np.abs(dec[0]-dec[-1]))
        assert len(dec)==self.n and peak<.97 and seam<.11 and np.sqrt(np.mean(dec**2))>.05,(len(dec),self.n,seam,peak)
        print(path.name,f'{self.n/SR:.3f}s',f'{peak:.3f} peak',f'{seam:.4f} seam',flush=True)

def mirrorball():
    m=Mix(122)
    chords=[[57,60,64,67],[55,60,64,69],[55,59,62,67],[55,59,64,67],[53,57,60,64],[55,58,62,65],[57,60,64,67],[56,59,62,65]]
    roots=[45,41,43,40,41,43,45,40]
    for i,(c,r) in enumerate(zip(chords,roots)):
        b=i*4
        for j in range(4):
            m.hit('kick',b+j,.46);m.hit('hat',b+j+.52,.26,.19,.3)
            if j%2:m.hit('snare',b+j+.014,.31,.18,-.17)
        m.phrase('bass',b,[(0,r,.31),(.53,r+12,.26),(1,r,.32),(1.76,r+7,.15),(2,r,.31),(2.52,r+12,.22),(3,r,.3),(3.76,roots[(i+1)%8]+1,.15)],.35)
        for off,g in [(.76,.11),(1.51,.13),(2.76,.12),(3.52,.17)]:m.chord('plk',b+off,c,.13,g,-.30,.009)
        if i%2==0:m.chord('string',b+1.82,c[1:],1.80,.095,.21)
    m.phrase('brass',0,[(.52,76,.31),(1.24,79,.22),(1.77,81,.59),(3.49,79,.24),(4.52,76,.48),(6.73,72,.34),(8.50,74,.35),(9.28,79,.49),(10.78,83,.50),(12.51,81,.33),(14.51,76,.44),(16.52,77,.38),(17.21,81,.31),(17.78,84,.65),(20.50,82,.37),(22.5,77,.44),(24.5,76,.31),(25.27,79,.30),(25.76,81,.81),(28.27,80,.54),(30.52,77,.61)],.24,.13)
    return m

def woodland():
    m=Mix(111,beats=3,room=.26)
    chords=[[43,50,59,62,67],[42,50,57,62,66],[40,47,55,59,64],[36,48,55,60,64],[43,50,59,62,67],[45,52,57,60,64],[48,55,60,64,67],[38,50,57,60,66]]
    for i,c in enumerate(chords):
        b=i*3
        for j,(off,k) in enumerate(zip([0,.54,1.01,1.52,2.03,2.55],[0,1,2,3,4,2])):m.add('plk',b+off,c[k],.66,[.32,.20,.19,.23,.25,.16][j],-.24+(k-.5)*.08)
        m.add('string',b+.07,c[0]+12,2.52,.088,.30)
    m.phrase('plk',0,[(.28,71,.9),(1.31,74,.54),(2.27,79,.91),(3.89,78,1.23),(5.24,74,.62),(6.75,71,1.12),(8.23,67,.62),(9.72,72,1.27),(11.23,76,.61),(12.26,74,1.16),(13.74,71,.67),(15.79,72,1.03),(17.27,76,.62),(18.7,79,1.3),(20.2,76,.68),(21.49,74,.68),(22.65,69,1.1)],.34,.19)
    return m

def velvet():
    m=Mix(84)
    chords=[[49,54,57,61,64],[47,53,57,61,64],[45,49,56,59,64],[44,54,59,63,66],[42,49,52,57,61],[47,51,57,61,64],[40,47,56,59,63],[44,54,59,63,66]]
    for i,c in enumerate(chords):
        b=i*4;c1=c[1:]
        m.chord('ep',b+.065,c1,1.15,.19,-.18,.025)
        m.chord('ep',b+1.71,c,1.58,.15,-.22,.019)
        m.chord('ep',b+3.22,c1[:3],.51,.11,-.14)
        m.phrase('round',b,[(0,c[0]-12,1.09), (1.73,c[0]-12,.57),(2.66,c[1]-12,.7),(3.70,chords[(i+1)%8][0]-12,.24)],.31)
        for off,g in [(0,.33),(1.75,.18),(2.62,.25)]:m.hit('kick',b+off,g)
        for off in [1.05,3.08]:m.hit('snare',b+off,.27,.18,-.25)
        for off,g in [(.63,.13),(1.64,.065),(2.22,.12),(3.24,.12),(3.68,.08)]:m.hit('shaker',b+off,g,.16,.31)
    m.phrase('organ',0,[(.71,76,.6),(1.52,73,1.15),(3.47,69,1.18),(5.57,73,.74),(6.66,76,1.01),(8.49,78,.65),(9.45,76,.84),(11.51,68,1),(13.42,71,.9),(15.21,74,.81),(16.74,73,.75),(19.48,69,.8),(20.75,73,.7),(21.74,76,1.23),(24.49,75,.55),(25.4,80,.85),(27.31,78,.62),(29.25,75,.77),(30.46,71,1.25)],.161,.24)
    return m

def snow():
    m=Mix(118,beats=3,room=.45)
    chords=[[48,55,60,64,67],[53,57,60,64,69],[45,52,57,60,64],[43,55,59,62,65],[48,55,60,64,67],[41,53,57,60,64],[50,57,60,65,69],[43,55,59,62,65]]
    for i,c in enumerate(chords):
        b=i*3;m.add('plk',b,c[0],.5,.26,-.13)
        for off in [1,2]:m.chord('plk',b+off,c[1:4],.25,.14,-.20,.025)
        m.chord('string',b+.08,c[1:4],2.45,.093,.26)
        for g,off in [(.15,.5),(.18,1.51),(.16,2.52)]: m.hit('shaker',b+off,g,.19,.43)
    m.phrase('cel',0,[(0,79,.55),(.74,81,.35),(1.30,84,.62),(2.22,76,.64),(3.0,81,.63),(3.78,79,.38),(4.32,76,.61),(5.27,72,.52),(6,76,.59),(6.77,81,.43),(7.5,84,.5),(8.25,83,.63),(9,79,.81),(10,74,.66),(11,77,.55),(12,76,.54),(12.75,79,.46),(13.5,84,.54),(14.25,88,.7),(15,86,.56),(15.77,84,.47),(16.5,79,.76),(18,81,.57),(18.76,84,.4),(19.45,86,.54),(20.26,88,.62),(21,86,.58),(21.76,83,.63),(23,74,.65)],.23,.12)
    return m

def silver():
    m=Mix(74,room=.52)
    chords=[[38,50,57,60,65],[46,53,57,60,65],[41,53,60,64,67],[45,52,57,60,64],[43,50,58,62,65],[39,51,58,62,67],[46,53,58,62,72],[45,52,57,61,67]]
    for i,c in enumerate(chords):
        b=i*4
        m.chord('string',b-.06,c[:4],3.88,.15+i*.011,.01,.045)
        m.add('string',b+1.2,c[4],2.73,.13,.41)
        m.add('sub',b,c[0],3.7,.12,-.10)
        for off,n in zip([.39,1.52,2.72],[c[2],c[3],c[4]]):m.add('vibe',b+off,n,.67,.11,-.24)
        if i>3:m.hit('kick',b,.14,.49)
    m.phrase('string',0,[(.64,69,2.42),(3.02,72,1.32),(4.62,70,2.38),(7.18,65,.84),(8.43,69,1.61),(10.02,72,1.65),(12.16,76,2.32),(14.60,72,1.65),(16.26,74,2.42),(18.62,77,1.55),(20.14,79,2.73),(22.90,77,1.09),(24.31,74,1.61),(26.01,77,1.69),(28.20,76,1.25),(29.65,73,1.96)],.32,-.17)
    return m

def trio():
    m=Mix(142,room=.21)
    chords=[[50,53,57,60,64],[43,53,57,59,64],[48,52,55,59,64],[48,52,55,58,62],[53,57,60,64,67],[46,53,57,60,62],[47,50,54,57,62],[45,52,55,61,65]]
    walk=[[38,41,45,42],[43,47,50,47],[48,43,40,42],[48,46,43,40],[41,45,48,45],[46,45,43,46],[47,50,54,50],[45,43,40,37]]
    for i,c in enumerate(chords):
        b=i*4
        for j,n in enumerate(walk[i]):m.add('round',b+j,n,.63,[.32,.24,.28,.24][j],-.11)
        for off,g in [(.65,.13),(1.66,.09),(2.62,.14)]:m.chord('ep',b+off,c[1:],.52,g,-.26,.021)
        for off,g in [(0,.12),(1,.13),(1.66,.13),(2,.10),(3,.14),(3.66,.155)]:m.hit('brush',b+off,g,.19,.34)
        m.hit('snare',b+3.02,.13,.14,.16);m.hit('kick',b,.14)
    m.phrase('vibe',0,[(.65,69,.45),(1.2,72,.36),(1.63,76,.54),(2.65,74,.6),(3.64,72,.46),(4.72,71,.58),(5.64,67,.40),(6.12,74,.61),(7.42,76,.51),(8.66,79,.45),(9.23,76,.32),(9.66,74,.59),(10.46,71,.40),(11.4,67,.6),(12.52,64,1.18),(14.33,67,.52),(15.64,70,.43),(16.23,69,.42),(16.67,72,.34),(17.12,76,.43),(17.64,79,.66),(18.67,81,.5),(19.53,76,.48),(20.43,74,.55),(21.20,70,.47),(22.42,65,.72),(24.63,66,.37),(25,69,.4),(25.66,74,.59),(26.6,71,.57),(28.26,73,.71),(29.52,76,.40),(30.26,70,1.3)],.39,.14)
    return m

def neon():
    m=Mix(108,room=.32)
    chords=[[49,56,61,64,68],[45,52,57,61,64],[52,59,64,68,71],[47,54,59,63,66],[49,56,61,64,68],[45,52,57,61,64],[52,59,64,68,71],[47,54,59,63,66]]
    for i,c in enumerate(chords):
        b=i*4
        for j in range(8):
            off=j*.5;m.add('pulse',b+off+.045,c[1+[1,2,3,2,0,2,3,1][j]],.33,[.18,.105,.15,.12,.17,.13,.16,.075][j],(-.24 if j%2 else .21))
            if j%2:m.hit('hat',b+off,.23,.16,.32)
        m.chord('string',b+.10,c[1:4],3.31,.075,-.17)
        for j in [0,1.5,2,3.45]:m.add('sub',b+j,c[0]-12,.43,.43)
        for j in [0,1.5,2.5]:m.hit('kick',b+j,.40)
        for j in [1,3]:m.hit('snare',b+j+.009,.32,.19,-.20)
    m.phrase('pulse',0,[(.52,68,.42),(1.04,73,.53),(2.05,76,.75),(3.16,73,.40),(4.52,76,.45),(5.05,80,.58),(6.07,81,.74),(7.24,76,.68),(8.65,71,.55),(9.51,76,.52),(10.33,80,.83),(12.54,78,.70),(14.18,75,.95),(16.52,68,.42),(17.04,73,.53),(18.05,76,.75),(19.16,73,.40),(20.53,81,.62),(21.51,83,.46),(22.22,85,.83),(24.55,83,.45),(25.07,80,.73),(26.50,76,.62),(28.45,78,.64),(29.73,75,.48),(30.51,71,1.11)],.273,.05)
    return m

def mango():
    m=Mix(104,room=.22)
    chords=[[45,57,60,64,67],[50,57,60,65,69],[43,53,59,62,65],[48,55,60,64,67],[41,53,57,60,64],[46,53,57,62,65],[47,54,57,60,64],[52,56,59,62,65]]
    for i,c in enumerate(chords):
        b=i*4
        for j,off in enumerate([.43,.93,1.44,2.47,2.98,3.49]):
            m.add('plk',b+off,c[1+j%4],.31,[.23,.33,.21,.32,.22,.28][j],-.24+(j%2)*.10)
            m.add('plk',b+off+.013,c[1+(j+2)%4],.28,.17,-.16)
        m.phrase('round',b,[(0,c[0]-5,.47),(1.48,c[0]-12,.44),(2.5,c[0],.48),(3.5,chords[(i+1)%8][0]-12,.36)],.32)
        for off,g in [(0,.23),(.53,.16),(1.46,.28),(2.48,.16),(3.04,.28),(3.54,.22)]:m.hit('conga',b+off,g,.25,(-.33 if off<2 else .31))
        for off in ([0,1.5,3] if i%2==0 else [1,2]):m.hit('wood',b+off,.23,.10,.36)
        for j in range(8):m.hit('shaker',b+j*.5+.021,.145 if j%2 else .072,.16,-.31)
    m.phrase('brass',0,[(.5,76,.51),(1.53,79,.42),(2.21,81,.62),(3.44,84,.42),(4.52,81,.64),(6.53,77,.59),(8.43,74,.43),(9.26,77,.43),(10.23,79,.72),(11.56,83,.44),(12.46,84,.83),(14.49,79,.64),(16.46,76,.51),(17.54,81,.46),(18.22,84,.63),(19.44,86,.54),(20.53,82,.58),(22.48,77,.87),(24.49,78,.60),(26.01,74,.72),(28.52,76,.85),(30.44,68,1.13)],.22,.13)
    return m

if __name__=='__main__':
    out=Path(sys.argv[1] if len(sys.argv)>1 else 'audio');out.mkdir(parents=True,exist_ok=True)
    for id,fn in [('mirrorball',mirrorball),('woodland-postcard',woodland),('velvet-room',velvet),('snow-globe',snow),('silver-screen',silver),('after-hours-trio',trio),('neon-letter',neon),('mango-sunrise',mango)]:
        fn().output(out/id)
