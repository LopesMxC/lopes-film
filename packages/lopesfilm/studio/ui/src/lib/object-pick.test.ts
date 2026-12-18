import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_PICK, pickAfter, pickArgs } from './object-pick.ts';

test('a drag is a box, a click a point, Alt-click a point off the thing', () => {
  let p = pickAfter(EMPTY_PICK, { x: 0.6, y: 0.5 }, { x: 0.2, y: 0.1 }, false);
  assert.deepEqual(p.box, { x0: 0.2, y0: 0.1, x1: 0.6, y1: 0.5 });
  p = pickAfter(p, { x: 0.4, y: 0.3 }, { x: 0.405, y: 0.3 }, false);
  p = pickAfter(p, { x: 0.1, y: 0.1 }, { x: 0.1, y: 0.1 }, true);
  assert.deepEqual(pickArgs(p), { box: '0.2,0.1,0.6,0.5', point: '0.405,0.3;!0.1,0.1' });
});

test('nothing to run until it says what; a video takes only its box', () => {
  assert.equal(pickArgs(EMPTY_PICK), null);
  const off = pickAfter(EMPTY_PICK, { x: 0.1, y: 0.1 }, { x: 0.1, y: 0.1 }, true);
  assert.equal(pickArgs(off), null, 'a point off it alone says nothing');
  const click = pickAfter(EMPTY_PICK, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, false);
  assert.equal(pickArgs(click, true), null);
  assert.deepEqual(pickArgs(pickAfter(click, { x: 0.1, y: 0.1 }, { x: 0.9, y: 0.9 }, false), true), { box: '0.1,0.1,0.9,0.9' });
});
