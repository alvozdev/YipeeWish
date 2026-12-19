(() => {
  // Recipient and signing pages should not inherit a sender/viewer's editor theme.
  if (location.pathname === '/card' || location.pathname.startsWith('/card/')) return;
  const key = 'yw-appearance-v1';
  const presets = {
    graphite: { name: 'Graphite', bg:'#17181a', surface:'#202225', ink:'#f5f4f2', accent:'#ec9b8c' },
    gallery: { name: 'Gallery', bg:'#f5f6f8', surface:'#ffffff', ink:'#171c25', accent:'#315bb0' },
    cinema: { name: 'Cinema', bg:'#161a20', surface:'#20262e', ink:'#f4f5f5', accent:'#a6c2d9' },
    acid: { name: 'Acid Lime', bg:'#171b16', surface:'#212820', ink:'#f4f7e9', accent:'#d4fb36' },
    signal: { name: 'Signal Pink', bg:'#fff3f7', surface:'#fffafe', ink:'#32182a', accent:'#ae174f' },
  };
  const labels = { bg:'Background', surface:'Panels', ink:'Text', accent:'Accent' };
  const keys = Object.keys(labels);
  const hex = x => typeof x === 'string' && /^#[a-f0-9]{6}$/i.test(x);
  const luminance = x => x.slice(1).match(/../g).map(h => parseInt(h, 16) / 255)
    .map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4)
    .reduce((s,v,i) => s + v * [.2126,.7152,.0722][i], 0);
  const ratio = (a,b) => (Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
  const labelColor = accent => ['#17181a', '#ffffff', '#000000'].find(c => ratio(accent,c) >= 4.5);
  const contrast = t => !t || !keys.every(k=>hex(t[k])) ? 'Invalid colors.'
    : Math.min(ratio(t.ink,t.bg),ratio(t.ink,t.surface)) < 4.5 ? 'Increase text contrast on the background and panels.'
    : Math.min(ratio(t.accent,t.bg),ratio(t.accent,t.surface)) < 3 ? 'Increase accent contrast on the background and panels.'
    : !labelColor(t.accent) ? 'Choose an accent with a readable action label.' : '';
  const mix = (from,to,f) => '#'+from.slice(1).match(/../g).map((h,i)=>{
    const a=parseInt(h,16), b=parseInt(to.slice(1+2*i,3+2*i),16);
    return Math.round(a+(b-a)*f).toString(16).padStart(2,'0');
  }).join('');
  const mutedColor = t => {
    for (const f of [.28,.22,.16,.1,.05]) {
      const candidate=mix(t.ink,t.bg,f);
      if (Math.min(ratio(candidate,t.bg),ratio(candidate,t.surface)) >= 4.5) return candidate;
    }
    return t.ink;
  };
  const copy = t => Object.fromEntries(keys.map(k=>[k,t[k]]));

  let saved;
  try { saved=JSON.parse(localStorage.getItem(key)); } catch {}
  let mode = saved?.mode === 'custom' || Object.hasOwn(presets,saved?.mode) ? saved.mode : 'graphite';
  let custom = contrast(saved?.custom) ? null : copy(saved.custom);
  if (mode === 'custom' && !custom) mode = 'graphite';
  const root=document.documentElement;
  function apply(t, id) {
    root.dataset.ywTheme = id;
    root.dataset.ywTone = luminance(t.bg) > .45 ? 'light' : 'dark';
    for (const k of keys) root.style.setProperty('--yw-'+k,t[k]);
    root.style.setProperty('--yw-on',labelColor(t.accent));
    root.style.setProperty('--yw-muted',mutedColor(t));
    root.style.setProperty('--yw-readable-accent', Math.min(ratio(t.accent,t.bg),ratio(t.accent,t.surface)) >= 4.5 ? t.accent : t.ink);
  }
  function selected() { return mode === 'custom' ? custom : presets[mode]; }
  function persist() {
    try { localStorage.setItem(key,JSON.stringify({mode,custom})); return true; } catch { return false; }
  }
  apply(selected(),mode);
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.querySelector('header.top .wrap');
    if (!bar || typeof HTMLDialogElement === 'undefined') return;
    const button = document.createElement('button');
    button.type='button';
    button.className='yw-theme-switch';
    button.setAttribute('aria-label','Change theme');
    button.title='Change theme';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls','yw-appearance');
    button.innerHTML='<span class="yw-theme-mark"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 16.6 2.9 9.2A2 2 0 0 1 4.5 7l2.7-.5M13.6 4H9.7A2.7 2.7 0 0 0 7 6.7v11.6A2.7 2.7 0 0 0 9.7 21h7.6a2.7 2.7 0 0 0 2.7-2.7v-5.5M10.4 17.2h5.3"/><path d="M18.2 2.5c.25 2.6 1.35 3.71 4 4-2.65.29-3.75 1.4-4 4-.3-2.6-1.4-3.71-4-4 2.6-.29 3.7-1.4 4-4Z"/></svg></span>';
    bar.append(button);
    const d = document.createElement('dialog');
    d.id='yw-appearance';
    d.setAttribute('aria-labelledby','yw-theme-title');
    d.innerHTML='<div class="yw-theme-head"><h2 id="yw-theme-title">Appearance</h2><button type="button" data-theme-close>Close</button></div><p>Only the interface changes. Your card and downloads stay the same.</p><div class="yw-theme-picks"></div><div class="yw-theme-custom" hidden>'+keys.map(k=>'<label>'+labels[k]+' <input type="color" data-theme-key="'+k+'"></label>').join('')+'<p role="status" class="yw-theme-status"></p><div class="yw-theme-actions"><button type="button" data-theme-save>Save theme</button><button type="button" data-theme-reset>Reset colors</button></div></div>';
    document.body.append(d);
    const picks=d.querySelector('.yw-theme-picks'), panel=d.querySelector('.yw-theme-custom');
    const status=d.querySelector('.yw-theme-status'), save=d.querySelector('[data-theme-save]');
    const fields=[...panel.querySelectorAll('input')];
    let draft=null;
    function mark(id) { for (const p of picks.children) p.setAttribute('aria-pressed',String(p.dataset.palette===id)); }
    function customUI(next) {
      draft=next; panel.hidden=false; mark('custom');
      for (const input of fields) if (input.value!==draft[input.dataset.themeKey]) input.value=draft[input.dataset.themeKey];
      const error=contrast(draft);status.textContent=error || 'Text and controls meet contrast targets.';
      save.disabled=Boolean(error);
      if (!error) apply(draft,'custom');
    }
    for (const [id,t] of [...Object.entries(presets),['custom',{name:'Custom',accent:'#888888'}]]) {
      const p=document.createElement('button');
      p.type='button';p.dataset.palette=id;p.textContent=t.name;
      const s=document.createElement('span');
      s.className='yw-theme-swatch';s.style.background=t.accent;s.setAttribute('aria-hidden','true');
      p.prepend(s);picks.append(p);
      p.addEventListener('click',() => {
        if(id==='custom') { customUI(copy(custom || selected()));return; }
        mode=id;apply(selected(),mode);persist();d.close();
      });
    }
    for (const input of fields) input.addEventListener('input',()=>customUI({...draft,[input.dataset.themeKey]:input.value}));
    d.querySelector('[data-theme-reset]').addEventListener('click',()=>customUI(copy(presets.graphite)));
    d.querySelector('[data-theme-close]').addEventListener('click',()=>d.close());
    save.addEventListener('click',()=>{
      if(contrast(draft)) return;
      custom=copy(draft);mode='custom';apply(selected(),mode);
      if(persist()) d.close();else status.textContent='Theme applied for this page. This browser does not allow saving it.';
    });
    button.addEventListener('click',()=>{
      mark(mode);panel.hidden=true;
      d.showModal();
      if(mode==='custom') customUI(copy(custom));
    });
    d.addEventListener('close',()=>{draft=null;apply(selected(),mode);});
  }, {once:true});
})();
