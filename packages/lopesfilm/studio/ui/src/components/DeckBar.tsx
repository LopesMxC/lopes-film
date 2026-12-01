import * as React from 'react';

export interface DeckItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  on?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/**
 * The places a project is worked in, as one row of segments in the top bar (as editors on the market do): one tap
 * each, the one open lit. It only moves what the panes' own buttons already move. The main action (export) is its own
 * crimson button beside it (`action`).
 */
export function DeckBar({ items, action }: { items: DeckItem[]; action?: DeckItem }): React.JSX.Element {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <nav data-deck-bar="" aria-label="Pages" className="lf-ws">
        {items.map((item) => (
          <button key={item.id} type="button" data-deck-item={item.id} data-work-mode={item.id === 'edit' || item.id === 'canvas' ? item.id : undefined} data-on={item.on ? '' : undefined} disabled={item.disabled} aria-pressed={!!item.on}
            onClick={item.onClick} className="lf-ws-item" title={item.label}>
            <span className="lf-ws-icon">{item.icon}</span>
            <span className="lf-ws-label">{item.label}</span>
          </button>
        ))}
      </nav>
      {action ? (
        <button type="button" data-deck-item={action.id} data-spark="" disabled={action.disabled} onClick={action.onClick} className="lf-export">
          {action.icon}
          <span>{action.label}</span>
        </button>
      ) : null}
    </div>
  );
}
