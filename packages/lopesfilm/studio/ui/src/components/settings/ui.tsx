/**
 * The parts every section of Settings is made of (Figma "Configurações — nova"). A page is a column of cards; a card
 * has its title and its rows parted by hairlines, each row its name and what it does on the left, its control on the
 * right. A choice of two or three is a segmented control with a pill that slides, on/off a switch, a longer list a
 * select. Every control has hover, press and focus. Author: Lopes.
 */
import React from 'react';

/** The page and its cards arrive one after another, 40 ms apart (still under reduced motion). */
const ST_CSS = `
@keyframes st-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.st-card{animation:st-rise var(--d-slow,400ms) var(--ease-smooth,cubic-bezier(.22,1,.36,1)) both;animation-delay:calc(var(--i,0)*40ms)}
.st-row{transition:background-color var(--d-out,120ms) var(--ease-ui,ease)}
@media (hover:hover) and (pointer:fine){.st-row:hover{background:var(--bg-hover)}}
@media (prefers-reduced-motion:reduce){.st-card{animation:none}}
html[data-ui-motion='reduced'] .st-card{animation:none}
`;

/** A section's body: an optional note, then its cards. */
export function SettingsPage({ note, children }: { note?: React.ReactNode; children: React.ReactNode }) {
  let i = 0;
  return (
    <div className="flex flex-col gap-3.5">
      <style>{ST_CSS}</style>
      {note ? <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">{note}</p> : null}
      {React.Children.map(children, (child) => (React.isValidElement(child) && child.type === SettingsGroup
        ? React.cloneElement(child as React.ReactElement<{ index?: number }>, { index: i++ }) : child))}
    </div>
  );
}

/** A card: its title, its rows; `footnote` under it. */
export function SettingsGroup({ title, footnote, children, index = 0 }: { title?: React.ReactNode; footnote?: React.ReactNode; children: React.ReactNode; index?: number }) {
  return (
    <section className="st-card" style={{ ['--i' as string]: index }}>
      <div className="overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--bg-panel)]">
        {title ? <h3 className="px-[18px] pb-1.5 pt-3.5 text-[13px] font-semibold text-[var(--text)]">{title}</h3> : null}
        <div className="flex flex-col divide-y divide-[var(--border)]">{children}</div>
      </div>
      {footnote ? <p className="px-1.5 pt-2 text-[12px] leading-relaxed text-[var(--text-faint)]">{footnote}</p> : null}
    </section>
  );
}

/** One row: a mark, a name (a badge beside it), what it does, its control; `children` open under it. */
export function SettingsItem({ mark, title, badge, description, control, children }: {
  mark?: React.ReactNode;
  title: React.ReactNode;
  badge?: React.ReactNode;
  description?: React.ReactNode;
  control?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="st-row px-[18px] py-3">
      <div className="flex min-h-9 items-center gap-4">
        {mark ? <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[var(--accent-soft)] text-[var(--accent)]">{mark}</span> : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-[13.5px] font-medium text-[var(--text)]">{title}</span>
            {badge}
          </div>
          {description ? <div className="mt-0.5 text-[12px] leading-[1.5] text-[var(--text-muted)]">{description}</div> : null}
        </div>
        {control ? <div className="flex shrink-0 items-center gap-2">{control}</div> : null}
      </div>
      {children ? <div className="pt-3">{children}</div> : null}
    </div>
  );
}

/** "Connected", with a green dot and whatever tells which connection it is. */
export function SettingsStatus({ tone = 'ok', children }: { tone?: 'ok' | 'muted'; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--text-muted)]">
      <span className={`h-1.5 w-1.5 rounded-full ${tone === 'ok' ? 'bg-[var(--ok)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--ok)_20%,transparent)]' : 'bg-[var(--text-faint)]'}`} aria-hidden />
      {children}
    </span>
  );
}

const BUTTON = {
  default: 'border border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]',
  primary: 'border border-transparent bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_6px_16px_-8px_var(--accent)] hover:brightness-110',
  quiet: 'border border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]',
};

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON };

export function SettingsButton({ variant = 'default', className = '', style, ...props }: ButtonProps) {
  return (
    <button type="button" {...props} data-spark={variant === 'primary' ? '' : undefined} style={style}
      className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-3 text-[12.5px] font-medium disabled:pointer-events-none disabled:opacity-50 ${BUTTON[variant]} ${className}`} />
  );
}

/** A link that looks like a button (an install page, a key page). */
export function SettingsLinkButton({ className = '', ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a target="_blank" rel="noreferrer" {...props}
      className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-3 text-[12.5px] font-medium ${BUTTON.default} ${className}`} />
  );
}

/** On or off: the knob slides 16 px. */
export function SettingsSwitch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} title={label} disabled={disabled} onClick={() => onChange(!checked)} data-no-lift=""
      className={`relative h-5 w-9 shrink-0 rounded-full disabled:opacity-50 ${checked ? 'bg-[var(--switch-on,var(--accent))]' : 'bg-[var(--bg-pressed)]'}`}>
      <span className="absolute left-[2px] top-[2px] h-4 w-4 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.3)]"
        style={{ transform: checked ? 'translateX(16px)' : 'none', transition: 'transform var(--d-fast,250ms) var(--ease-smooth,ease)' }} />
    </button>
  );
}

/** One of two or three, all in view: a raised pill slides to the chosen one (250 ms, both ways). */
export function SettingsSegmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string; icon?: React.ReactNode }>;
  onChange: (value: T) => void;
}) {
  const box = React.useRef<HTMLDivElement>(null);
  const [pill, setPill] = React.useState<{ x: number; w: number } | null>(null);
  React.useLayoutEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
  }, [value, options.length]);
  return (
    <div ref={box} role="radiogroup" aria-label={label} className="relative inline-flex shrink-0 gap-0.5 rounded-[9px] border border-[var(--border)] bg-[var(--bg-app)] p-[3px]">
      {pill ? <span aria-hidden className="absolute bottom-[3px] top-[3px] rounded-[7px] border border-[var(--border)] bg-[var(--bg-raised)] shadow-[var(--shadow-sm)]"
        style={{ left: 0, width: pill.w, transform: `translateX(${pill.x}px)`, transition: 'transform var(--d-fast,250ms) var(--ease-smooth,ease), width var(--d-fast,250ms) var(--ease-smooth,ease)' }} /> : null}
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button key={option.value} type="button" role="radio" aria-checked={on} data-no-lift="" onClick={() => { if (!on) onChange(option.value); }}
            className={`relative z-[1] inline-flex h-[26px] items-center gap-1.5 whitespace-nowrap rounded-[7px] px-2.5 text-[12.5px] font-medium ${
              on ? 'text-[var(--text)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}>
            {option.icon ? <span className={`flex shrink-0 ${on ? 'text-[var(--accent)]' : ''}`}>{option.icon}</span> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** A text field. */
export const SettingsField = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function SettingsField({ className = '', ...props }, ref) {
  return (
    <input ref={ref} {...props}
      className={`h-9 w-full min-w-0 rounded-[9px] border border-[var(--border)] bg-[var(--bg-app)] px-3 text-[13px] text-[var(--text)] outline-none transition placeholder:text-[var(--text-faint)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-soft)] ${className}`} />
  );
});

/** A form that opened under a row. */
export function SettingsInset({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--bg-app)] p-3.5">{children}</div>;
}

export const settingsLink = 'inline-flex items-center gap-1 text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text)] hover:underline';
export const settingsError = 'text-[12.5px] leading-relaxed text-[var(--err)]';
