/**
 * Whether an agent is working in this page's project now: its tab of the app's window says so (lib/host.ts `tabs`).
 * Meanwhile the film may point at a file the agent is about to write or has just removed: what cannot be drawn then
 * is on its way, not broken. Without an app around Studio there is no telling, and it is false.
 */
import React from 'react';
import { studioHost, type HostTab } from '@/lib/host';

/* the timeline's own window has no host: the editor's window tells it (lib/timeline-window `working`) */
let told = false;
const listeners = new Set<(on: boolean) => void>();
export function tellAgentWorking(on: boolean) { told = on; for (const l of [...listeners]) l(on); }

export function useAgentWorking(): boolean {
  const [working, setWorking] = React.useState(() => (studioHost?.tabs ? false : told));
  React.useEffect(() => {
    const host = studioHost?.tabs;
    if (!host) { listeners.add(setWorking); setWorking(told); return () => { listeners.delete(setWorking); }; }
    let alive = true;
    let self: string | null = null;
    const read = (tabs: HostTab[]) => { if (alive) setWorking(Boolean(self && tabs.find((tab) => tab.id === self)?.working)); };
    void host.list().then((r) => { self = r.self; read(r.tabs); }, () => {});
    const stop = host.onChange(read);
    return () => { alive = false; stop(); };
  }, []);
  return working;
}
