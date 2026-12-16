/**
 * The studio look's own parts (Figma-like plan "Lopes.Film v192 - Visual de estudio"): the monitors' headers
 * (PROGRAM · LIVE with the timecode, SOURCE), the agent's state in the top bar, the Source monitor (the raw take of the
 * clip in hand: the "before" beside the Program's "after") and the status bar (frame, fps, each core's load).
 * Author: Lopes.
 */
import React from 'react';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { api } from '@/api';
import { useT } from '@/i18n';
import { formatTimecode } from '@/lib/timecode';
import type { TimelineBlock } from '@/lib/timeline-layout';
import { agentPhaseAt, DONE_SHOWN_MS, frameReadout, sourceBlock, sourceSeconds, WORK_SILENCE_MS, type AgentPhase } from '@/lib/studio-chrome';
import { LiveText, type PlaybackClock } from './LiveTime';

/* ── the agent's state, from the chat's lopesfilm:agent-activity ── */
export type { AgentPhase };

export function useAgentPhase(): AgentPhase {
  const [heard, setHeard] = React.useState<{ last: 'think' | 'act' | 'done' | null; at: number }>({ last: null, at: 0 });
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const on = (e: Event) => {
      const phase = (e as CustomEvent<{ phase?: 'think' | 'act' | 'done' }>).detail?.phase;
      if (phase === 'think' || phase === 'act' || phase === 'done') { const at = Date.now(); setHeard({ last: phase, at }); setNow(at); }
    };
    window.addEventListener('lopesfilm:agent-activity', on);
    return () => window.removeEventListener('lopesfilm:agent-activity', on);
  }, []);
  const phase = agentPhaseAt(heard.last, heard.at, now);
  /* look again when the shown state would run out */
  React.useEffect(() => {
    if (phase === 'idle') return undefined;
    const id = window.setTimeout(() => setNow(Date.now()), (phase === 'done' ? DONE_SHOWN_MS : WORK_SILENCE_MS) + 50 - (Date.now() - heard.at));
    return () => window.clearTimeout(id);
  }, [phase, heard.at]);
  return phase;
}

/** The pill beside the project's name: the agent at work, then the edit ready. Nothing while idle. */
export function AgentStatusPill() {
  const t = useT();
  const phase = useAgentPhase();
  if (phase === 'idle') return null;
  return (
    <span role="status" className="lf-status-pill" data-phase={phase}>
      {phase === 'done' ? <Check size={12} strokeWidth={2.5} /> : <span className="lf-live-dot" aria-hidden />}
      {t(phase === 'done' ? 'studioChrome.agentDone' : 'studioChrome.agentWorking')}
    </span>
  );
}

/** A monitor's header: its name in small caps, a red dot and LIVE while it plays (or the agent edits), the timecode. */
export function MonitorHead({ label, live, clock, timeMs, fps, right }: {
  label: string; live?: boolean; clock?: PlaybackClock | null; timeMs?: number; fps?: number; right?: React.ReactNode;
}) {
  const t = useT();
  return (
    <span className="lf-monitor-head min-w-0 flex-1">
      <span className="lf-monitor-label">{label}</span>
      {live ? <><span className="lf-live-dot" aria-hidden /><span className="lf-monitor-label lf-live">{t('studioChrome.live')}</span></> : null}
      <span className="min-w-0 flex-1" />
      {right ?? (timeMs != null ? <LiveText clock={clock ?? null} timeMs={timeMs} format={(ms) => formatTimecode(ms, { fps })} className="lf-monitor-tc" /> : null)}
    </span>
  );
}

/* ── the Source monitor ── */

const SOURCE_OPEN_KEY = 'lopesfilm.sourceMonitor';

/**
 * The raw take of the clip in hand, at the playhead: the "before" of the Program's "after" (no filter, no grade, no
 * graphics over it). Follows the clock; muted (the film's sound is the Program's).
 */
