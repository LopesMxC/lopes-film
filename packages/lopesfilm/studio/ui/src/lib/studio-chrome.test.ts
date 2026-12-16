import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agentPhaseAt, DONE_SHOWN_MS, frameReadout, sourceBlock, sourceSeconds, WORK_SILENCE_MS } from './studio-chrome.ts';
import type { TimelineBlock } from './timeline-layout.ts';

test('the agent\'s pill: working while it speaks, ready for a while after, then nothing', () => {
  assert.equal(agentPhaseAt(null, 0, 5), 'idle');
  assert.equal(agentPhaseAt('think', 1000, 2000), 'working');
  assert.equal(agentPhaseAt('act', 0, WORK_SILENCE_MS + 1), 'idle', 'an agent silent too long is not shown working');
  assert.equal(agentPhaseAt('done', 0, DONE_SHOWN_MS - 1), 'done');
  assert.equal(agentPhaseAt('done', 0, DONE_SHOWN_MS), 'idle');
});

const block = (id: string, startMs: number, endMs: number, more: Partial<TimelineBlock> = {}) => ({ id, title: id, startMs, endMs, kind: 'video', src: `assets/${id}.mp4`, ...more }) as TimelineBlock;

test('the Source monitor: the picked video clip, else the lowest video under the playhead', () => {
  const top = block('top', 0, 4000), low = block('low', 0, 8000), page = block('page', 0, 8000, { kind: 'page' });
  assert.equal(sourceBlock([top, page, low], [], 1000)?.id, 'low', 'tracks top first: the last under it is the lowest');
  assert.equal(sourceBlock([top, low], [page, top], 6000)?.id, 'top', 'a picked video wins, even away from the playhead');
  assert.equal(sourceBlock([top, low], [], 9000), null);
  assert.equal(sourceBlock([block('off', 0, 8000, { off: true })], [], 10), null, 'a clip turned off is not shown');
});

test('where in its file a clip is: its in point plus the time into it, at its speed', () => {
  const b = block('a', 2000, 6000, { inMs: 10000, speed: 2 });
  assert.equal(sourceSeconds(b, 3000), 12);
  assert.equal(sourceSeconds(b, 0), 10, 'before it: its first frame');
  assert.equal(sourceSeconds(b, 99000), 18, 'after it: its last');
});

test('the status bar\'s frame readout counts from 1, padded to the film\'s frame count', () => {
  assert.equal(frameReadout(0, 18120, 25), '001/453');
  assert.equal(frameReadout(2400, 18120, 25), '061/453');
  assert.equal(frameReadout(99999, 18120, 25), '453/453');
  assert.equal(frameReadout(0, 0, 25), '001/001');
});
