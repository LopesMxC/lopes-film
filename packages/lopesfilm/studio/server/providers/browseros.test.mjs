import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { hitsInMarkdown, pageIdOf, searchInBrowserOS } from './browseros.mjs';
import { realUrl } from './browser.mjs';

const enc = (u) => Buffer.from(u).toString('base64url');
const PAGE = `[Bing](https://www.bing.com/) [Images](https://www.bing.com/images)\n## [Edição de vídeo: guia](https://www.bing.com/ck/a?!&&p=1&u=a1${enc('https://site.com/guia')}&ntb=1)\nComo cortar e montar um vídeo.\n## [Outro resultado](https://outro.org/x)\nMais texto aqui.\n[Privacy](https://go.microsoft.com/fwlink)`;

test('a search page read as Markdown gives its results: the engine\'s own links left out, click-through links undone', () => {
  const hits = hitsInMarkdown(PAGE, realUrl);
  assert.deepEqual(hits.map((h) => h.url), ['https://site.com/guia', 'https://outro.org/x']);
  assert.match(hits[0].excerpt, /Como cortar/);
  assert.equal(pageIdOf({ content: [{ type: 'text', text: 'Opened new page 7 (https://...)' }] }), 7);
  assert.equal(pageIdOf({ structuredContent: { pageId: 3 } }), 3);
});

test('BrowserOS over MCP (server-sent events): a tab opened on the search, read, closed; none running, null', async () => {
  const calls = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      const m = JSON.parse(body);
      if (!('id' in m)) { res.writeHead(202).end(); return; }
      const result = m.method === 'initialize' ? { protocolVersion: '2025-03-26', capabilities: {} }
        : m.method === 'tools/list' ? { tools: [{ name: 'new_page', inputSchema: { properties: { url: {}, background: {} } } }, { name: 'get_page_content', inputSchema: { properties: { page: {} } } }, { name: 'close_page', inputSchema: { properties: { page: {} } } }] }
        : (calls.push([m.params.name, m.params.arguments]), m.params.name === 'new_page' ? { content: [{ type: 'text', text: 'Opened page 4' }] } : m.params.name === 'get_page_content' ? { content: [{ type: 'text', text: PAGE }] } : { content: [] });
      res.writeHead(200, { 'content-type': 'text/event-stream', 'mcp-session-id': 's1' });
      res.end(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: m.id, result })}\n\n`);
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/mcp`;
  const o = { engineUrl: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`, real: realUrl, showMs: 0, say: () => {}, signal: new AbortController().signal };
  try {
    const rows = await searchInBrowserOS(['corte de vídeo'], o, { LOPESFILM_BROWSEROS_URL: url });
    assert.equal(rows[0].hits[0].url, 'https://site.com/guia');
    assert.deepEqual(calls.map((c) => c[0]), ['new_page', 'get_page_content', 'close_page']);
    assert.deepEqual(calls[0][1], { url: 'https://www.bing.com/search?q=corte%20de%20v%C3%ADdeo', background: false });
    assert.deepEqual(calls[1][1], { page: 4 });
  } finally { server.close(); }
  assert.equal(await searchInBrowserOS(['x'], o, { LOPESFILM_BROWSEROS_URL: '' }), null);
});
