"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { lottery } from "@/content/lottery";
import { Seal } from "./Mark";

type Entrant = { id: number; first: string };
type Draw = { place: number; id: number; first: string; drawnAt: string };
type State = { connected: boolean; entries: Entrant[]; draws: Draw[] };

const SPIN_MS = 9000;

/* ---- Sound: generated in the browser, so there are no music files to load. ---- */
function note(ctx: AudioContext, freq: number, start: number, dur: number, vol = 0.12, type: OscillatorType = "triangle") {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}

/** The click of the pointer passing a peg. */
const tick = (ctx: AudioContext) => note(ctx, 2200, ctx.currentTime, 0.035, 0.07, "square");

/** A bright, quick pentatonic tune that plays while the wheel spins, slowing with it. */
function spinMusic(ctx: AudioContext, ms: number) {
  const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99]; // D major pentatonic
  const pattern = [0, 2, 4, 5, 4, 2, 3, 5, 7, 5, 4, 2, 1, 3, 4, 6];
  const t0 = ctx.currentTime + 0.05;
  const end = t0 + ms / 1000 - 0.6;
  let t = t0;
  let i = 0;
  while (t < end) {
    const progress = (t - t0) / (end - t0);
    note(ctx, scale[pattern[i % pattern.length]], t, 0.22, 0.09 * (1 - progress * 0.6));
    if (i % 4 === 0) note(ctx, scale[pattern[i % pattern.length]] / 2, t, 0.35, 0.07, "sine"); // bass
    t += 0.11 + progress * progress * 0.35; // slows down as the wheel does
    i++;
  }
}

/** Celebration when the winner is revealed. */
function fanfare(ctx: AudioContext) {
  const t = ctx.currentTime + 0.05;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(ctx, f, t + i * 0.12, 0.3, 0.13));
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => note(ctx, f, t + 0.55, 1.4, 0.09, "sawtooth"));
}
const COLORS = ["#6a1f27", "#ef9d4b", "#45121a", "#f8c457"];
const pad = (n: number) => String(n).padStart(4, "0");

/** Point on the wheel, angle in degrees clockwise from the top. */
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.sin(a) * r).toFixed(3)} ${(-Math.cos(a) * r).toFixed(3)}`;
};

function Wheel({ entrants, rotation, winner, spinRef }: { entrants: Entrant[]; rotation: number; winner?: number; spinRef?: Ref<SVGGElement> }) {
  const n = entrants.length;
  const step = 360 / Math.max(n, 1);
  const font = Math.max(3, Math.min(9, 220 / Math.max(n, 1)));
  const slice = (i: number) => `M0 0 L${at(i * step, 98)} A98 98 0 ${step > 180 ? 1 : 0} 1 ${at((i + 1) * step, 98)} Z`;
  return (
    <div className="relative aspect-square w-full">
      {/* Pointer */}
      <div className="absolute top-[-2%] left-1/2 z-10 h-0 w-0 -translate-x-1/2 border-x-[18px] border-t-[34px] border-x-transparent border-t-gold drop-shadow-lg" />
      <svg viewBox="-102 -102 204 204" className="h-full w-full drop-shadow-2xl">
        <g ref={spinRef} style={{ transform: `rotate(${rotation}deg)`, transformOrigin: "0px 0px", transition: `transform ${SPIN_MS}ms cubic-bezier(0.1, 0.75, 0.08, 1)` }}>
          <circle r="101" fill="#f8c457" />
          {n === 0 && <circle r="98" fill="#45121a" />}
          {n === 1 && <circle r="98" fill={COLORS[0]} />}
          {n > 1 &&
            entrants.map((e, i) => (
              <path key={e.id} d={slice(i)} fill={COLORS[i % (n % 4 === 1 ? 3 : 4)]} stroke="#fbf4e8" strokeWidth={n > 80 ? 0.2 : 0.5} />
            ))}
          {n > 1 &&
            entrants.map((e, i) =>
              e.id === winner ? (
                <path key="win" d={slice(i)} fill="#fff3c4" fillOpacity="0.3" stroke="#fff1b8" strokeWidth="2" className="animate-pulse" />
              ) : null,
            )}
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
        </g>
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
  const audio = useRef<AudioContext | null>(null);
  const spinG = useRef<SVGGElement>(null);
  const [soundOn, setSoundOn] = useState(false);

  const enableSound = async () => {
    audio.current ??= new AudioContext();
    await audio.current.resume();
    setSoundOn(true);
    tick(audio.current);
  };

  // Music, and a tick each time a slice passes the pointer.
  useEffect(() => {
    const ctx = audio.current;
    if (!spinning || !ctx || !soundOn) return;
    spinMusic(ctx, SPIN_MS);
    const step = 360 / Math.max(wheel.length, 1);
    let last = -1;
    let lastTick = 0;
    let raf = 0;
    const follow = (now: number) => {
      const g = spinG.current;
      if (g) {
        const m = new DOMMatrixReadOnly(getComputedStyle(g).transform);
        const deg = ((Math.atan2(m.b, m.a) * 180) / Math.PI + 360) % 360;
        const slice = Math.floor(deg / step);
        if (slice !== last && now - lastTick > 40) {
          if (last !== -1) tick(ctx);
          last = slice;
          lastTick = now;
        }
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    const stop = setTimeout(() => cancelAnimationFrame(raf), SPIN_MS);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(stop);
    };
  }, [spinning, soundOn, wheel.length]);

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
      if (audio.current && soundOn) fanfare(audio.current);
      setSpinning(null);
    }, SPIN_MS + 400);
    return () => clearTimeout(t);
  }, [spinning, soundOn]);

  const revealed = (place: number) => data?.draws.find((d) => d.place === place && shown.includes(place));
  const justWon = spinning ? null : data?.draws.filter((d) => shown.includes(d.place)).at(-1);

  return (
    <main className="relative grid min-h-dvh gap-6 p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:p-12">
      {!soundOn && (
        <button
          onClick={enableSound}
          className="fixed top-4 right-4 z-20 rounded-full bg-gold px-5 py-3 font-semibold text-maroon-deep shadow-xl hover:bg-saffron"
        >
          🔊 Sound on
        </button>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(248_196_87/0.18),transparent_60%)]" />

      <div className="relative mx-auto w-full max-w-[min(80vh,720px)]">
        <Wheel entrants={wheel} rotation={rotation} winner={justWon?.id} spinRef={spinG} />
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
