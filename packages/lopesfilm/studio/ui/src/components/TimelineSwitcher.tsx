import * as React from 'react';
import { Copy, Pencil, Plus, Trash2, ChevronLeft, ChevronRight, X } from '@/lib/icons';
import { useT } from '@/i18n';
import { ConfirmDialog } from './ConfirmDialog';
import { ContextMenu, type ContextMenuEntry } from './ContextMenu';

export interface TimelineChoice { folder: string; name: string; main: boolean; current: boolean; clips?: number; durationMs?: number }

export interface TimelineActions {
  items: readonly TimelineChoice[];
  onPick: (item: TimelineChoice) => void;
  /** a new timeline: empty in the project's format, or a copy of `from` ('' the main one) */
  onCreate: (name: string, from?: string) => Promise<void>;
  onRename?: (item: TimelineChoice, name: string) => Promise<void>;
  /** the timelines (not the main one) in their new order */
  onReorder?: (folders: string[]) => Promise<void>;
  /** take a timeline out of the project (its folder to the Trash) */
  onDelete?: (item: TimelineChoice) => Promise<void>;
}

const key = (item: TimelineChoice) => item.folder || 'main';
const length = (ms = 0) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/**
 * The project's timelines as tabs above its timeline (Figma "Fase 2"): a click opens one, a double click renames it, a
 * drag puts it elsewhere, a right click gives its menu (rename, duplicate, move, delete), and + makes a new one, empty
 * in the project's format or a copy of the open one. Deleting asks first. Author: Lopes.
 */
