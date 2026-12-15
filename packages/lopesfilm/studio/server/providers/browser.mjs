// @ts-check
/**
 * Web search in a browser window the person sees. In the app: its own Chromium window in the brand's look (the desktop
 * app's search-window.mjs, `globalThis.lopesfilmSearchWindow`), which keeps its cookies and is not driven by automation,
 * so engines rarely ask for a captcha. BrowserOS (its MCP server, browseros.mjs) when the person picks it as the model,
 * or with no app. Else the agent opens their own Edge or Chrome (Playwright, a profile of
 * Studio's own, so their tabs and sign-ins are left alone), searches Bing for the subject, reads the results off the page
 * and closes the window. DuckDuckGo when Bing gives none. No key: connected while Edge or Chrome is on this computer.
 * Pages are read here, with no service (web.mjs `readPage`).
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { studioHome } from '../projects.mjs';
import { searchInBrowserOS } from './browseros.mjs';
import { HITS, fetched, hitOf, queriesOf, readPage, searched, urlsOf } from './web.mjs';

/** @typedef {import('./contract.mjs').Provider} Provider */

const NAME = 'Browser';
const MODELS = { 'web-search': [{ id: 'bing', name: 'Bing' }, { id: 'duckduckgo', name: 'DuckDuckGo' }, { id: 'browseros', name: 'BrowserOS' }] };
/** The app's own search window, when Studio runs inside the app. @returns {((request: Record<string, unknown>, signal: AbortSignal) => Promise<{ title: string, url: string, excerpt: string }[]>) | null} */
const appWindow = () => /** @type {any} */ (globalThis).lopesfilmSearchWindow ?? null;
/** how long the window stays on the results, so the person sees what was found */
const SHOW_MS = 1500;

/** The browser to open: Playwright's channel for Edge or Chrome, where one is installed. null: none. */
export function searchBrowser(env = process.env, platform = process.platform) {
  /* LOPESFILM_SEARCH_BROWSER: a channel to use, or '' for none (tests, where the machine's own must not count) */
  if (env.LOPESFILM_SEARCH_BROWSER !== undefined) return env.LOPESFILM_SEARCH_BROWSER || null;
  const pf = [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean).map(String);
  const places = /** @type {Array<[string, string[]]>} */ (platform === 'win32'
    ? [['msedge', pf.map((p) => join(p, 'Microsoft', 'Edge', 'Application', 'msedge.exe'))], ['chrome', pf.map((p) => join(p, 'Google', 'Chrome', 'Application', 'chrome.exe'))]]
    : platform === 'darwin'
      ? [['chrome', ['/Applications/Google Chrome.app']], ['msedge', ['/Applications/Microsoft Edge.app']]]
      : [['chrome', ['/usr/bin/google-chrome', '/opt/google/chrome/chrome']], ['msedge', ['/usr/bin/microsoft-edge', '/opt/microsoft/msedge/msedge']]]);
  return places.find(([, paths]) => paths.some((p) => existsSync(p)))?.[0] ?? null;
}
let found = /** @type {string | null | undefined} */ (undefined);
const channel = () => (found === undefined ? (found = searchBrowser()) : found);

