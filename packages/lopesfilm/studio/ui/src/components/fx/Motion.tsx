import * as React from 'react';

const reduced = () => typeof window !== 'undefined'
  && (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.uiMotion === 'reduced');

/**
 * Words that arrive one after another out of a blur (our own take on React Bits' BlurText): 40 ms apart, 500 ms each.
 * Author: Lopes.
 */
export function BlurText({ text, className }: { text: string; className?: string }): React.JSX.Element {
  const words = text.split(/(\s+)/);
  let n = 0;
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (/^\s+$/.test(w) ? w : <span key={i} aria-hidden className="lf-blur-word" style={{ animationDelay: `${(n++) * 40}ms` }}>{w}</span>))}
    </span>
  );
}

/**
 * A number that counts to its value instead of jumping (our own take on React Bits' CountUp): 600 ms with the smooth
 * ease-out, or at once under "reduce motion". Author: Lopes.
 */
export function CountUp({ value, format = (v) => String(Math.round(v)), ms = 600 }: { value: number; format?: (v: number) => string; ms?: number }): React.JSX.Element {
  const [shown, setShown] = React.useState(value);
  const from = React.useRef(value);
  React.useEffect(() => {
    if (reduced()) { setShown(value); from.current = value; return; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const e = 1 - (1 - p) ** 3;
      const v = a + (value - a) * e;
      setShown(v);
      from.current = v;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <span style={{ fontVariantNumeric: 'tabular-nums' }}>{format(shown)}</span>;
}
