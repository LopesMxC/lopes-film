import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sameKeys, timelineWindowUrl } from './timeline-window.ts';

test('the timeline window is this page with pane=timeline, its key kept', () => {
  assert.equal(timelineWindowUrl('http://127.0.0.1:5000/projects/abc?key=k'), 'http://127.0.0.1:5000/projects/abc?key=k&pane=timeline');
  assert.equal(timelineWindowUrl('http://127.0.0.1:5000/projects/abc?pane=timeline'), 'http://127.0.0.1:5000/projects/abc?pane=timeline');
});

test('a selection told back is recognised as the same', () => {
  assert.equal(sameKeys(['a', 'b'], ['a', 'b']), true);
  assert.equal(sameKeys(['a'], ['a', 'b']), false);
  assert.equal(sameKeys([], []), true);
});
