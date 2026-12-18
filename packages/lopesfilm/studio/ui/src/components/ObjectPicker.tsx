import React from 'react';
import { Loader2 } from '@/lib/icons';
import { useT } from '@/i18n';
import { EMPTY_PICK, pickAfter, pickArgs, type Pick } from '@/lib/object-pick';

/**
 * One thing picked on a picture (or a video's first frame) to cut out of a busy scene: drag a box round it, click on it,
 * Alt-click on what is not it (lib/object-pick). `run` gets --box / --point for cutout or cutout-video.
 */
export function ObjectPicker({ src, video = false, busy, onRun, onClose }: {
  src: string; video?: boolean; busy: boolean; onRun: (args: { box?: string; point?: string }) => void; onClose: () => void;
}) {
  const t = useT();
  const [pick, setPick] = React.useState<Pick>(EMPTY_PICK);
  const [from, setFrom] = React.useState<{ x: number; y: number } | null>(null);
  const [now, setNow] = React.useState<{ x: number; y: number } | null>(null);
  const ref = React.useRef<HTMLDivElement>(null);
  const at = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  const args = pickArgs(pick, video);
  const live = from && now ? { x0: Math.min(from.x, now.x), y0: Math.min(from.y, now.y), x1: Math.max(from.x, now.x), y1: Math.max(from.y, now.y) } : pick.box;
  const btn = 'flex h-8 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--border)] px-2 text-[12px] text-[var(--text)] transition hover:bg-[var(--bg-hover)] disabled:opacity-50';
  return (
    <div data-object-picker="" className="flex flex-col gap-2 rounded-[12px] border border-[var(--border)] p-2">
      <p className="text-[11px] text-[var(--text-muted)]">{t(video ? 'assets.objectHintVideo' : 'assets.objectHint')}</p>
      <div
        ref={ref}
        className="relative w-full cursor-crosshair touch-none select-none overflow-hidden rounded-[8px] bg-black"
        onPointerDown={(e) => { if (busy) return; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); const p = at(e); setFrom(p); setNow(p); }}
        onPointerMove={(e) => { if (from) setNow(at(e)); }}
        onPointerUp={(e) => { if (!from) return; setPick((p) => pickAfter(p, from, at(e), e.altKey)); setFrom(null); setNow(null); }}
      >
        {video
          ? <video src={src} muted playsInline preload="auto" className="pointer-events-none block w-full" />
          : <img src={src} alt="" draggable={false} className="pointer-events-none block w-full" />}
        {live && live.x1 - live.x0 > 0 ? (
          <div className="pointer-events-none absolute border-2 border-[var(--accent)]"
            style={{ left: `${live.x0 * 100}%`, top: `${live.y0 * 100}%`, width: `${(live.x1 - live.x0) * 100}%`, height: `${(live.y1 - live.y0) * 100}%`, boxShadow: '0 0 0 9999px rgba(0,0,0,0.35)' }} />
        ) : null}
        {video ? null : pick.points.map((p, i) => (
          <span key={i} className={`pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${p.on ? 'bg-[var(--accent)]' : 'bg-[var(--danger,#e5484d)]'}`}
            style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" className={btn} disabled={busy || !args} onClick={() => { if (args) onRun(args); }}>
          {busy ? <Loader2 size={13} className="animate-spin" aria-hidden /> : null}{t('assets.objectRun')}
        </button>
        <button type="button" className={btn} disabled={busy} onClick={() => setPick(EMPTY_PICK)}>{t('assets.objectClear')}</button>
        <button type="button" className={btn} disabled={busy} onClick={onClose}>{t('assets.objectClose')}</button>
      </div>
    </div>
  );
}
