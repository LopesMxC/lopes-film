/**
 * Settings → Privacy and activity (only inside the app: lib/host.ts `media`, `activity`). The system's permissions
 * Lopes.Film uses, each with where it stands and the way to allow it; then the activity monitor: off until turned on,
 * what is in front now and today's time per app, and the way to erase it all.
 */
import React from 'react';
import { useT } from '@/i18n';
import { studioHost, type HostActivity, type HostMediaKind, type HostMediaStatus } from '@/lib/host';
import { SettingsButton, SettingsGroup, SettingsItem, SettingsPage, SettingsStatus, SettingsSwitch } from './ui';

/** 3725 s → "1 h 02 min"; 95 s → "1 min"; under a minute → "< 1 min". */
export function duration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  if (m < 1) return '< 1 min';
  const h = Math.floor(m / 60);
  return h ? `${h} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`;
}

const KINDS: HostMediaKind[] = ['microphone', 'camera', 'accessibility'];

function PermissionRow({ kind, platform }: { kind: HostMediaKind; platform: string }) {
  const t = useT();
  const media = studioHost?.media;
  const [status, setStatus] = React.useState<HostMediaStatus | null>(null);
  const read = React.useCallback(() => { void media?.status(kind).then(setStatus).catch(() => setStatus('unknown')); }, [media, kind]);
  /* read again when the window comes back: the person may have just changed it in the system's settings */
  React.useEffect(() => { read(); window.addEventListener('focus', read); return () => window.removeEventListener('focus', read); }, [read]);
  if (!media) return null;
  const notNeeded = kind === 'accessibility' && platform !== 'darwin';
  const label = notNeeded ? t('settings.privacy.notNeeded')
    : status === 'granted' ? t('settings.privacy.granted')
      : status === 'denied' || status === 'restricted' ? t('settings.privacy.denied') : t('settings.privacy.notAsked');
  const ask = async () => { const got = await media.request(kind).catch(() => 'unknown' as const); setStatus(got); if (got !== 'granted' && kind !== 'accessibility') void media.openSettings(kind); };
  return (
    <SettingsItem title={t(`settings.privacy.${kind}`)} description={t(`settings.privacy.${kind}Hint`)}
      control={<>
        <SettingsStatus tone={status === 'granted' || notNeeded ? 'ok' : 'muted'}>{label}</SettingsStatus>
        {!notNeeded && status !== 'granted' ? (
          status === 'not-determined' ? <SettingsButton onClick={() => void ask()}>{t('settings.privacy.ask')}</SettingsButton>
            : <SettingsButton onClick={() => void media.openSettings(kind)}>{t('settings.privacy.open')}</SettingsButton>
        ) : null}
      </>} />
  );
}

function ActivityGroup() {
  const t = useT();
  const activity = studioHost?.activity;
  const [snap, setSnap] = React.useState<HostActivity | null>(null);
  React.useEffect(() => {
    if (!activity) return undefined;
    void activity.get().then(setSnap).catch(() => {});
    return activity.onChange(setSnap);
  }, [activity]);
  if (!activity || !snap) return null;
  const set = (next: { enabled?: boolean; titles?: boolean }) => {
    setSnap({ ...snap, ...next });
    /* titles on a Mac read System Events and need Accessibility: the system asked first */
    if (next.titles && snap.platform === 'darwin') void studioHost?.media?.request('accessibility');
    void activity.set(next).then((s) => { if (s) setSnap(s); });
  };
  return (
    <SettingsGroup title={t('settings.privacy.activity')} footnote={snap.platform === 'linux' ? t('settings.privacy.linux') : undefined}>
      <SettingsItem title={t('settings.privacy.activityOn')} description={t('settings.privacy.activityOnHint')}
        control={<SettingsSwitch checked={snap.enabled} onChange={(on) => set({ enabled: on })} label={t('settings.privacy.activityOn')} />} />
      <SettingsItem title={t('settings.privacy.titles')} description={t('settings.privacy.titlesHint')}
        control={<SettingsSwitch checked={snap.titles} disabled={!snap.enabled} onChange={(on) => set({ titles: on })} label={t('settings.privacy.titles')} />} />
      {snap.enabled ? (
        <SettingsItem title={t('settings.privacy.now')}
          description={snap.now ? <span className="text-[var(--text)]">{snap.now.app}{snap.now.title ? <span className="text-[var(--text-muted)]">{`, ${snap.now.title}`}</span> : null}</span> : '·'} />
      ) : null}
      <SettingsItem title={t('settings.privacy.today')}
        control={snap.today.length ? <SettingsButton variant="quiet" onClick={() => void activity.erase().then((s) => { if (s) setSnap(s); })}>{t('settings.privacy.erase')}</SettingsButton> : undefined}>
        {snap.today.length ? (
          <ul data-activity-today="" className="flex flex-col gap-1.5">
            {snap.today.slice(0, 12).map((row) => (
              <li key={row.app} className="text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-[var(--text)]">{row.app}</span>
                  <span className="shrink-0 tabular-nums text-[var(--text-muted)]">{duration(row.seconds)}</span>
                </div>
                {row.titles.length ? (
                  <ul className="mt-0.5 flex flex-col gap-0.5 pl-3">
                    {row.titles.slice(0, 3).map((w) => (
                      <li key={w.title} className="flex items-center justify-between gap-3 text-[12px] text-[var(--text-muted)]">
                        <span className="min-w-0 truncate">{w.title}</span>
                        <span className="shrink-0 tabular-nums">{duration(w.seconds)}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        ) : <p className="text-[13px] text-[var(--text-muted)]">{t('settings.privacy.nothing')}</p>}
      </SettingsItem>
    </SettingsGroup>
  );
}

export function PrivacySection() {
  const t = useT();
  const platform = (globalThis as { lopesfilmNative?: { platform?: string } }).lopesfilmNative?.platform ?? '';
  return (
    <SettingsPage note={t('settings.privacy.intro')}>
      {studioHost?.media ? (
        <SettingsGroup title={t('settings.privacy.permissions')}>
          {KINDS.map((kind) => <PermissionRow key={kind} kind={kind} platform={platform} />)}
        </SettingsGroup>
      ) : null}
      <ActivityGroup />
    </SettingsPage>
  );
}
