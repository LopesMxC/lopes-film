import * as React from 'react';

/**
 * A slow aurora of soft lights behind a start page (our own take on React Bits' Aurora/Silk). Drawn on a small canvas
 * scaled up (cheap), it pauses when the window is hidden or loses focus and stands still under "reduce motion", so it
 * never costs the editor anything. Author: Lopes.
 */
export function Aurora({ colors, speed = 1 }: { colors?: string[]; speed?: number }): React.JSX.Element {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue('--accent').trim() || '#e0405a';
    const palette = colors ?? [accent, '#3e4fa8', '#6b2b3a', accent];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.uiMotion === 'reduced';
    const W = 160, H = 90;
    canvas.width = W; canvas.height = H;
    let raf = 0;
    let t = Math.random() * 100;
    let last = performance.now();
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      palette.forEach((c, i) => {
        const a = t * 0.00012 * speed * (1 + i * 0.37) + i * 1.7;
        const x = W * (0.5 + 0.38 * Math.sin(a * 1.3 + i));
        const y = H * (0.45 + 0.3 * Math.cos(a * 0.9 + i * 2));
        const r = W * (0.42 + 0.12 * Math.sin(a * 0.7 + i));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `${c}55`);
        g.addColorStop(1, `${c}00`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      });
      ctx.globalCompositeOperation = 'source-over';
    };
    const frame = (now: number) => {
      t += Math.min(64, now - last);
      last = now;
      draw();
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && !still && !document.hidden && document.hasFocus()) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    draw();
    start();
    const onVis = () => (document.hidden ? stop() : start());
    addEventListener('blur', stop);
    addEventListener('focus', start);
    document.addEventListener('visibilitychange', onVis);
    return () => { stop(); removeEventListener('blur', stop); removeEventListener('focus', start); document.removeEventListener('visibilitychange', onVis); };
  }, [colors, speed]);
  return <div aria-hidden className="lf-aurora"><canvas ref={ref} style={{ filter: 'blur(24px) saturate(1.1)' }} /></div>;
}
