import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

type Palette = { bg:string; surface:string; ink:string; accent:string };
type Engine = { presets: Record<string,Palette>; contrast:(t:Palette)=>string; ratio:(a:string,b:string)=>number; labelColor:(a:string)=>string };
const src = readFileSync(new URL('../public/appearance.js',import.meta.url),'utf8');
const prolog = src.slice(0,src.indexOf('  let saved;'));
const {presets,contrast,ratio,labelColor} = vm.runInNewContext(prolog+' return {presets,contrast,ratio,labelColor}; })();',{location:{pathname:'/'}}) as Engine;

test('all appearance presets keep readable text and controls',()=>{
  assert.equal(Object.keys(presets).length,5);
  for(const t of Object.values(presets)) {
    assert.equal(contrast(t),'');
    assert.ok(ratio(t.accent,labelColor(t.accent)) >= 4.5);
  }
});
test('custom gray accent selects a true black CTA label without recoloring accent',()=>{
  const t={ bg:'#ffffff',surface:'#fafafa',ink:'#17181a',accent:'#7c7c7c' };
  assert.equal(contrast(t),'');
  assert.equal(labelColor(t.accent),'#000000');
  assert.ok(ratio(t.accent,'#17181a') < 4.5);
  assert.ok(ratio(t.accent,labelColor(t.accent)) >= 4.5);
  assert.match(contrast({...t,ink:t.bg}),/text contrast/);
  assert.match(contrast({...t,accent:t.bg}),/accent contrast/);
});
test('recipient route never writes appearance preferences or registers UI',()=>{
  assert.doesNotThrow(()=>vm.runInNewContext(src,{location:{pathname:'/card/'}}));
});
