import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanMask, modelSize, samPick, samPromptOf, samRegion } from './local-cutout.mjs';

test('a model is shown the picture at its square side, or at its own shape with the shorter side 512 in steps of 32', () => {
  assert.deepEqual(modelSize(1920, 1080, {}, 1024), { w: 1024, h: 1024 });
  assert.deepEqual(modelSize(1920, 1080, { short: 512 }, 1024), { w: 896, h: 512 }, '16:9 keeps its shape');
  assert.deepEqual(modelSize(1080, 1920, { short: 512 }, 1024), { w: 512, h: 896 }, 'and so does a vertical video');
});

test('the mask loses its haze and fills its inside; on video it is steadied by the last frame, but not where the subject moved', () => {
  const m = cleanMask(Float32Array.from([0.03, 0.5, 0.97]), null);
  assert.deepEqual([...m], [0, 128, 255]);
  const steady = cleanMask(Float32Array.from([0.5]), Uint8Array.from([100]));
  assert.equal(steady[0], Math.round(128 * 0.65 + 100 * 0.35), 'nearly the same: mixed, no shimmer');
  const moved = cleanMask(Float32Array.from([0.97]), Uint8Array.from([0]));
  assert.equal(moved[0], 255, 'very different: the new frame wins, no ghost');
});

test('a box or points are read as SAM wants them, and a wrong one is said plainly', () => {
  assert.deepEqual(samPromptOf({ box: '0.1, 0.2, 0.5, 0.9' }), { box: [0.1, 0.2, 0.5, 0.9] });
  assert.deepEqual(samPromptOf({ point: '0.5,0.5; !0.1,0.1' }).points, [[0.5, 0.5, 1], [0.1, 0.1, 0]]);
  assert.throws(() => samPromptOf({ box: '0.5,0.2,0.1,0.9' }), /right of/);
  assert.throws(() => samPromptOf({ box: '0,0,1.5,1' }), /0 to 1/);
  assert.throws(() => samPromptOf({ point: '!0.2,0.2' }), /one point on the thing/);
  assert.throws(() => samPromptOf({}), /--box/);
});

test('SAM looks at the box grown a tenth, and knows which sides have background round them', () => {
  const r = samRegion([0, 0.1, 0.5, 0.9]);
  assert.equal(r.x0, 0, 'clamped at the picture');
  assert.ok(Math.abs(r.x1 - 0.55) < 1e-9 && Math.abs(r.y0 - 0.02) < 1e-9);
  assert.deepEqual(r.sides, [true, true, false, true], 'no margin on the left: the box touches the edge');
});

test('the mask kept is the one inside the box that fills it, not the backdrop nor a speck', () => {
  const backdrop = { iou: 0.97, border: 0.5, fill: 0.95 }, thing = { iou: 0.92, border: 0.04, fill: 0.6 }, speck = { iou: 0.99, border: 0, fill: 0.02 };
  assert.equal(samPick([backdrop, thing, speck]), 1);
});