/** A Bing result's address: its click-through link (bing.com/ck/a?…&u=a1<base64url>) undone. @param {string} href */
export function realUrl(href) {
  try {
    const u = new URL(href, 'https://www.bing.com');
    if (/(^|\.)bing\.com$/.test(u.hostname) && u.pathname.startsWith('/ck/')) {
      const enc = u.searchParams.get('u') ?? '';
      if (enc.startsWith('a1')) return Buffer.from(enc.slice(2).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    }
    if (/(^|\.)duckduckgo\.com$/.test(u.hostname) && u.pathname.startsWith('/l/')) return u.searchParams.get('uddg') ?? href;
    return u.href;
  } catch { return href; }
}

const ENGINES = {
  bing: { home: 'https://www.bing.com/', input: '#sb_form_q, textarea[name=q], input[name=q]', url: (/** @type {string} */ q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`, item: 'li.b_algo', title: 'h2 a', excerpt: '.b_caption p, .b_lineclamp2, .b_lineclamp3, p' },
  duckduckgo: { home: 'https://html.duckduckgo.com/html/', input: 'input[name=q]', url: (/** @type {string} */ q) => `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, item: '.result', title: '.result__a', excerpt: '.result__snippet' },
};

/** The results on the page as drawn: title, address and excerpt of each. @param {import('playwright-core').Page} page @param {typeof ENGINES.bing} engine */
async function resultsOn(page, engine) {
  await page.waitForSelector(engine.item, { timeout: 8000 }).catch(() => {});
  const raw = await page.$$eval(engine.item, (items, e) => items.map((li) => {
    const a = /** @type {HTMLAnchorElement | null} */ (li.querySelector(e.title));
    return { title: a?.textContent ?? '', url: a?.href ?? '', excerpt: li.querySelector(e.excerpt)?.textContent ?? '' };
  }), { title: engine.title, excerpt: engine.excerpt });
  return raw.map((h) => ({ ...h, url: realUrl(h.url) })).filter((h) => /^https?:\/\//.test(h.url) && h.title.trim()).slice(0, HITS).map(hitOf);
}

/** @type {Provider} */
export default {
  id: 'browser',
  name: NAME,
  env: 'LOPESFILM_SEARCH_BROWSER',
  keysUrl: 'https://www.bing.com/',
  billingUrl: 'https://www.bing.com/',
  verbs: ['web-search', 'web-fetch'],
  models: MODELS,
  ready: () => Boolean(appWindow() || channel()),
  async run(verb, args, ctx) {
    if (verb === 'web-search') {
      const { queries, ignored } = queriesOf(args);
      const first = ctx.model === 'duckduckgo' ? 'duckduckgo' : 'bing';
      const order = /** @type {('bing' | 'duckduckgo')[]} */ (first === 'bing' ? ['bing', 'duckduckgo'] : ['duckduckgo', 'bing']);
      const viaOS = () => searchInBrowserOS(queries, { engineUrl: ENGINES[first].url, real: realUrl, showMs: SHOW_MS, say: ctx.say, signal: ctx.signal }).catch((e) => { if (ctx.signal.aborted) throw e; return null; });
      /* BrowserOS, when the person chose it */
      if (ctx.model === 'browseros') { const inOS = await viaOS(); if (inOS?.some((r) => r.hits.length)) return searched('browseros', inOS, ignored); }
      /* the app's own window */
      const win = appWindow();
      if (win) {
        const rows = [];
        for (const query of queries) {
          ctx.say(`Searching in the app's browser: ${query}`);
          let hits = /** @type {ReturnType<typeof hitOf>[]} */ ([]);
          for (const name of order) {
            const e = ENGINES[name];
            /* the engine's first page and its field: the pointer types the query there, as the person would */
            const raw = await win({ url: e.url(query.slice(0, 400)), home: e.home, input: e.input, item: e.item, title: e.title, excerpt: e.excerpt, query, showMs: SHOW_MS }, ctx.signal);
            hits = raw.map((h) => ({ ...h, url: realUrl(h.url) })).filter((h) => /^https?:\/\//.test(h.url) && String(h.title).trim()).slice(0, HITS).map(hitOf);
            if (hits.length) break;
          }
          rows.push({ query, hits });
        }
        return searched('browser', rows, ignored);
      }
      /* no app: BrowserOS when it runs, else Edge or Chrome */
      if (ctx.model !== 'browseros') { const inOS = await viaOS(); if (inOS?.some((r) => r.hits.length)) return searched('browseros', inOS, ignored); }
      const which = channel();
      if (!which) throw new Error('No Edge or Chrome on this computer to search in.');
      const { chromium } = await import('playwright-core');
      /* a window of its own, with Studio's own profile: the search engine's cookies are kept, the person's browser untouched */
      const context = await chromium.launchPersistentContext(join(studioHome(), 'search-browser'), { channel: which, headless: false, viewport: null, ignoreDefaultArgs: ['--enable-automation'], args: ['--window-size=1100,800', '--no-first-run', '--disable-blink-features=AutomationControlled'] });
      const stop = () => { void context.close().catch(() => {}); };
      ctx.signal.addEventListener('abort', stop, { once: true });
      try {
        const page = context.pages()[0] ?? await context.newPage();
        const rows = [];
        for (const query of queries) {
          ctx.say(`Searching in the browser: ${query}`);
          let hits = /** @type {ReturnType<typeof hitOf>[]} */ ([]);
          for (const name of order) {
            const engine = ENGINES[name];
            await page.goto(engine.url(query.slice(0, 400)), { waitUntil: 'domcontentloaded', timeout: 30000 });
            hits = await resultsOn(page, engine);
            if (hits.length) break;
          }
          rows.push({ query, hits });
          await page.waitForTimeout(SHOW_MS);
        }
        return searched('browser', rows, ignored);
      } finally {
        ctx.signal.removeEventListener('abort', stop);
        await context.close().catch(() => {});
      }
    }
    if (verb === 'web-fetch') {
      const { urls, ignored } = urlsOf(args);
      const read = await Promise.all(urls.map(async (url) => {
        try { return { url, page: await readPage(url, ctx), why: '' }; } catch (e) {
          if (ctx.signal.aborted) throw e;
          return { url, page: null, why: /** @type {Error} */ (e).message };
        }
      }));
      return fetched('local', read.flatMap((r) => r.page ? [r.page] : []), read.flatMap((r) => r.page ? [] : [{ url: r.url, why: r.why }]), ignored);
    }
    throw new Error(`${NAME} does not do ${verb}.`);
  },
};
