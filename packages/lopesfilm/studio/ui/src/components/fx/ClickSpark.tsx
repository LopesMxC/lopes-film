import * as React from 'react';

/**
 * A short burst of sparks where a main action is clicked (our own take on React Bits' ClickSpark). One canvas over the
 * whole window, drawn only while a burst is alive; it listens for clicks on anything marked `data-spark`. Nothing under
 * "reduce motion". Author: Lopes.
 */
export function ClickSpark(): React.JSX.Element {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    type Spark = { x: number; y: number; a: number; born: number };
    let sparks: Spark[] = [];
    let raf = 0;
    const LIFE = 420, COUNT = 8, REACH = 18, LEN = 7;
    const size = () => {
      const dpr = devicePixelRatio || 1;
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const tick = (now: number) => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      sparks = sparks.filter((s) => now - s.born < LIFE);
      const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e0405a';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const s of sparks) {
        const p = (now - s.born) / LIFE;
        const ease = 1 - (1 - p) ** 3;
        const d = 4 + ease * REACH;
        const l = LEN * (1 - ease);
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(s.a) * d, s.y + Math.sin(s.a) * d);
        ctx.lineTo(s.x + Math.cos(s.a) * (d + l), s.y + Math.sin(s.a) * (d + l));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = sparks.length ? requestAnimationFrame(tick) : 0;
      if (!raf) canvas.style.display = 'none';
    };
    const onClick = (event: MouseEvent) => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.uiMotion === 'reduced') return;
      const target = event.target instanceof Element ? event.target.closest('[data-spark]') : null;
      if (!target || (target as HTMLButtonElement).disabled) return;
      const now = performance.now();
      for (let i = 0; i < COUNT; i += 1) sparks.push({ x: event.clientX, y: event.clientY, a: (Math.PI * 2 * i) / COUNT, born: now });
      /* the canvas is there only while a burst is: a window-sized layer kept for nothing costs every frame */
      if (!raf) { canvas.style.display = 'block'; size(); raf = requestAnimationFrame(tick); }
    };
    addEventListener('click', onClick, true);
    return () => { cancelAnimationFrame(raf); removeEventListener('click', onClick, true); };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[10200]" style={{ width: '100vw', height: '100vh', display: 'none' }} />;
}