export function TimelineSwitcher({ items, onPick, onCreate, onRename, onReorder, onDelete }: TimelineActions) {
  const t = useT();
  const [busy, setBusy] = React.useState(false);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState('');
  const [menu, setMenu] = React.useState<{ x: number; y: number; entries: ContextMenuEntry[] } | null>(null);
  const [asking, setAsking] = React.useState<TimelineChoice | null>(null);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const [over, setOver] = React.useState<{ key: string; after: boolean } | null>(null);
  const plusRef = React.useRef<HTMLButtonElement>(null);
  const label = (item: TimelineChoice) => (item.main ? (item.name || t('timelines.main')) : item.name);
  const current = items.find((i) => i.current) ?? items[0];

  const run = async (job: () => Promise<void>) => { if (busy) return; setBusy(true); try { await job(); } finally { setBusy(false); } };
  const nextName = () => `${t('timelines.untitled')} ${items.length + 1}`;
  const makeEmpty = () => run(() => onCreate(nextName()));
  const duplicate = (item: TimelineChoice) => run(() => onCreate(t('timelines.copyOf').replace('{name}', label(item)), item.folder));
  const startRename = (item: TimelineChoice) => { if (!onRename) return; setEditing(key(item)); setDraft(label(item)); };
  const commitRename = async (item: TimelineChoice) => {
    const name = draft.trim();
    setEditing(null);
    if (name && name !== label(item) && onRename) await run(() => onRename(item, name));
  };
  const others = items.filter((i) => !i.main);
  const move = (item: TimelineChoice, by: number) => {
    if (!onReorder) return;
    const list = others.map((i) => i.folder);
    const at = list.indexOf(item.folder);
    const to = at + by;
    if (at < 0 || to < 0 || to >= list.length) return;
    list.splice(at, 1);
    list.splice(to, 0, item.folder);
    void run(() => onReorder(list));
  };
  const openMenu = (e: React.MouseEvent, item: TimelineChoice) => {
    e.preventDefault();
    const index = others.findIndex((i) => i.folder === item.folder);
    const entries: ContextMenuEntry[] = [
      ...(onRename ? [{ id: 'rename', label: t('timelines.rename'), icon: <Pencil size={14} />, onSelect: () => startRename(item) }] : []),
      { id: 'duplicate', label: t('timelines.duplicate'), icon: <Copy size={14} />, onSelect: () => { void duplicate(item); } },
      ...(!item.main && onReorder ? [
        { id: 'sep-move', separator: true as const },
        { id: 'left', label: t('timelines.moveLeft'), icon: <ChevronLeft size={14} />, disabled: index <= 0, hint: '', onSelect: () => move(item, -1) },
        { id: 'right', label: t('timelines.moveRight'), icon: <ChevronRight size={14} />, disabled: index >= others.length - 1, hint: '', onSelect: () => move(item, 1) },
      ] : []),
      ...(!item.main && onDelete ? [
        { id: 'sep-del', separator: true as const },
        { id: 'delete', label: t('timelines.delete'), icon: <Trash2 size={14} />, danger: true, onSelect: () => setAsking(item) },
      ] : []),
    ];
    setMenu({ x: e.clientX, y: e.clientY, entries });
  };
  const openPlus = () => {
    const r = plusRef.current?.getBoundingClientRect();
    if (!r) return;
    setMenu({ x: r.left, y: r.bottom + 4, entries: [
      { id: 'empty', label: t('timelines.newEmpty'), icon: <Plus size={14} />, onSelect: () => { void makeEmpty(); } },
      ...(current ? [{ id: 'dup', label: `${t('timelines.duplicate')} “${label(current)}”`, icon: <Copy size={14} />, onSelect: () => { void duplicate(current); } }] : []),
    ] });
  };
  const drop = (target: TimelineChoice, after: boolean) => {
    const from = dragging;
    setDragging(null);
    setOver(null);
    if (!from || !onReorder || target.main && !after) return;
    const list = others.map((i) => i.folder).filter((f) => f !== from);
    let at = target.main ? 0 : list.indexOf(target.folder) + (after ? 1 : 0);
    if (at < 0) at = list.length;
    list.splice(at, 0, from);
    if (list.join('|') !== others.map((i) => i.folder).join('|')) void run(() => onReorder(list));
  };

  return (
    <div role="tablist" aria-label={t('timelines.title')} data-timeline-tabs="" data-dock-grip="timeline" className="flex h-[34px] shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--border)] bg-[var(--bg-panel)] px-2 [scrollbar-width:none]">
      {items.map((item) => {
        const k = key(item);
        const name = label(item);
        const marked = over?.key === k;
        return (
          <div key={k} className="relative flex shrink-0 items-center"
            draggable={!item.main && Boolean(onReorder) && editing !== k}
            onDragStart={(e) => { if (item.main) return; setDragging(item.folder); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/x-lopes-timeline', item.folder); }}
            onDragEnd={() => { setDragging(null); setOver(null); }}
            onDragOver={(e) => { if (!dragging) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); setOver({ key: k, after: e.clientX > r.left + r.width / 2 }); }}
            onDragLeave={() => setOver((o) => (o?.key === k ? null : o))}
            onDrop={(e) => { e.preventDefault(); drop(item, over?.key === k ? over.after : true); }}>
            {marked ? <span aria-hidden className={`absolute bottom-1 top-1 w-[2px] rounded-full bg-[var(--accent)] ${over!.after ? '-right-[3px]' : '-left-[3px]'}`} /> : null}
            {editing === k ? (
              <input autoFocus value={draft} aria-label={t('timelines.rename')} data-timeline-rename=""
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => { void commitRename(item); }}
                onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); void commitRename(item); } if (e.key === 'Escape') setEditing(null); }}
                className="h-[26px] w-[160px] rounded-[7px] border border-[var(--accent)] bg-[var(--bg-app)] px-2 text-[12px] text-[var(--text)] outline-none shadow-[0_0_0_3px_var(--accent-soft)]" />
            ) : (
              <button type="button" role="tab" aria-selected={item.current} data-timeline-tab={item.main ? 'main' : item.folder}
                title={item.clips != null ? `${name} · ${t('timelines.clips').replace('{n}', String(item.clips))} · ${length(item.durationMs)}` : name}
                onClick={() => { if (!item.current) onPick(item); }}
                onDoubleClick={() => startRename(item)}
                onContextMenu={(e) => openMenu(e, item)}
                style={{ opacity: dragging === item.folder ? 0.45 : 1 }}
                className={`group flex h-[26px] max-w-[200px] items-center gap-1.5 rounded-[7px] pl-2.5 ${item.main || !onDelete ? 'pr-2.5' : 'pr-1'} text-[12px] font-medium ${item.current
                  ? 'bg-[var(--bg-pressed)] text-[var(--text)] shadow-[inset_0_0_0_1px_var(--border)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]'}`}>
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.current ? 'bg-[var(--accent)]' : 'bg-[var(--text-faint)]'}`} aria-hidden />
                <span className="truncate">{name}</span>
                {item.durationMs ? <span className="shrink-0 text-[10.5px] tabular-nums text-[var(--text-faint)]">{length(item.durationMs)}</span> : null}
                {!item.main && onDelete ? (
                  <span role="button" tabIndex={-1} data-timeline-delete={item.folder} aria-label={t('timelines.delete')} title={t('timelines.delete')}
                    onClick={(e) => { e.stopPropagation(); setAsking(item); }}
                    className="ml-0.5 grid h-[18px] w-[18px] place-items-center rounded-[5px] text-[var(--text-faint)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--bg-hover)] hover:text-[var(--text)]">
                    <X size={11} aria-hidden />
                  </span>
                ) : null}
              </button>
            )}
          </div>
        );
      })}
      <button ref={plusRef} type="button" data-timeline-new="" aria-label={t('timelines.new')} title={t('timelines.new')} disabled={busy} onClick={openPlus}
        className="flex h-[26px] shrink-0 items-center gap-1 rounded-[7px] px-2 text-[12px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)] disabled:opacity-50">
        <Plus size={13} aria-hidden />
      </button>
      {menu ? <ContextMenu x={menu.x} y={menu.y} items={menu.entries} onClose={() => setMenu(null)} trigger={plusRef} /> : null}
      <ConfirmDialog open={asking !== null} danger
        title={t('timelines.deleteTitle').replace('{name}', asking ? label(asking) : '')}
        description={t('timelines.deleteBody')}
        confirmLabel={t('timelines.delete')} cancelLabel={t('timelines.cancel')}
        onConfirm={() => { const item = asking; setAsking(null); if (item && onDelete) void run(() => onDelete(item)); }}
        onCancel={() => setAsking(null)} />
    </div>
  );
}
