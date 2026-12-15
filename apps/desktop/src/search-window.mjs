/**
 * Lopes.Film's own browser for the agent's web search: a panel inside the app's window (a window of its own when that
 * is shut), Chromium like the app, in the brand's look (graphite, dark crimson, the LS mark). The agent's pointer is drawn
 * on the page: it goes to the search field, types the query, sends it, goes over the results, and the panel closes. Studio asks for it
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

/** The app's main window, when it is open: the search shows inside it, as a panel over the editor (main.mjs sets it). */
let hostOf = () => /** @type {import('electron').BaseWindow | null} */ (null);
/** @param {() => import('electron').BaseWindow | null} fn */
export const setSearchHost = (fn) => { hostOf = fn; };

/** The panel's place in the app's window: its right half, below the tabs, a margin around. @param {{ width: number, height: number }} b */
export function panelBounds(b) {
  const x = Math.round(Math.max(b.width * 0.5, b.width - 760));
  return { x, y: 52, width: Math.max(0, b.width - x - 14), height: Math.max(0, b.height - 52 - 14) };
}

/** The agent's pointer drawn on the search page itself, in the brand's crimson, with what it does. @param {string} label */
const POINTER = (label) => `(() => {
  let c = document.getElementById('__lf_cursor');
  if (!c) {
    c = document.createElement('div'); c.id = '__lf_cursor';
    Object.assign(c.style, { position: 'fixed', left: '0', top: '0', zIndex: '2147483647', pointerEvents: 'none', transition: 'transform 560ms cubic-bezier(.2,.8,.2,1)', transform: 'translate(55vw, 70vh)' });
    const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    s.setAttribute('width', '20'); s.setAttribute('height', '22'); s.setAttribute('viewBox', '0 0 20 22');
    p.setAttribute('d', 'M2 1.5 17 11.2l-6.6 1.3L7.6 19.5 2 1.5Z'); p.setAttribute('fill', '${THEME.accent}'); p.setAttribute('stroke', '#0b0b0b'); p.setAttribute('stroke-width', '1.4');
    s.appendChild(p);
    const t = document.createElement('span'); t.id = '__lf_cursor_label';
    Object.assign(t.style, { position: 'absolute', left: '18px', top: '18px', background: '${THEME.accent}', color: '#fff', font: '600 11px/16px system-ui, sans-serif', padding: '3px 8px', borderRadius: '8px', whiteSpace: 'nowrap' });
    c.append(s, t); document.documentElement.appendChild(c);
  }
  document.getElementById('__lf_cursor_label').textContent = ${JSON.stringify(label)};
  return true;
})()`;
/** The pointer to an element on the page (the search field, the first result). @param {string} selector */
const POINT_AT = (selector) => `(() => {
  const el = document.querySelector(${JSON.stringify(selector)}), c = document.getElementById('__lf_cursor');
  if (!el || !c) return false;
  const r = el.getBoundingClientRect();
  c.style.transform = 'translate(' + (r.left + Math.min(40, r.width / 3)) + 'px,' + (r.top + r.height / 2) + 'px)';
  return true;
})()`;
/** The query typed into the search field a letter at a time, as a hand would, then sent (no key events: the person's own
    keyboard focus stays where it is). @param {string} selector @param {string} query @param {string} url the search's own address, if the field has no form */
const TYPE = (selector, query, url) => `(async () => {
  const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return false;
  el.focus({ preventScroll: true }); el.value = '';
  for (const ch of ${JSON.stringify(query)}) {
    el.value += ch; el.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 55));
  }
  await new Promise((r) => setTimeout(r, 300));
  if (el.form) el.form.submit(); else location.href = ${JSON.stringify(url)};
  return true;
})()`;

/**
 * One search, shown being done: inside the app's window as a panel when it is open (else a window of its own), the
 * engine's page opened, the pointer goes to its field, types the query and sends it, then goes over the results while
 * they are read. `home` and `input`: the engine's first page and its field; without them, the results' page at once.
 * @param {{ id: string, url: string, item: string, title: string, excerpt: string, query?: string, showMs?: number, home?: string, input?: string }} m
 * @returns {Promise<{ title: string, url: string, excerpt: string }[]>}
 */
