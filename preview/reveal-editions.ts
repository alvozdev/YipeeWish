type Gesture = 'tap' | 'pull' | 'rotate' | 'swipe' | 'hold';
type Move = 'left' | 'right' | 'up' | 'down' | 'turn' | 'fold' | 'iris' | 'glow' | 'break';
type Piece = readonly [Move, string];
type Colors = readonly [string, string, string, string];
type Design = readonly [string, string, Gesture, string, Colors, string, ...Piece[]];
export interface EditionOpening {
  id: string;
  label: string;
  gesture: Gesture;
  hint: string;
  preview(): string;
  mount(host: HTMLElement, opts?: { reducedMotion?: boolean }): EditionOpeningRun;
}
export interface EditionOpeningRun {
  seek(progress: number): void;
  open(): Promise<void>;
  destroy(): void;
}
const ink = '#262022', paper = '#f6ecd6', brass = '#edcb83', wine = '#792d43';
const emerald = '#163c36', midnight = '#192c49', clay = '#b04d3a', lilac = '#9b789c';
const p = (d: string, f = 'none', s = 'none', w = 1) => '<path d="' + d + '" fill="' + f + '" stroke="' + s + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
const c = (x: number,y: number,r: number,f: string,s = 'none',w = 1) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
const r = (x:number,y:number,w:number,h:number,f:string,rad=6,s='none') => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="'+f+'" stroke="'+s+'"/>';
const rot = (d:number, markup:string, x=160, y=128) => '<g transform="rotate('+d+' '+x+' '+y+')">'+markup+'</g>';
const star = (x:number,y:number,n:number,f:string) => p('M'+x+' '+(y-n)+'q0 '+n+' '+n+' '+n+'q-'+n+' 0 -'+n+' '+n+'q0 -'+n+' -'+n+' -'+n+'q'+n+' 0 '+n+' -'+n,f);
const line = (d:string,f=brass,w=1) => p(d,'none',f,w);
const paperBlock = (x:number,y:number,w:number,h:number,color=paper) => r(x,y,w,h,color,4)+line('M'+(x+8)+' '+(y+h-8)+'h'+(w-16),ink,.7);
const hardware = (x:number,y:number) => c(x,y,4,brass)+c(x,y,1.5,ink);
const palette = (b:string,hi:string,lo:string,mark=brass): Colors => [b,hi,lo,mark];
const dial = (color:string, ring=brass) => c(160,128,77,color,ring,2)+c(160,128,67,'none',ring)+Array.from({length:24},(_,i)=>rot(i*15,line('M160 54v'+(i%6===0?9:4),ring))).join('');
const plinth = (fill:string) => r(68,191,184,14,fill,3)+line('M85 198h148',brass,.8);
const designs: readonly Design[] = [
  ['ribbon-pull','Ribbon gift','pull','Pull the ribbon upward to open',palette(wine,'#e28b85','#380e21'),r(67,88,186,112,'#641b32',8)+r(75,99,170,94,'#a74456',4)+line('M75 108h170',brass),
    ['up',r(53,74,214,39,'#874258',5)+r(145,76,31,122,brass,2)+p('M160 87C102 90 110 43 146 62L160 78C220 30 229 92 160 87',wine,brass,3)+c(160,84,12,brass)]],
  ['wax-seal','Wax seal','tap','Tap the wax to break the seal',palette('#d7ae82',paper,'#413119',wine),r(55,62,210,136,'#d6b17e',7)+line('M59 189l103-86 100 86',wine),
    ['fold',p('M56 63h208l-93 79q-10 8-22 0z','#e7ca98',wine,1.5)],
    ['break',c(160,141,26,wine,brass,2)+c(160,141,20,'none','#c96a65')+star(160,141,12,brass)]],
  ['sliding-drawer','Cabinet drawer','pull','Pull the brass handle upward',palette(emerald,'#729d81','#251c15'),r(58,70,204,134,'#38251d',11)+r(68,81,184,112,'#201916',6)+hardware(74,76)+hardware(246,76),
    ['up',r(70,95,180,91,'#78452d',5,brass)+line('M80 112h156M80 173h156','#ae7d55')+p('M139 137q0 19 21 19t21-19','none',brass,5)+hardware(139,137)+hardware(181,137)]],
  ['paper-fold','Folded paper','pull','Lift the folded corner',palette('#bb6856',paper,'#8a3429',ink),p('M92 47h120l32 37v119H92z','#eacaab',ink,1)+line('M106 158h37m-37 12h53m-53 12h33',clay),
    ['fold',p('M92 47h120l32 37-71 74z',paper,ink,1.5)+p('M212 47v37h32','#d09177',ink)+star(173,101,14,wine)]],
  ['cinema-iris','Cinema iris','rotate','Turn the iris clockwise',palette('#29313c','#757988','#111321'),dial('#160f1f'),
    ['iris',Array.from({length:7},(_,i)=>rot(i*360/7,p('M160 62a66 66 0 0 1 61 44l-58 32-18-19z','#403f56',brass,.8))).join('')+c(160,128,19,'#100e16',brass,1.5)]],
  ['sun-dial','Sun dial','rotate','Turn the sun clockwise',palette('#d47d49','#eec582','#7a302c',ink),dial('#d0a258',wine),
    ['turn',Array.from({length:12},(_,i)=>rot(i*30,p('M156 86l4-16 4 16z',wine))).join('')+c(160,128,39,'#f4d793',wine,2)+star(160,128,23,wine)]],
  ['vinyl-sleeve','Vinyl sleeve','pull','Slide the record upward',palette('#53675c','#aac195','#1f3133'),r(78,68,162,139,'#31232c',8),
    ['up',c(160,117,66,'#282531',brass)+[55,49,43,37].map(n=>c(160,117,n,'none','#6d626b')).join('')+c(160,117,23,clay)+c(160,117,4,paper)],
    ['down',r(78,126,162,80,'#ad583f',4,brass)+line('M88 186h142m-142 7h72',paper)+star(215,166,15,paper)]],
  ['viewfinder','Viewfinder','tap','Tap the shutter button',palette('#40517b','#98aac9','#1d243c'),r(57,87,206,112,'#24252c',13)+r(71,77,38,18,brass,4)+r(178,70,59,28,'#44465a',4)+r(195,77,21,13,'#c2a46a',2),
    ['iris',c(161,141,53,'#62586d',brass,2)+c(161,141,40,'#252744',brass)+c(161,141,26,'#496491','#a2a7c7')+c(149,127,9,'#a8b9d2')]],
  ['glass-portal','Glass portal','hold','Hold the glass to light the portal',palette('#315c75','#a1ddcc','#132845'),p('M86 205v-73a74 74 0 0 1 148 0v73z','#29445b',brass,3)+line('M76 205h168',brass,3),
    ['glow',p('M100 203v-69a60 60 0 0 1 120 0v69z','#609eab','#d9f3d8',2)+line('M110 181l95-79m-94 97 100-83','#d9f3d8',2)+star(160,124,23,paper)]],
  ['book-cover','Clothbound book','tap','Tap the cover to open the book',palette('#692d43','#bd827a','#321b2d'),paperBlock(67,64,182,139,'#d1ac80')+line('M162 72v124',wine),
    ['left',r(65,55,183,142,'#5e2b45',5,brass)+r(78,66,156,120,'none',3,brass)+line('M88 74v104',brass,1.5)+star(160,113,23,brass)+line('M132 150h56m-43 9h30',brass)]],
  ['lantern','Lantern','hold','Hold the lantern until it glows',palette('#785451','#ce8264','#362337'),p('M144 69a16 16 0 0 1 32 0v8h-32z','none',brass,3)+p('M104 91l19-16h74l19 16-10 87-22 24h-48l-22-24z','#d87550',brass,2)+plinth('#6c3934'),
    ['glow',p('M126 95h68l-10 83h-48z','#f0b67d','#743833',1.5)+p('M160 163q-25-7 0-50 27 43 0 50','#fff1ad','#b84435')+line('M151 94v83m18-83v83',brass,1.3)]],
  ['paper-tear','Torn letter','swipe','Swipe left to tear the strip',palette('#b05a62','#f2cdb6','#582f38',wine),r(65,65,190,130,paper,5,wine)+line('M94 96h132m-132 16h62m-62 54h112',clay),
    ['left',p('M59 117H255l-10 9 10 8-10 7 10 8H59l10-8-10-8 10-8z','#b45059',wine)+line('M78 133h161',paper,1.5)+line('M105 124l-11 9 11 9',paper,2)]],
  ['matchbox','Matchbox','swipe','Slide the sleeve to the left',palette(emerald,'#9b9c68','#49322c'),r(65,84,190,98,'#5c482e',9,brass)+r(72,93,178,79,'#b8945f',5),
    ['left',r(62,83,174,101,'#2a5050',6,brass)+r(76,95,146,76,'none',3,brass)+star(150,130,26,brass)+line('M118 159h64',brass,2)]],
  ['silk-wrap','Silk wrap','pull','Lift the silk knot to unwrap',palette(lilac,'#e2b4ae','#5b456b'),r(80,76,160,110,'#796086',12,brass),
    ['up',p('M81 106q43-36 72 11 32-50 83-27l-23 76q-31-19-58-13-27 27-66 20z','#bd87a1',paper,1.5)+p('M152 125q-82-26-52-51 28-8 56 42 37-53 57-27 16 19-52 37l26 30-35-19-34 14z','#a46f91',brass,2)+c(156,125,12,brass)]],
  ['star-map','Star map','rotate','Turn the constellation clockwise',palette(midnight,'#7083aa','#141c37'),dial('#253453','#a8abc9'),
    ['turn',c(160,128,55,'#223756',brass)+line('M123 122l20-23 21 35 33 16m-33-16 15-38','#a9c7d8')+[[123,122],[143,99],[164,134],[197,150],[179,96]].map(([x,y],i)=>star(x,y,i===2?9:5,brass)).join('')]],
  ['music-box','Music box','tap','Tap the brass catch to open',palette('#85553c','#c4a77a','#2e2528'),r(70,124,180,69,'#4d3028',8,brass)+plinth('#3e2b28')+line('M83 169h152','#926759',3),
    ['fold',r(63,84,194,51,'#90604b',6,brass)+r(75,93,170,30,'none',3,brass)+star(160,108,14,brass)],
    ['down',r(148,125,24,22,brass,4)+c(160,136,4,ink)]],
  ['window-shutters','Window shutters','swipe','Swipe left to open the shutters',palette('#477669','#a0b08c','#243d35'),r(73,53,174,154,'#263f46',5,brass)+star(160,117,24,brass)+line('M160 55v148M76 128h168','#969d88',3),
    ['left',r(74,56,85,146,'#728670',3,brass)+Array.from({length:8},(_,i)=>line('M82 '+(69+i*16)+'h68','#3d655b',3)).join('')+hardware(147,128)],
    ['right',r(160,56,85,146,'#728670',3,brass)+Array.from({length:8},(_,i)=>line('M169 '+(69+i*16)+'h67','#3d655b',3)).join('')+hardware(172,128)]],
  ['ticket-stub','Ticket stub','swipe','Swipe left to tear off the stub',palette('#b67544','#e6ad6f','#4b2a29'),r(67,87,185,81,'#e8a96b',8,wine)+line('M144 107h86m-86 40h86',wine)+star(192,128,12,wine),
    ['left',p('M65 87h69v16q-8 5 0 11v27q-8 5 0 11v16H65q-10-13-10-21 15-19 0-37 0-13 10-23z','#f3cf81',wine,1.5)+line('M80 111h34m-34 32h34',wine)+star(98,127,9,wine)]],
  ['kaleidoscope','Kaleidoscope','rotate','Turn the prism clockwise',palette('#6b486b','#c79acc','#302741'),dial('#241d35','#cfa5aa'),
    ['turn',Array.from({length:8},(_,i)=>rot(i*45,p('M160 128l-18-54 35 12z',[wine,brass,'#72a2a0',lilac][i%4])+p('M160 127l-18-53-16 22z','#49354a',brass,.6))).join('')+c(160,128,9,paper,ink)]],
  ['lift-elevator','Art Deco lift','pull','Pull upward to raise the lift gate',palette('#6b635a','#c7ba97','#2f2c2c'),r(78,48,164,163,'#40383c',5,brass)+line('M91 60h138v140H91z',brass,2)+star(160,128,18,brass),
    ['up',r(93,74,134,127,'#5c5259',2,brass)+Array.from({length:8},(_,i)=>line('M'+(100+i*17)+' 76v121',brass,1.8)).join('')+p('M151 169h18v8h-18z',brass)]],
];

