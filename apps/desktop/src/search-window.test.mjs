import test from 'node:test';
import assert from 'node:assert/strict';
import { barHtml, chromeAgent } from './search-window.mjs';

test('the search window looks like Chrome to the engine: no Electron, no app name in its user agent', () => {
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) lopesfilm-desktop/0.3.227 Chrome/138.0.7204.97 Electron/37.2.0 Safari/537.36';
  assert.equal(chromeAgent(ua), 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.7204.97 Safari/537.36');
});

test('the bar shows what is searched, its text escaped', () => {
  assert.match(barHtml('a <b> & "c"'), /a &lt;b&gt; &amp; &quot;c&quot;/);
});

test('the search panel takes the right half of the app\'s window (at most 760 px wide), below the tabs', async () => {
  const { panelBounds } = await import('./search-window.mjs');
  assert.deepEqual(panelBounds({ width: 1000, height: 700 }), { x: 500, y: 52, width: 486, height: 634 });
  assert.deepEqual(panelBounds({ width: 2000, height: 1000 }), { x: 1240, y: 52, width: 746, height: 934 });
});