export async function searchInWindow(m) {
  /* loaded here: the helpers above are tested without Electron */
  const { BaseWindow, WebContentsView, session } = await import('electron');
  const ses = session.fromPartition('persist:lopesfilm-search');
  ses.setUserAgent(chromeAgent(ses.getUserAgent()));
  const host = hostOf();
  const inside = Boolean(host && !host.isDestroyed() && host.isVisible() && !host.isMinimized() && panelBounds(host.getContentBounds()).width >= 420);
  const win = inside ? /** @type {import('electron').BaseWindow} */ (host)
    : new BaseWindow({ width: 1120, height: 800, minWidth: 600, minHeight: 400, show: false, title: `${PRODUCT_NAME} — Pesquisa`, backgroundColor: THEME.bg, autoHideMenuBar: true });
  const bar = new WebContentsView({ webPreferences: { sandbox: true, contextIsolation: true, javascript: false } });
  const page = new WebContentsView({ webPreferences: { session: ses, sandbox: true, contextIsolation: true } });
  page.setBackgroundColor(THEME.bg);
  win.contentView.addChildView(page);
  win.contentView.addChildView(bar);
  const fit = () => {
    if (win.isDestroyed()) return;
    const b = win.getContentBounds();
    const at = inside ? panelBounds(b) : { x: 0, y: 0, width: b.width, height: b.height };
    bar.setBounds({ x: at.x, y: at.y, width: at.width, height: BAR });
    page.setBounds({ x: at.x, y: at.y + BAR, width: at.width, height: Math.max(0, at.height - BAR) });
  };
  fit();
  win.on('resize', fit);
  /* links the page opens elsewhere stay out: this shows the search only */
  page.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  let closed = false;
  /* a view's page does not end with its window, nor when it is taken off one: closed here, and the views taken off the
     app's window, which stays */
  const close = () => {
    if (closed) return;
    closed = true;
    open.delete(m.id);
    win.off('resize', fit);
    if (!win.isDestroyed()) { win.contentView.removeChildView(bar); win.contentView.removeChildView(page); }
    for (const v of [bar, page]) if (!v.webContents.isDestroyed()) v.webContents.close();
    if (!inside && !win.isDestroyed()) win.destroy();
  };
  if (!inside) win.on('closed', close);
  open.set(m.id, close);
  const run = (/** @type {string} */ js) => page.webContents.executeJavaScript(js, true).catch(() => null);
  const pause = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
  try {
    await bar.webContents.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(barHtml(m.query ?? ''))}`);
    /* shown without taking the focus from what the person is doing */
    if (!inside) win.showInactive();
    let typed = false;
    if (m.home && m.input && m.query) {
      await Promise.race([page.webContents.loadURL(m.home).catch(() => {}), pause(LOAD_MS)]);
      for (let tries = 0; tries < 10 && !closed && !(await run(`!!document.querySelector(${JSON.stringify(m.input)})`)); tries++) await pause(300);
      if (!closed && await run(POINTER('Agente · pesquisando'))) {
        await pause(120);
        if (await run(POINT_AT(m.input))) {
          await pause(600);
          typed = Boolean(await run(TYPE(m.input, m.query.slice(0, 200), m.url)));
        }
      }
    }
    if (!typed && !closed) await Promise.race([page.webContents.loadURL(m.url).catch(() => {}), pause(LOAD_MS)]);
    let hits = [];
    for (const until = Date.now() + RESULTS_MS + (typed ? 4000 : 0); Date.now() < until && !closed; await pause(400)) {
      hits = (await run(READ(m))) ?? [];
      if (hits.length) break;
    }
    if (closed) throw new Error('the search was closed');
    /* the pointer over what it found, while it reads */
    if (hits.length && await run(POINTER('Agente · lendo'))) { await pause(80); await run(POINT_AT(`${m.item} ${m.title}`)); }
    await pause(m.showMs ?? 1500);
    return hits;
  } finally { close(); }
}

/** Studio's messages about the window: a search run, or one stopped. @param {any} message @param {(answer: Record<string, unknown>) => void} reply */
export function answerSearch(message, reply) {
  if (message.type === 'search-cancel') { open.get(message.id)?.(); return; }
  searchInWindow(message).then((hits) => reply({ type: 'searched', id: message.id, hits }), (e) => reply({ type: 'searched', id: message.id, error: e?.message ?? String(e) }));
}