export function SourceMonitor({ blocks, picked, clock, timeMs, playing, fileUrl }: {
  blocks: readonly TimelineBlock[]; picked: readonly TimelineBlock[]; clock: PlaybackClock; timeMs: number; playing: boolean;
  fileUrl: (path: string) => string;
}) {
  const t = useT();
  const [open, setOpen] = React.useState(() => { try { return localStorage.getItem(SOURCE_OPEN_KEY) !== 'closed'; } catch { return true; } });
  const toggle = () => setOpen((was) => { try { localStorage.setItem(SOURCE_OPEN_KEY, was ? 'closed' : 'open'); } catch { /* not kept */ } return !was; });
  /* which clip: picked ones at once; the one under the playhead as it moves (only when the clip under it changes) */
  const [shownMs, setShownMs] = React.useState(timeMs);
  React.useEffect(() => {
    setShownMs(clock.get());
    let lastId: string | null = null;
    return clock.subscribe(() => {
      const id = sourceBlock(blocks, picked, clock.get())?.id ?? null;
      if (id !== lastId) { lastId = id; setShownMs(clock.get()); }
    });
  }, [clock, blocks, picked]);
  const block = sourceBlock(blocks, picked, playing ? shownMs : timeMs);
  const video = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    const v = video.current;
    if (!v || !block || !open) return undefined;
    v.playbackRate = Math.min(16, Math.max(0.0625, block.speed ?? 1));
    const follow = () => {
      const want = sourceSeconds(block, clock.get());
      if (playing) {
        if (Math.abs(v.currentTime - want) > 0.25) v.currentTime = want;
        if (v.paused) void v.play().catch(() => {});
      } else {
        if (!v.paused) v.pause();
        if (Math.abs(v.currentTime - want) > 0.02) v.currentTime = want;
      }
    };
    follow();
    const off = clock.subscribe(follow);
    return () => { off(); v.pause(); };
  }, [block, clock, playing, open, timeMs]);
  const name = block?.src?.split('/').pop() ?? '';
  return (
    <div className="lf-source" data-open={open ? '' : undefined}>
      <button type="button" className="lf-source-head" onClick={toggle} aria-expanded={open} data-no-lift>
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        <MonitorHead label={t('studioChrome.source')} right={<span className="lf-monitor-tc truncate">{name}</span>} />
      </button>
      {open ? (
        <div className="lf-source-frame">
          {block?.src ? (
            <>
              <video key={block.src} ref={video} src={fileUrl(block.src)} muted playsInline preload="auto" />
              <span className="lf-tag">{t('studioChrome.before')}</span>
            </>
          ) : <p className="lf-source-empty">{t('studioChrome.noSource')}</p>}
        </div>
      ) : null}
    </div>
  );
}

/* ── the status bar ── */

/** Each core's load, asked once a second while the window is in sight. */
function useCores(): number[] {
  const [cores, setCores] = React.useState<number[]>([]);
  React.useEffect(() => {
    let gone = false;
    const ask = () => { if (document.visibilityState === 'visible') void api.cpu().then((c) => { if (!gone) setCores(c); }, () => {}); };
    ask();
    const id = window.setInterval(ask, 1000);
    return () => { gone = true; window.clearInterval(id); };
  }, []);
  return cores;
}

/** Under the panes: where the playhead is in frames, a bar of the film's length, and the computer's cores. */
export function StudioStatusBar({ clock, timeMs, totalMs, fps, style }: {
  clock: PlaybackClock; timeMs: number; totalMs: number; fps: number; style?: React.CSSProperties;
}) {
  const t = useT();
  const cores = useCores();
  const bar = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const show = () => { if (bar.current) bar.current.style.transform = `scaleX(${totalMs > 0 ? Math.min(1, clock.get() / totalMs) : 0})`; };
    show();
    return clock.subscribe(show);
  }, [clock, totalMs, timeMs]);
  return (
    <div className="lf-statusbar" style={style}>
      <span className="lf-monitor-label">{t('studioChrome.frame')}</span>
      <span className="lf-meter" aria-hidden><span ref={bar} /></span>
      <LiveText clock={clock} timeMs={timeMs} format={(ms) => `${frameReadout(ms, totalMs, fps)} · ${Math.round(fps * 100) / 100} ${t('studioChrome.fps')}`} className="lf-monitor-tc" />
      <span className="min-w-0 flex-1" />
      {cores.length ? (
        <>
          <span className="lf-monitor-label">{t('studioChrome.cpu').replace('{n}', String(cores.length))}</span>
          <span className="lf-cores" role="img" aria-label={`${Math.round((cores.reduce((a, b) => a + b, 0) / cores.length) * 100)}%`}>
            {cores.map((c, i) => <span key={i} style={{ height: `${Math.max(8, c * 100)}%` }} data-hot={c > 0.85 ? '' : undefined} />)}
          </span>
          <span className="lf-monitor-tc">{Math.round((cores.reduce((a, b) => a + b, 0) / cores.length) * 100)}%</span>
        </>
      ) : null}
    </div>
  );
}
