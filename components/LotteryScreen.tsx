"use client";

import { useEffect, useRef, useState } from "react";
import { lottery } from "@/content/lottery";
import { Seal } from "./Mark";

type Entrant = { id: number; first: string };
type Draw = { place: number; id: number; first: string; drawnAt: string };
type State = { connected: boolean; entries: Entrant[]; draws: Draw[] };

const SPIN_MS = 9000;
// Painted-wheel colours from the design: maroon, teal, khaki gold, saffron yellow.
const COLORS = ["#8a1f2c", "#2f8c99", "#c8a45c", "#e7b13a"];
const label = (n: number) => `BANZ ${String(n).padStart(2, "0")}`;
const pad = (n: number) => String(n).padStart(4, "0");

/** Point on the wheel, angle in degrees clockwise from the top. */
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.sin(a) * r).toFixed(3)} ${(-Math.cos(a) * r).toFixed(3)}`;
};

const STUDS = Array.from({ length: 20 }, (_, i) => i * 18);

/**
 * A wooden prize wheel: carved header, brass studs on a fixed rim, painted
 * slices that spin, an endless-knot hub and a gold pointer at the top.
 */
function Wheel({ entrants, rotation, winner }: { entrants: Entrant[]; rotation: number; winner?: number }) {
  const n = entrants.length;
  const step = 360 / Math.max(n, 1);
  const font = Math.max(2.6, Math.min(8, 300 / Math.max(n, 1)));
  const R = 88;
  return (
    <div className="mx-auto w-full">
      {/* Carved header board */}
      <div className="relative z-10 mx-auto -mb-[5%] w-[62%] rounded-t-[50%_40%] rounded-b-xl border-2 border-[#b98a3e] bg-[linear-gradient(180deg,#7a4524,#4a2412)] px-4 pt-3 pb-2 text-center shadow-xl">
        <p className="font-display text-[clamp(1.5rem,3.4vw,3rem)] leading-none font-semibold tracking-wide text-[#f1cf7a] uppercase [text-shadow:0_2px_0_#2b1308]">
          Lucky Draw
        </p>
        <p className="font-display text-[clamp(0.875rem,1.6vw,1.375rem)] tracking-[0.2em] text-[#f1cf7a]/90 uppercase">Spin to win</p>
      </div>

      <svg viewBox="-104 -108 208 212" className="w-full drop-shadow-[0_24px_30px_rgb(0_0_0/0.45)]" role="img" aria-label="Lucky draw wheel">
        <defs>
          <radialGradient id="wood" cx="40%" cy="35%" r="75%">
            <stop offset="0" stopColor="#8a4f2a" />
            <stop offset="0.7" stopColor="#5c2f17" />
            <stop offset="1" stopColor="#3b1c0c" />
          </radialGradient>
          <radialGradient id="brass" cx="35%" cy="30%" r="70%">
            <stop offset="0" stopColor="#fff1b8" />
            <stop offset="0.45" stopColor="#d9ac4f" />
            <stop offset="1" stopColor="#7d5a1d" />
          </radialGradient>
          <radialGradient id="sheen" cx="35%" cy="25%" r="80%">
            <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Fixed wooden rim with brass studs */}
        <circle r="101" fill="url(#wood)" />
        <circle r="90.5" fill="none" stroke="#c9a04a" strokeWidth="1.2" />
        {STUDS.map((d) => {
          const [x, y] = at(d, 95.5).split(" ");
          return <circle key={d} cx={x} cy={y} r="2.3" fill="url(#brass)" stroke="#5a3a10" strokeWidth="0.3" />;
        })}

        {/* The painted slices: this group spins */}
        <g style={{ transform: `rotate(${rotation}deg)`, transformOrigin: "0px 0px", transition: `transform ${SPIN_MS}ms cubic-bezier(0.1, 0.75, 0.08, 1)` }}>
          {n <= 1 && <circle r={R} fill={n ? COLORS[0] : "#3b1c0c"} />}
          {n > 1 &&
            entrants.map((e, i) => (
              <path
                key={e.id}
                d={`M0 0 L${at(i * step, R)} A${R} ${R} 0 ${step > 180 ? 1 : 0} 1 ${at((i + 1) * step, R)} Z`}
                fill={COLORS[i === n - 1 && n % 4 === 1 ? 2 : i % 4]}
                stroke="#e9c77a"
                strokeWidth={n > 80 ? 0.25 : 0.6}
              />
            ))}
          {winner !== undefined &&
            entrants.map((e, i) =>
              e.id === winner && n > 1 ? (
                <path
                  key="win"
                  d={`M0 0 L${at(i * step, R)} A${R} ${R} 0 ${step > 180 ? 1 : 0} 1 ${at((i + 1) * step, R)} Z`}
                  fill="#fff3c4"
                  fillOpacity="0.25"
                  stroke="#fff1b8"
                  strokeWidth="2"
                  className="animate-pulse"
                />
              ) : null,
            )}
          {n <= 160 &&
            entrants.map((e, i) => {
              const mid = (i + 0.5) * step;
              // Text runs along the slice, flipped on the left half so it is never upside down.
              const left = mid > 180;
              return (
                <text
                  key={e.id}
                  transform={`rotate(${left ? mid + 90 : mid - 90})`}
                  x={left ? -55 : 55}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={font}
                  fontWeight={800}
                  letterSpacing="0.04em"
                  fill="#fbf0d6"
                  stroke="#3b1c0c"
                  strokeWidth={font / 9}
                  paintOrder="stroke"
                  style={{ fontFamily: "var(--font-sans)" }}
                >
                  {label(e.id)}
                </text>
              );
            })}
          {/* Brass hub with an endless knot */}
          <circle r="19" fill="url(#brass)" stroke="#6b4a14" strokeWidth="1" />
          <g transform="rotate(45)" fill="none" stroke="#6b4a14" strokeWidth="1.6" strokeLinejoin="round">
            <rect x="-9" y="-9" width="18" height="18" rx="1.5" />
            <path d="M-9 -3 H9 M-9 3 H9 M-3 -9 V9 M3 -9 V9" />
            <path d="M-9 -3 a3 3 0 0 1 0 6 M9 -3 a3 3 0 0 1 0 6 M-3 -9 a3 3 0 0 1 6 0 M-3 9 a3 3 0 0 0 6 0" />
          </g>
        </g>

        <circle r="101" fill="url(#sheen)" pointerEvents="none" />

        {/* Gold pointer */}
        <path d="M-7 -107 H7 V-99 L0 -82 L-7 -99 Z" fill="url(#brass)" stroke="#5a3a10" strokeWidth="0.8" />
      </svg>

      {/* Stand */}
      <div className="mx-auto -mt-[2%] h-[clamp(1.25rem,3vw,2.5rem)] w-[46%] rounded-t-lg bg-[linear-gradient(180deg,#6e3b1d,#3b1c0c)] shadow-lg" />
      <div className="mx-auto h-[clamp(0.75rem,1.6vw,1.25rem)] w-[62%] rounded-md bg-[linear-gradient(180deg,#5c2f17,#2b1308)] shadow-xl" />
    </div>
  );
}

/**
 * The live big-screen view: polls the server, and when the committee draws a
 * prize from their phone, spins the wheel to the winner and reveals them.
 */
export function LotteryScreen() {
  const [data, setData] = useState<State | null>(null);
  const [shown, setShown] = useState<number[]>([]); // places already revealed
  const [spinning, setSpinning] = useState<Draw | null>(null);
  const [wheel, setWheel] = useState<Entrant[]>([]);
  const [rotation, setRotation] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch("/api/lottery", { cache: "no-store" });
        if (alive && r.ok) setData(await r.json());
      } catch {
        /* keep the last state; try again next tick */
      }
    };
    load();
    const t = setInterval(load, 1500);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  useEffect(() => {
    if (!data) return;
    // Opening the page mid-event: show what was already drawn, no animation.
    if (first.current) {
      first.current = false;
      setShown(data.draws.map((d) => d.place));
      setWheel(data.entries.filter((e) => !data.draws.some((d) => d.id === e.id)));
      return;
    }
    if (spinning) return;
    const next = data.draws.find((d) => !shown.includes(d.place));
    if (!next) {
      // Before the first draw, show people joining live. After a draw, leave
      // the wheel exactly as it stopped, with the winner under the pointer.
      if (!data.draws.length) setWheel(data.entries);
      return;
    }
    // The wheel for this draw: everyone except earlier winners.
    const earlier = data.draws.filter((d) => shown.includes(d.place)).map((d) => d.id);
    const pool = data.entries.filter((e) => !earlier.includes(e.id));
    const i = Math.max(0, pool.findIndex((e) => e.id === next.id));
    const step = 360 / Math.max(pool.length, 1);
    const target = -((i + 0.2 + Math.random() * 0.6) * step);
    setWheel(pool);
    setSpinning(next);
    requestAnimationFrame(() =>
      setRotation((r) => r - (((r - target) % 360) + 360) % 360 + 360 * 8),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, spinning]);

  // When the wheel stops, reveal the winner.
  useEffect(() => {
    if (!spinning) return;
    const t = setTimeout(() => {
      setShown((s) => [...s, spinning.place]);
      setSpinning(null);
    }, SPIN_MS + 400);
    return () => clearTimeout(t);
  }, [spinning]);

  const revealed = (place: number) => data?.draws.find((d) => d.place === place && shown.includes(place));
  const justWon = spinning ? null : data?.draws.filter((d) => shown.includes(d.place)).at(-1);

  return (
    <main className="relative grid min-h-dvh gap-6 p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:p-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(248_196_87/0.18),transparent_60%)]" />

      <div className="relative mx-auto w-full max-w-[min(80vh,720px)]">
        <Wheel entrants={wheel} rotation={rotation} winner={justWon?.id} />
      </div>

      <div className="relative">
        <div className="flex items-center gap-4">
          <Seal size={72} className="h-16 w-16 rounded-full ring-2 ring-gold/70" />
          <p className="text-[1.125rem] text-gold">{lottery.occasion}</p>
        </div>
        <h1 className="mt-4 font-sans text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.95] font-black uppercase italic">{lottery.title}</h1>
        <p className="mt-3 text-[1.25rem] text-on-dark/80">
          {data ? `${data.entries.length} member${data.entries.length === 1 ? "" : "s"} in the draw` : "Connecting…"}
        </p>

        <div aria-live="polite" className="mt-8 min-h-28">
          {spinning ? (
            <p className="animate-pulse font-sans text-[clamp(2rem,4vw,3.25rem)] font-black uppercase italic text-gold">
              Drawing the {lottery.prizeName[spinning.place]}…
            </p>
          ) : justWon ? (
            <div>
              <p className="text-[1.25rem] font-semibold text-gold">{lottery.prizeName[justWon.place]} goes to</p>
              <p className="font-mono text-[clamp(3rem,7vw,6rem)] leading-none font-black">BANZ-{pad(justWon.id)}</p>
              <p className="mt-2 font-display text-[clamp(1.75rem,3vw,2.75rem)]">{justWon.first}</p>
            </div>
          ) : (
            <p className="text-[1.5rem] text-on-dark/80">Scan the QR code and enter your membership number to join the draw.</p>
          )}
        </div>

        <ol className="mt-8 grid gap-3">
          {[1, 2, 3].map((p) => {
            const w = revealed(p);
            return (
              <li key={p} className={`flex items-center gap-5 rounded-2xl px-5 py-4 ${p === 1 ? "bg-gold text-maroon-deep" : "bg-white/10 ring-1 ring-white/20"}`}>
                <span className="w-28 shrink-0 font-sans text-[1.25rem] font-black uppercase italic">{lottery.prizeName[p]}</span>
                {w ? (
                  <span className="text-[1.5rem]">
                    <strong className="font-mono">BANZ-{pad(w.id)}</strong> · {w.first}
                  </span>
                ) : (
                  <span className="text-[1.25rem] opacity-60">To be drawn</span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </main>
  );
}
