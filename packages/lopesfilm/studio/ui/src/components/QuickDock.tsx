import React from 'react';
import { createPortal } from 'react-dom';
import { useT } from '@/i18n';
import { dockDropAt, type DockEdge, type DockPanel, type DockRect } from '@/lib/workspace-dock';
import { TOP_BAR_H } from '@/lib/workspaces';

/** Where each panel is drawn now, found on the page (the free layout's frames or the classic one's panes alike). */
const PANEL_AT: Record<Exclude<DockPanel, 'canvas'>, string> = {
  viewer: '[data-viewer-pane]',
  layers: '[data-workspace-layers]',
  inspector: '[data-workspace-inspector]',
  timeline: '[data-workspace-timeline]',
  library: '[data-workspace-library]:not([hidden])',
  chat: '#of-chat:not([hidden]), [data-studio-host-panel]:not([hidden])',
};
const rectOf = (el: Element): DockRect => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
function panelsNow(): Partial<Record<DockPanel, DockRect>> {
  const out: Partial<Record<DockPanel, DockRect>> = {};
  for (const [panel, sel] of Object.entries(PANEL_AT) as [DockPanel, string][]) {
    const el = document.querySelector(sel);
    if (el) { const r = rectOf(el); if (r.width > 20 && r.height > 20) out[panel] = r; }
  }
  return out;
}
/** What may be grabbed: the empty part of a pane's header, never a control in it. */
const CONTROL = 'button, input, select, textarea, a, [role="tab"], [role="button"], [role="slider"], [role="switch"], [contenteditable="true"]';

/**
 * Panels moved by hand, without entering the layout editor (as Premiere and DaVinci do): a pane's header pulled a few
 * pixels lifts it, the place it would go is lit (beside a panel, in its place, or along the window's edge), and letting
 * go puts it there, kept as the workspace's own. Escape or a release outside drops nothing. Author: Lopes.
 */
export function QuickDock({ enabled, onMove, onOut }: {
  enabled: boolean;
  onMove: (panel: DockPanel, target: DockPanel | 'root', edge: DockEdge) => void;
  /** A panel let go outside the window (the timeline: into a window of its own, on another monitor). */
  onOut?: (panel: DockPanel) => boolean;
}) {
  const t = useT();
  const [moving, setMoving] = React.useState<{ panel: DockPanel; x: number; y: number; drop: ReturnType<typeof dockDropAt>; out?: boolean } | null>(null);
  const live = React.useRef({ enabled, onMove, onOut });
  live.current = { enabled, onMove, onOut };
  React.useEffect(() => {
    let press: { panel: DockPanel; x: number; y: number; id: number; active: boolean } | null = null;
    const root = (): DockRect => ({ left: 0, top: TOP_BAR_H, width: innerWidth, height: Math.max(0, innerHeight - TOP_BAR_H) });
    /* past the window's edge (towards another monitor): only a panel that can live in a window of its own goes there */
    const outside = (e: PointerEvent, panel: DockPanel) => panel === 'timeline' && Boolean(live.current.onOut)
      && (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= innerWidth - 1 || e.clientY >= innerHeight - 1);
    const end = () => { press = null; setMoving(null); document.body.style.cursor = ''; document.documentElement.removeAttribute('data-dock-moving'); };
    const down = (e: PointerEvent) => {
      if (!live.current.enabled || e.button !== 0 || !(e.target instanceof Element)) return;
      const grip = e.target.closest<HTMLElement>('[data-dock-grip]');
      if (!grip || e.target.closest(CONTROL)) return;
      press = { panel: grip.dataset.dockGrip as DockPanel, x: e.clientX, y: e.clientY, id: e.pointerId, active: false };
    };
    const move = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      if (!press.active && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return;
      if (!press.active) { press.active = true; document.body.style.cursor = 'grabbing'; document.documentElement.setAttribute('data-dock-moving', ''); getSelection()?.removeAllRanges(); }
      e.preventDefault();
      const out = outside(e, press.panel);
      setMoving({ panel: press.panel, x: e.clientX, y: e.clientY, drop: out ? null : dockDropAt(panelsNow(), root(), e.clientX, e.clientY, press.panel), out });
    };
    const up = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      const was = press;
      const out = was.active && outside(e, was.panel);
      const at = was.active && !out ? dockDropAt(panelsNow(), root(), e.clientX, e.clientY, was.panel) : null;
      end();
      if (out) live.current.onOut?.(was.panel);
      else if (at) live.current.onMove(was.panel, at.target, at.edge);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && press?.active) { e.preventDefault(); e.stopPropagation(); end(); } };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', end, true);
    window.addEventListener('keydown', key, true);
    window.addEventListener('blur', end);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', end, true);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('blur', end);
    };
  }, []);
  if (!moving) return null;
  const name = t(moving.panel === 'library' ? 'layout.assets' : moving.panel === 'viewer' ? 'layout.viewer' : moving.panel === 'canvas' ? 'canvas.title' : `layout.${moving.panel}`);
  const drop = moving.drop;
  return createPortal(
    <div aria-hidden data-quick-dock="" className="pointer-events-none fixed inset-0 z-[10070]">
      {drop ? (
        <div data-quick-dock-drop={`${drop.target}:${drop.edge}`} className="absolute grid place-items-center rounded-[12px] border-[1.5px] border-dashed border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_16%,transparent)]"
          style={{ left: drop.preview.left + 3, top: drop.preview.top + 3, width: Math.max(0, drop.preview.width - 6), height: Math.max(0, drop.preview.height - 6), transition: 'left var(--d-quick,150ms) var(--ease-smooth,ease), top var(--d-quick,150ms) var(--ease-smooth,ease), width var(--d-quick,150ms) var(--ease-smooth,ease), height var(--d-quick,150ms) var(--ease-smooth,ease)' }}>
          <span className="rounded-[8px] bg-[var(--bg-raised)] px-2.5 py-1 text-[12px] font-medium text-[var(--text)] shadow-[var(--shadow-lg)]">
            {t(drop.edge === 'center' ? 'layout.swapPanels' : 'layout.placePanel').replace('{name}', name)}
          </span>
        </div>
      ) : null}
      <div className="absolute flex items-center gap-2 rounded-[10px] border border-[var(--accent)] bg-[var(--bg-raised)] px-3 py-2 text-[12px] font-medium text-[var(--text)] shadow-[var(--shadow-lg)]"
        style={{ left: Math.min(Math.max(8, moving.x + 14), innerWidth - 260), top: Math.min(Math.max(8, moving.y + 12), innerHeight - 44) }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>
        {moving.out ? t('timeline.dropToDetach') : name}
      </div>
    </div>,
    document.body,
  );
}
