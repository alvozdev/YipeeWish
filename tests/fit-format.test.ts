import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptRestingElement, originFormat, placeInFormat, positionInFormat, restingBounds, type FormatPlacement } from '../src/engine/fit-format';
import { FORMATS, type El, type FormatId, type ImageEl, type TextEl } from '../src/engine/types';

const photo: ImageEl = { type: 'image', id: 'p', src: '/test.png', mask: 'polaroid', x: 0, y: 0, w: 432, h: 648, rot: 35, opacity: .8, anim: { in: 'drop', delay: .25, loop: 'float' } };
function isInside(e: El, target: FormatId) {
  const {w,h} = FORMATS[target], b = restingBounds(e);
  assert(e.x + b.left >= -1e-6 && e.x + b.right <= w + 1e-6);
  assert(e.y + b.top >= -1e-6 && e.y + b.bottom <= h + 1e-6);
}

test('rotated Polaroid includes the asymmetric matte; resize or reposition before it clips', () => {
  const e = { ...photo, x: 1830, y: 1060 };
  const nominal = restingBounds({...e, mask:'rounded'});
  const matte = restingBounds(e);
  assert.equal((matte.bottom - nominal.bottom).toFixed(2), '83.16');
  adaptRestingElement(e, 'story', 'landscape');
  isInside(e,'landscape');
  assert.equal(e.w, photo.w);
  assert.deepEqual(e.anim, photo.anim);
  assert.equal(e.rot, 35);
  assert.equal(e.opacity, .8);
});

test('original edge bleed is unchanged; fitting a new format is repeatable, with no source mutation', () => {
  const origin = 'story', reference = { ...photo, x: 1080, y: 1920 };
  const frozen = structuredClone(reference);
  adaptRestingElement(reference, origin, origin);
  assert.deepEqual(reference, frozen);
  const built = (target: FormatId) => {
    const {w,h} = FORMATS[target];
    const e = { ...reference, x: w, y: h };
    adaptRestingElement(e, origin, target);
    return e;
  };
  const wide = built('landscape');
  isInside(wide,'landscape');
  assert.deepEqual(built('story'), frozen);
  assert.deepEqual(built('landscape'), wide);
  assert.deepEqual(reference, frozen);
});

test('manual positions are independent across format changes and old drafts keep their source format', () => {
  const stored: FormatPlacement = { x: .23, y: .9 };
  assert.equal(originFormat('story', undefined, stored), 'story');
  placeInFormat(stored,'landscape','story',{x:.9,y:.2});
  assert.deepEqual(positionInFormat(stored,'landscape'),{x:.9,y:.2});
  assert.equal(positionInFormat(stored,'postcard')?.x,.23);
  assert.equal(positionInFormat(stored,'story')?.y,.9);
  const edge = {...photo,x:1920,y:1080};
  adaptRestingElement(edge, 'story', 'landscape', null, true);
  assert.equal(edge.x,1920);
  assert.equal(edge.y,1080);
});

test('text and shapes remain inside every destination even when oversized and rotated', () => {
  const text: TextEl = {type:'text',id:'t',x:0,y:0,w:2500,h:1000,rot:-42,text:'Long title — Привет!',font:'nunito',size:200,color:'#fff',stroke:{color:'#000',width:4},anim:{in:'type'}};
  for (const target of Object.keys(FORMATS) as FormatId[]) {
    const source = target === 'card' ? 'story' : 'card';
    const {w,h} = FORMATS[target];
    const e = structuredClone({...text,x:w*.99,y:h*.99});
    adaptRestingElement(e,source,target);
    isInside(e,target);
    assert.equal(e.text,text.text);
    assert.deepEqual(e.anim,text.anim);
    assert(Math.abs(e.size / e.w - text.size / text.w) < 1e-9);
    const shape: El = { type:'shape', id:'s', shape:'circle', fill:{type:'solid',color:'#fff'}, x:0,y:h,w:500,h:500,rot:42 };
    adaptRestingElement(shape,source,target);
    isInside(shape,target);
  }
});
