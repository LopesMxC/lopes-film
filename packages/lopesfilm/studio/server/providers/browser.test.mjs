import test from 'node:test';
import assert from 'node:assert/strict';
import { realUrl, searchBrowser } from './browser.mjs';

test('a search result\'s address is the page itself, not the engine\'s click-through link', () => {
  const enc = Buffer.from('https://example.com/a?b=1').toString('base64url');
  assert.equal(realUrl(`https://www.bing.com/ck/a?!&&p=x&u=a1${enc}&ntb=1`), 'https://example.com/a?b=1');
  assert.equal(realUrl('//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.org%2F&rut=x'), 'https://example.org/');
  assert.equal(realUrl('https://site.com/p'), 'https://site.com/p');
});

test('the search browser can be set or turned off', () => {
  assert.equal(searchBrowser({ LOPESFILM_SEARCH_BROWSER: '' }), null);
  assert.equal(searchBrowser({ LOPESFILM_SEARCH_BROWSER: 'msedge' }), 'msedge');
});

test('in the app, the search runs in its own window: Bing first, DuckDuckGo when Bing finds nothing', async () => {
  const { default: browser } = await import('./browser.mjs');
  const asked = [];
  globalThis.lopesfilmSearchWindow = async (req) => {
    asked.push(req.url);
    return req.url.includes('bing') ? [] : [{ title: 'Achado', url: '//duckduckgo.com/l/?uddg=https%3A%2F%2Fa.com%2F', excerpt: 'texto' }];
  };
  try {
    assert.equal(browser.ready(), true);
    const r = await browser.run('web-search', { query: 'lopes film' }, { say: () => {}, signal: new AbortController().signal });
    assert.deepEqual(asked.map((u) => new URL(u).hostname), ['www.bing.com', 'html.duckduckgo.com']);
    assert.equal(r.receipt.hits[0].url, 'https://a.com/');
    assert.equal(r.receipt.provider, 'browser');
  } finally { delete globalThis.lopesfilmSearchWindow; }
});
