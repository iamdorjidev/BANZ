"use client";

import { useEffect, useRef } from "react";

const COLORS = ["#6e1530", "#2f9488", "#f0b72f", "#f2683f", "#c8203a", "#f8c457", "#ffffff"];

type Bit = { x: number; y: number; vx: number; vy: number; w: number; h: number; r: number; vr: number; c: string; star?: boolean };

/**
 * Party poppers from both bottom corners, a confetti shower from the top and
 * twinkling stars, drawn on one canvas over the whole screen.
 */
function Confetti({ duration = 7000 }: { duration?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = (canvas.width = window.innerWidth * dpr);
    const H = (canvas.height = window.innerHeight * dpr);
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const bits: Bit[] = [];

    const popper = (x: number, dir: 1 | -1, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (-90 + dir * rand(15, 55)) * (Math.PI / 180);
        const speed = rand(18, 34) * dpr;
        bits.push({ x, y: H, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, w: rand(6, 12) * dpr, h: rand(10, 20) * dpr, r: rand(0, 6), vr: rand(-0.3, 0.3), c: COLORS[i % COLORS.length] });
      }
    };
    const shower = (count: number) => {
      for (let i = 0; i < count; i++)
        bits.push({ x: rand(0, W), y: rand(-H * 0.6, 0), vx: rand(-2, 2) * dpr, vy: rand(2, 6) * dpr, w: rand(6, 11) * dpr, h: rand(9, 16) * dpr, r: rand(0, 6), vr: rand(-0.2, 0.2), c: COLORS[i % COLORS.length] });
    };
    const stars = (count: number) => {
      for (let i = 0; i < count; i++)
        bits.push({ x: rand(W * 0.15, W * 0.85), y: rand(H * 0.1, H * 0.8), vx: 0, vy: 0, w: rand(6, 16) * dpr, h: 0, r: rand(0, 6), vr: rand(0.05, 0.15), c: "#fff3b0", star: true });
    };

    popper(0, 1, 160);
    popper(W, -1, 160);
    stars(40);
    const t1 = setTimeout(() => shower(220), 350);
    const t2 = setTimeout(() => {
      popper(0, 1, 110);
      popper(W, -1, 110);
    }, 1400);

    const start = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      const fade = Math.min(1, Math.max(0, (duration - t) / 1200));
      for (const b of bits) {
        if (b.star) {
          const s = b.w * (0.5 + 0.5 * Math.sin(t / 180 + b.r * 10));
          ctx.globalAlpha = fade * (0.4 + 0.6 * Math.abs(Math.sin(t / 250 + b.r)));
          ctx.fillStyle = b.c;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rr = k % 2 ? s * 0.25 : s;
            const a = (k * Math.PI) / 4 + b.r;
            ctx.lineTo(b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr);
          }
          ctx.fill();
          continue;
        }
        b.vy += 0.45 * dpr; // gravity
        b.vx *= 0.985;
        b.vy *= 0.985;
        b.x += b.vx;
        b.y += b.vy;
        b.r += b.vr;
        ctx.globalAlpha = fade;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.r);
        ctx.scale(1, Math.cos(t / 120 + b.r)); // flutter
        ctx.fillStyle = b.c;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      }
      if (t < duration) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [duration]);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-40 h-full w-full" aria-hidden />;
}

/** Full-screen winner announcement with shining rays, sparkles and confetti. */
export function Celebration({ prize, number, name, onClose }: { prize: string; number: string; name: string; onClose: () => void }) {
  return (
    <div role="alert" className="fixed inset-0 z-30 flex items-center justify-center overflow-hidden bg-maroon-deep/70 backdrop-blur-[2px] [animation:celebrate-in_400ms_ease-out]">
      {/* Shining rays */}
      <div
        aria-hidden
        className="absolute top-1/2 left-1/2 h-[220vmax] w-[220vmax] -translate-x-1/2 -translate-y-1/2 [animation:celebrate-spin_14s_linear_infinite] bg-[repeating-conic-gradient(from_0deg,rgb(248_196_87/0.38)_0deg_7deg,transparent_7deg_18deg)] [mask-image:radial-gradient(circle,black_0%,black_25%,transparent_60%)]"
      />
      <div aria-hidden className="absolute top-1/2 left-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(255_240_180/0.9),rgb(248_196_87/0.35)_45%,transparent_70%)] [animation:celebrate-pulse_1.4s_ease-in-out_infinite]" />

      <div className="relative mx-6 rounded-[2rem] bg-cream px-10 py-10 text-center shadow-[0_0_80px_rgb(248_196_87/0.9)] ring-8 ring-gold [animation:celebrate-pop_700ms_cubic-bezier(0.2,1.6,0.4,1)]">
        <p className="font-sans text-[clamp(1.5rem,3vw,2.5rem)] font-black uppercase italic text-saffron-ink">🎉 {prize} 🎉</p>
        <p className="mt-2 font-mono text-[clamp(3.5rem,10vw,9rem)] leading-none font-black text-heading">{number}</p>
        <p className="mt-3 font-display text-[clamp(2.25rem,5vw,4.5rem)] leading-tight text-maroon">{name}</p>
        <p className="mt-4 font-sans text-[clamp(1.25rem,2.4vw,2rem)] font-black uppercase italic text-saffron-ink">Congratulations!</p>
      </div>

      <Confetti />

      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute top-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-cream text-[1.75rem] font-bold text-heading shadow-xl ring-4 ring-gold hover:bg-gold"
      >
        ✕
      </button>

      <style>{`
        @keyframes celebrate-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes celebrate-spin { to { transform: translate(-50%, -50%) rotate(360deg) } }
        @keyframes celebrate-pulse { 0%, 100% { opacity: .75; transform: translate(-50%, -50%) scale(.92) } 50% { opacity: 1; transform: translate(-50%, -50%) scale(1.06) } }
        @keyframes celebrate-pop { 0% { transform: scale(.3); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
      `}</style>
    </div>
  );
}
