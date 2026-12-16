"use client";

import { useEffect, useRef, useState } from "react";
import { lottery } from "@/content/lottery";
import { Seal } from "./Mark";

type Entrant = { id: number; first: string };
type Draw = { place: number; id: number; first: string; drawnAt: string };
type State = { connected: boolean; entries: Entrant[]; draws: Draw[] };

const SPIN_MS = 9000;
const COLORS = ["#6a1f27", "#ef9d4b", "#45121a", "#f8c457"];
const pad = (n: number) => String(n).padStart(4, "0");

/** Point on the wheel, angle in degrees clockwise from the top. */
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.sin(a) * r).toFixed(3)} ${(-Math.cos(a) * r).toFixed(3)}`;
};

function Wheel({ entrants, rotation }: { entrants: Entrant[]; rotation: number }) {
  const n = entrants.length;
  const step = 360 / Math.max(n, 1);
  const font = Math.max(3, Math.min(9, 220 / Math.max(n, 1)));
  return (
    <div className="relative aspect-square w-full">
      {/* Pointer */}
      <div className="absolute top-[-2%] left-1/2 z-10 h-0 w-0 -translate-x-1/2 border-x-[18px] border-t-[34px] border-x-transparent border-t-gold drop-shadow-lg" />
      <svg
        viewBox="-102 -102 204 204"
        className="h-full w-full drop-shadow-2xl"
        style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${SPIN_MS}ms cubic-bezier(0.1, 0.75, 0.08, 1)` }}
      >
        <circle r="101" fill="#f8c457" />
        {n === 0 && <circle r="98" fill="#45121a" />}
        {n === 1 && <circle r="98" fill={COLORS[0]} />}
        {n > 1 &&
          entrants.map((e, i) => (
            <path
              key={e.id}
              d={`M0 0 L${at(i * step, 98)} A98 98 0 ${step > 180 ? 1 : 0} 1 ${at((i + 1) * step, 98)} Z`}
              fill={COLORS[i % (n % 4 === 1 ? 3 : 4)]}
              stroke="#fbf4e8"
              strokeWidth={n > 80 ? 0.2 : 0.5}
            />
          ))}
        {n <= 150 &&
          entrants.map((e, i) => (
            <text
              key={e.id}
              transform={`rotate(${(i + 0.5) * step}) translate(0 -60) rotate(-90)`}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={font}
              fontWeight={800}
              fill={i % 4 === 1 || i % 4 === 3 ? "#45121a" : "#fbf4e8"}
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {pad(e.id)}
            </text>
          ))}
        <circle r="14" fill="#fbf4e8" stroke="#f8c457" strokeWidth="3" />
      </svg>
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
      setWheel(data.entries.filter((e) => !data.draws.some((d) => d.id === e.id)));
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
        <Wheel entrants={wheel} rotation={rotation} />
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
