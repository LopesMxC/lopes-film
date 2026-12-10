import { test } from 'node:test';
import assert from 'node:assert/strict';

test('a cursor never aims at a corner, off the window, or on top of another one', async () => {
  (globalThis as { window?: unknown }).window ??= { innerWidth: 1000, innerHeight: 600 };
  const { keepApart } = await import('./cursor-apart.ts');
  const none = [undefined, undefined];
  assert.deepEqual(keepApart(0, 0, 0, none, [], 1000, 600), [500, 300], 'a place measured off nothing: the middle');
  assert.deepEqual(keepApart(0, -50, 900, none, [], 1000, 600), [28, 572], 'brought in from the edges');
  const [x, y] = keepApart(0, 400, 300, [undefined, { x: 400, y: 300, seeded: true }], [null, {}], 1000, 600);
  assert.ok(Math.hypot(x - 400, y - 300) >= 40, 'steps aside from the other');
  assert.deepEqual(keepApart(0, 400, 300, [undefined, { x: 400, y: 300, seeded: true }], [null, null], 1000, 600), [400, 300], 'a cursor not shown is not in the way');
});

test('a clip scrolled out of the timeline\'s sight is aimed at just inside its nearest edge, a seen one where it is', async () => {
  const { clipTo } = await import('./cursor-apart.ts');
  const rows = { left: 0, top: 400, width: 800, height: 200 };
  assert.deepEqual(clipTo({ left: 100, top: 450, width: 50, height: 20 }, rows), { left: 100, top: 450, width: 50, height: 20 });
  assert.deepEqual(clipTo({ left: 100, top: 590, width: 50, height: 30 }, rows), { left: 100, top: 590, width: 50, height: 10 }, 'partly seen');
  const below = clipTo({ left: 100, top: 700, width: 50, height: 20 }, rows);
  assert.equal(below.top + below.height / 2, 592, 'just above the rows\' bottom');
  assert.equal(below.left + below.width / 2, 125);
});