let sequence = 0;
const ease = (t: number) => 1 - Math.pow(1-t,3);
const limit = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
function svg(d: Design, uid: string, live: boolean) {
  const [, , , , [base, light, shade, mark], body, ...moving] = d;
  const bg = 'yw-ed-bg-' + uid;
  const layers = moving.map(([move, art]) => '<g data-ed-move="'+move+'">'+art+'</g>').join('');
  const border = line('M52 57H36v17m232-17h16v17M36 181v17h16m232-17v17h-16',mark,1.3);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 320 256" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" style="display:block;overflow:visible">'
    + '<defs><radialGradient id="'+bg+'" cx=".45" cy=".31" r=".75"><stop stop-color="'+light+'"/><stop offset=".54" stop-color="'+base+'"/><stop offset="1" stop-color="'+shade+'"/></radialGradient></defs>'
    + '<g'+(live?' data-ed-world':'')+'>'+r(21,28,278,201,'url(#'+bg+')',17)+r(28,35,264,187,'none',13,mark)+border
    + '<ellipse cx="160" cy="208" rx="100" ry="8" fill="'+shade+'" opacity=".35"/>'
    + '<g data-ed-base>'+body+'</g>'+layers+'</g></svg>';
}
function motion(kind: Move, t: number): [string, number] {
  const start = t*.36+ease(t)*.64;
  switch(kind) {
    case 'left': return ['translate('+(-210*start)+' '+(-13*t)+') rotate('+(-10*t)+' 160 128)',1-t*.72];
    case 'right': return ['translate('+(210*start)+' '+(-13*t)+') rotate('+(10*t)+' 160 128)',1-t*.72];
    case 'up': return ['translate(0 '+(-213*start)+') rotate('+(-6*t)+' 160 128)',1-t*.78];
    case 'down': return ['translate(0 '+(153*start)+')',1-t*.87];
    case 'turn': return ['rotate('+(105*start)+' 160 128) translate('+(-64*t*t)+' '+(-8*t)+')',1-t*t];
    case 'fold': return ['translate('+(-42*start)+' '+(-32*t)+') translate(160 92) scale('+Math.max(.04,1-start*.84)+' '+Math.max(.04,1-start*.9)+') translate(-160 -92)',1-t*.85];
    case 'iris': return ['translate(160 128) rotate('+(72*start)+') scale('+(1+start*.87)+') translate(-160 -128)',1-t*t];
    case 'glow': return ['translate(160 128) scale('+(1+start*.4)+') translate(-160 -128)',1-t*t*t];
    case 'break': return ['translate('+(35*start)+' '+(-37*start)+') rotate('+(45*start)+' 160 141)',1-t*.92];
  }
}
function mount(d: Design, host: HTMLElement, opts?: { reducedMotion?: boolean }): EditionOpeningRun {
  const win = host.ownerDocument.defaultView;
  const shell = host.ownerDocument.createElement('div');
  shell.dataset.editionOpening = d[0];
  shell.setAttribute('aria-hidden','true');
  Object.assign(shell.style, { position:'absolute', inset:'0', display:'grid', placeItems:'center', pointerEvents:'none', transformOrigin:'50% 50%' });
  shell.innerHTML = svg(d, String(++sequence), true);
  host.appendChild(shell);
  const layers = [...shell.querySelectorAll<SVGGElement>('[data-ed-move]')];
  const base = shell.querySelector<SVGGElement>('[data-ed-base]');
  const reduced = opts?.reducedMotion ?? win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let progress = 0;
  let raf: number | undefined;
  let settle: (() => void) | undefined;
  let promise: Promise<void> | undefined;
  let dead = false;
  const paint = (n: number) => {
    const t = limit(n);
    for (const el of layers) {
      const [transform, alpha] = motion(el.dataset.edMove as Move,t);
      el.setAttribute('transform',transform);
      el.style.opacity = String(alpha);
    }
    if (base) base.style.opacity = String(1-.36*t);
    shell.style.opacity = String(1-ease(limit((t-.38)/.62)));
    shell.style.transform = d[2] === 'hold' ? 'scale('+(1+.065*t)+')' : '';
  };
  const finish = () => {
    if (raf !== undefined) win?.cancelAnimationFrame(raf);
    shell.remove();
    dead = true;
    settle?.();
    settle = undefined;
  };
  return {
    seek(n) {
      if (dead || promise || reduced) return;
      progress = .33*limit(n);
      paint(progress);
    },
    open() {
      if (promise) return promise;
      if (dead || reduced || !win?.requestAnimationFrame) { finish(); return Promise.resolve(); }
      promise = new Promise<void>((resolve) => {
        settle = resolve;
        const start = win.performance.now();
        const duration = d[2] === 'hold' ? 680 : 560;
        const tick = (now: number) => {
          const t = limit((now-start)/duration);
          paint(progress + (1-progress)*t);
          if (t === 1) finish(); else raf = win.requestAnimationFrame(tick);
        };
        raf = win.requestAnimationFrame(tick);
      });
      return promise;
    },
    destroy: finish,
  };
}
export const editionOpenings: readonly EditionOpening[] = designs.map((d) => ({
  id:d[0], label:d[1], gesture:d[2], hint:d[3],
  preview: () => svg(d, 'tile-'+String(++sequence), false),
  mount: (host,opts) => mount(d,host,opts),
}));
const byId = new Map(editionOpenings.map((entry)=>[entry.id,entry]));
export function editionOpening(id: string): EditionOpening | undefined { return byId.get(id); }
