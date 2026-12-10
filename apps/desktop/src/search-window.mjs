/**
 * Lopes.Film's own browser for the agent's web search: a window of the app (Electron is Chromium), in the brand's look
 * (graphite, dark crimson, the LS mark), that opens the search, reads its results and closes. Studio asks for it
 * (studio-process.mjs `searchWindow`): `{ type: 'search', id, url, item, title, excerpt, query, showMs }`, answered
 * `{ type: 'searched', id, hits | error }`; `{ type: 'search-cancel', id }` closes it.
 *
 * Fewer captchas than a browser driven by Playwright: this is a plain Chromium page, not under automation (no
 * `navigator.webdriver`, no automation switches), with the user agent of Chrome itself (no Electron or app name in it)
 * and a session of its own kept on disk (the engine's cookies and consent stay from one search to the next).
 */
import { PRODUCT_NAME } from './flavor.mjs';

/* shortcut: the Lopes brand's dark theme (brands/lopes/brand.json), whatever brand was built; read the built brand if
   GlobalFilm or VerkzFilm want their own */
const THEME = { bg: '#0b0c0e', bar: '#121315', border: '#26272b', accent: '#e0384e', text: '#efede9', muted: '#8b8a87' };
const MARK = '<svg viewBox="0 0 300 88" width="38" height="11" fill="currentColor"><path d="M0 87.4461L93.0846 0H134.578L65.3839 65.9199H179.553V87.4461H0Z"/><path d="M300 32.9905V87.4461H188.181V65.9199H278.535V54.5167H208.285L140.414 32.9294V0H300V21.5262H175.539L211.579 32.9905H300Z"/></svg>';
const BAR = 46;
const LOAD_MS = 25000;
const RESULTS_MS = 9000;

/** Chrome's own user agent: Electron's with its own name and the app's taken out. @param {string} ua */
export function chromeAgent(ua) {
  return ua.split(' ').filter((t) => !t.includes('/') || /^(Mozilla|AppleWebKit|Chrome|Safari)\//.test(t)).join(' ');
}

const esc = (/** @type {string} */ s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

/** The bar over the page: the mark, what is searched, a thin line moving while it looks. @param {string} query */
export function barHtml(query) {
  return `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;height:100%;background:${THEME.bar};color:${THEME.text};font:13px/1 -apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden;user-select:none}
.row{display:flex;align-items:center;gap:12px;height:${BAR - 1}px;padding:0 16px;border-bottom:1px solid ${THEME.border}}
.mark{color:${THEME.text};display:flex}.sep{width:1px;height:16px;background:${THEME.border}}
.label{color:${THEME.muted};font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.q{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:${THEME.bg};border:1px solid ${THEME.border};border-radius:6px;padding:7px 10px}
.line{position:fixed;left:0;bottom:0;height:2px;width:30%;background:${THEME.accent};animation:go 1.1s ease-in-out infinite}
@keyframes go{from{transform:translateX(-100%)}to{transform:translateX(340%)}}
@media (prefers-reduced-motion:reduce){.line{animation:none;width:100%;opacity:.6}}
</style><div class="row"><span class="mark">${MARK}</span><span class="sep"></span><span class="label">Pesquisa</span><span class="q">${esc(query)}</span></div><div class="line"></div>`;
}

/** Read off the results page in the page itself: title, address and excerpt of each result. */
const READ = (/** @type {{ item: string, title: string, excerpt: string }} */ s) => `(() => [...document.querySelectorAll(${JSON.stringify(s.item)})].map((li) => {
  const a = li.querySelector(${JSON.stringify(s.title)});
  return { title: a ? a.textContent : '', url: a ? a.href : '', excerpt: (li.querySelector(${JSON.stringify(s.excerpt)}) || {}).textContent || '' };
}))()`;

const open = new Map();

/**
 * One search in the window. @param {{ id: string, url: string, item: string, title: string, excerpt: string, query?: string, showMs?: number }} m
 * @returns {Promise<{ title: string, url: string, excerpt: string }[]>}
 */
export async function searchInWindow(m) {
  /* loaded here: the helpers above are tested without Electron */
  const { BaseWindow, WebContentsView, session } = await import('electron');
  const ses = session.fromPartition('persist:lopesfilm-search');
  ses.setUserAgent(chromeAgent(ses.getUserAgent()));
  const win = new BaseWindow({ width: 1120, height: 800, minWidth: 600, minHeight: 400, show: false, title: `${PRODUCT_NAME} — Pesquisa`, backgroundColor: THEME.bg, autoHideMenuBar: true });
  const bar = new WebContentsView({ webPreferences: { sandbox: true, contextIsolation: true, javascript: false } });
  const page = new WebContentsView({ webPreferences: { session: ses, sandbox: true, contextIsolation: true } });
  page.setBackgroundColor(THEME.bg);
  win.contentView.addChildView(page);
  win.contentView.addChildView(bar);
  const fit = () => { const { width, height } = win.getContentBounds(); bar.setBounds({ x: 0, y: 0, width, height: BAR }); page.setBounds({ x: 0, y: BAR, width, height: Math.max(0, height - BAR) }); };
  fit();
  win.on('resize', fit);
  /* links the page opens elsewhere stay out: this window shows the search only */
  page.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  /* a BaseWindow does not end its views' pages: they are closed with it */
  const close = () => { open.delete(m.id); for (const v of [bar, page]) if (!v.webContents.isDestroyed()) v.webContents.close(); if (!win.isDestroyed()) win.destroy(); };
  win.on('closed', close);
  open.set(m.id, close);
  try {
    await bar.webContents.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(barHtml(m.query ?? ''))}`);
    /* shown without taking the focus from what the person is doing */
    win.showInactive();
    await Promise.race([page.webContents.loadURL(m.url).catch(() => {}), new Promise((r) => setTimeout(r, LOAD_MS))]);
    let hits = [];
    for (const until = Date.now() + RESULTS_MS; Date.now() < until && !win.isDestroyed(); await new Promise((r) => setTimeout(r, 400))) {
      hits = await page.webContents.executeJavaScript(READ(m), true).catch(() => []);
      if (hits.length) break;
    }
    if (win.isDestroyed()) throw new Error('the search window was closed');
    await new Promise((r) => setTimeout(r, m.showMs ?? 1500));
    return hits;
  } finally { close(); }
}

/** Studio's messages about the window: a search run, or one stopped. @param {any} message @param {(answer: Record<string, unknown>) => void} reply */
export function answerSearch(message, reply) {
  if (message.type === 'search-cancel') { open.get(message.id)?.(); return; }
  searchInWindow(message).then((hits) => reply({ type: 'searched', id: message.id, hits }), (e) => reply({ type: 'searched', id: message.id, error: e?.message ?? String(e) }));
}
