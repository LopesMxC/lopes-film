import { test } from 'node:test';
import assert from 'node:assert/strict';
import { presenterFrontOps } from './presenter-front.ts';
import type { Film } from '../api.ts';

const film = (): Film => ({
  tracks: [
    { clips: [{ id: 'title', src: 'scenes/title.html', at: 0 }] },
    { clips: [], captions: { src: 'captions.vtt', kind: 'captions' } },
    { clips: [{ id: 'take', src: 'assets/take.mp4#t=2,8', at: 1, box: { x: 0, y: 0, w: 1920 }, style: 'filter: contrast(1.1)' }] },
  ],
});

test('the cut-out presenter goes just above the captions, placed as the original, its sound off', () => {
  const ops = presenterFrontOps(film(), 'take', 'assets/video/take-sem-fundo.webm');
  assert.deepEqual(ops, [{
    op: 'insert',
    clip: { src: 'assets/video/take-sem-fundo.webm#t=2,8', at: 1, box: { x: 0, y: 0, w: 1920 }, style: 'filter: contrast(1.1)', volume: 0 },
    track: { insert: 1 },
  }]);
});

test('with no captions over the presenter, the cut-out goes on top of everything', () => {
  const f = film();
  f.tracks.splice(1, 1);
  assert.deepEqual(presenterFrontOps(f, 'take', 'a.webm')?.[0], { op: 'insert', clip: { src: 'a.webm#t=2,8', at: 1, box: { x: 0, y: 0, w: 1920 }, style: 'filter: contrast(1.1)', volume: 0 }, track: { insert: 0 } });
  assert.equal(presenterFrontOps(f, 'nowhere', 'a.webm'), null);
});
