// @ts-check
/**
 * BrowserOS (https://github.com/browseros-ai/BrowserOS) as the browser the agent searches in: its MCP server on this
 * computer (Streamable HTTP, http://127.0.0.1:<port>/mcp, the port its MCP page shows) opens a tab, the search engine's
 * results are read off it as Markdown (`get_page_content`) and the tab is closed. Its address: LOPESFILM_BROWSEROS_URL,
 * else the ports BrowserOS has used (the first that answers). providers/browser.mjs tries it before Edge or Chrome.
 */
import { HITS, hitOf } from './web.mjs';

/** Ports BrowserOS's MCP page has shown (neo, and the builds before it). */
const PORTS = [9200, 9226, 9239, 9100];

/**
 * One MCP session over Streamable HTTP: JSON-RPC posted, answered as JSON or as server-sent events.
 * @param {string} url @param {{ fetch?: typeof fetch, signal?: AbortSignal, timeoutMs?: number }} [o]
 */
export async function mcpSession(url, { fetch: f = fetch, signal, timeoutMs = 1500 } = {}) {
  let session = /** @type {string | null} */ (null);
  let id = 0;
  const post = async (/** @type {string} */ method, /** @type {unknown} */ params, wait = 30000, note = false) => {
    const res = await f(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(session ? { 'mcp-session-id': session } : {}) },
      body: JSON.stringify(note ? { jsonrpc: '2.0', method, params } : { jsonrpc: '2.0', id: ++id, method, params }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(wait)]) : AbortSignal.timeout(wait),
    });
    session = res.headers.get('mcp-session-id') ?? session;
    if (note) return null;
    if (!res.ok) throw new Error(`BrowserOS answered ${res.status}`);
    const body = await res.text();
    const json = (res.headers.get('content-type') ?? '').includes('event-stream')
      ? body.split('\n').filter((l) => l.startsWith('data:')).map((l) => { try { return JSON.parse(l.slice(5)); } catch { return null; } }).find((m) => m && 'id' in m)
      : JSON.parse(body);
    if (!json) throw new Error('BrowserOS gave no answer');
    if (json.error) throw new Error(`BrowserOS: ${json.error.message ?? 'error'}`);
    return json.result;
  };
  await post('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'lopesfilm', version: '1' } }, timeoutMs);
  await post('notifications/initialized', {}, timeoutMs, true).catch(() => {});
  const tools = /** @type {{ name: string, inputSchema?: { properties?: Record<string, unknown> } }[]} */ ((await post('tools/list', {}))?.tools ?? []);
  /** @param {string} name @param {Record<string, unknown>} args */
  const call = async (name, args) => {
    const r = await post('tools/call', { name, arguments: args });
    if (r?.isError) throw new Error(`BrowserOS ${name}: ${textOf(r).slice(0, 200)}`);
    return r;
  };
  return { tools, call };
}

/** A tool result's text. @param {any} r */
const textOf = (r) => (Array.isArray(r?.content) ? r.content.filter((/** @type {any} */ c) => c?.type === 'text').map((/** @type {any} */ c) => c.text).join('\n') : '');

/** The tab a `new_page` opened: its id, said in its structured answer or its text. @param {any} r */
export function pageIdOf(r) {
  const s = r?.structuredContent ?? {};
  for (const k of ['pageId', 'page', 'tabId', 'id']) if (typeof s[k] === 'number' || typeof s[k] === 'string') return s[k];
  const m = /(?:page|tab)\s*(?:id)?\s*[:#=]?\s*(\d+)/i.exec(textOf(r)) ?? /(\d+)/.exec(textOf(r));
  return m ? Number(m[1]) : null;
}

/** The argument a tool takes its tab by (pageId, page, tabId…), as its schema names it. @param {{ inputSchema?: { properties?: Record<string, unknown> } } | undefined} tool */
const pageKey = (tool) => Object.keys(tool?.inputSchema?.properties ?? {}).find((k) => /^(page|tab)(id)?$/i.test(k)) ?? 'page';

const NOT_RESULTS = /(^|\.)(bing\.com|microsoft\.com|msn\.com|duckduckgo\.com|live\.com|office\.com|go\.microsoft\.com)$/i;

/**
 * The results in a search page read as Markdown: each link off the engine's own site, with the words after it as its
 * excerpt. `real` undoes the engine's click-through links (browser.mjs realUrl).
 * @param {string} md @param {(href: string) => string} real
 */
export function hitsInMarkdown(md, real) {
  const links = [...md.matchAll(/\[([^\]\n]{3,200})\]\((https?:\/\/[^)\s]+)\)/g)];
  const seen = new Set();
  const hits = [];
  for (let i = 0; i < links.length && hits.length < HITS; i++) {
    const [whole, title, href] = links[i];
    const url = real(href);
    let host = '';
    try { host = new URL(url).hostname; } catch { continue; }
    if (NOT_RESULTS.test(host) || seen.has(url) || /^(!?\[|image|https?:)/i.test(title)) continue;
    seen.add(url);
    const from = (links[i].index ?? 0) + whole.length;
    const to = links[i + 1]?.index ?? md.length;
    const excerpt = md.slice(from, Math.min(to, from + 600)).replace(/[#>*_`|]/g, ' ').replace(/\s+/g, ' ').trim();
    hits.push(hitOf({ title, url, excerpt }));
  }
  return hits;
}

/**
 * Search in BrowserOS, or null when it is not running here (the caller searches in Edge or Chrome then).
 * @param {string[]} queries @param {{ engineUrl: (q: string) => string, real: (href: string) => string, showMs: number, say: (line: string) => void, signal: AbortSignal }} o
 */
export async function searchInBrowserOS(queries, { engineUrl, real, showMs, say, signal }, env = process.env, f = fetch) {
  const urls = env.LOPESFILM_BROWSEROS_URL !== undefined ? (env.LOPESFILM_BROWSEROS_URL ? [env.LOPESFILM_BROWSEROS_URL] : []) : PORTS.map((p) => `http://127.0.0.1:${p}/mcp`);
  let mcp = null;
  for (const url of urls) { try { mcp = await mcpSession(url, { fetch: f, signal }); break; } catch { /* not there */ } }
  if (!mcp) return null;
  const tool = (/** @type {string} */ name) => mcp.tools.find((t) => t.name === name);
  if (!tool('new_page') || !tool('get_page_content')) return null;
  const rows = [];
  for (const query of queries) {
    say(`Searching in BrowserOS: ${query}`);
    const opened = await mcp.call('new_page', { url: engineUrl(query.slice(0, 400)), ...('background' in (tool('new_page')?.inputSchema?.properties ?? {}) ? { background: false } : {}) });
    const page = pageIdOf(opened);
    try {
      const args = page == null ? {} : { [pageKey(tool('get_page_content'))]: page };
      let hits = hitsInMarkdown(textOf(await mcp.call('get_page_content', args)), real);
      /* the results may still be loading: one more look a moment later */
      if (!hits.length) { await new Promise((r) => setTimeout(r, 1500)); hits = hitsInMarkdown(textOf(await mcp.call('get_page_content', args)), real); }
      rows.push({ query, hits });
      await new Promise((r) => setTimeout(r, showMs));
    } finally {
      if (page != null && tool('close_page')) await mcp.call('close_page', { [pageKey(tool('close_page'))]: page }).catch(() => {});
    }
  }
  return rows;
}
