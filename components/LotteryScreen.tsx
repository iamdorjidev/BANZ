"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { lottery } from "@/content/lottery";
import { Seal } from "./Mark";
import { Celebration } from "./Celebration";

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


/* ---- Celebration sounds ---- */
let noiseBuf: AudioBuffer | null = null;
function noise(ctx: AudioContext) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  return src;
}

/** A filtered burst of noise: claps, pops, the crack of the blast. */
function burst(ctx: AudioContext, start: number, dur: number, vol: number, type: BiquadFilterType, freq: number, q = 1) {
  const src = noise(ctx);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(start, Math.random());
  src.stop(start + dur + 0.05);
}

/** Party-popper blast: a deep boom, a crack, and a few popper pops. */
function blast(ctx: AudioContext) {
  const t = ctx.currentTime + 0.02;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.7);
  g.gain.setValueAtTime(0.9, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 1);
  burst(ctx, t, 0.5, 0.7, "lowpass", 1800);
  [0.05, 0.18, 0.3, 1.4, 1.5].forEach((d) => burst(ctx, t + d, 0.09, 0.5, "highpass", 2500));
}

/** A crowd cheering: whoops, a roar, and applause. */
function cheer(ctx: AudioContext, seconds = 5) {
  const t = ctx.currentTime + 0.1;
  const end = t + seconds;
  // Roar of the crowd: band-limited noise that swells and fades.
  const roar = noise(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 900;
  bp.Q.value = 0.7;
  const rg = ctx.createGain();
  rg.gain.setValueAtTime(0.0001, t);
  rg.gain.exponentialRampToValueAtTime(0.35, t + 0.4);
  rg.gain.setValueAtTime(0.35, end - 1.5);
  rg.gain.exponentialRampToValueAtTime(0.0001, end);
  roar.connect(bp).connect(rg).connect(ctx.destination);
  roar.start(t);
  roar.stop(end + 0.1);
  // "Woo!" voices: rising vocal tones through a vowel-like filter.
  for (let i = 0; i < 14; i++) {
    const s = t + Math.random() * (seconds - 1.5);
    const base = 220 + Math.random() * 260;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(base, s);
    o.frequency.linearRampToValueAtTime(base * 1.9, s + 0.25);
    o.frequency.linearRampToValueAtTime(base * 1.5, s + 0.8);
    const vib = ctx.createOscillator();
    const vg = ctx.createGain();
    vib.frequency.value = 6;
    vg.gain.value = 12;
    vib.connect(vg).connect(o.frequency);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 900;
    f.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.06, s + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.9);
    o.connect(f).connect(g).connect(ctx.destination);
    o.start(s);
    vib.start(s);
    o.stop(s + 1);
    vib.stop(s + 1);
  }
  // Applause: hundreds of short claps.
  for (let i = 0; i < 380; i++) {
    const s = t + Math.random() * seconds;
    const fadeOut = Math.max(0.15, 1 - (s - t) / seconds);
    burst(ctx, s, 0.03, 0.12 * fadeOut, "bandpass", 1200 + Math.random() * 1600, 1.2);
  }
}

/** A crowd going "woooo!": many voices on an "oo" vowel, rising together and holding. */
function wooo(ctx: AudioContext, seconds = 3) {
  const t = ctx.currentTime + 0.15;
  for (let i = 0; i < 22; i++) {
    const s = t + Math.random() * 0.35;
    const base = 180 + Math.random() * 320;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(base * 0.8, s);
    o.frequency.linearRampToValueAtTime(base * 1.6, s + 0.45);
    o.frequency.linearRampToValueAtTime(base * 1.45, s + seconds);
    const vib = ctx.createOscillator();
    const vg = ctx.createGain();
    vib.frequency.value = 5 + Math.random() * 2;
    vg.gain.value = base * 0.03;
    vib.connect(vg).connect(o.frequency);
    // "oo" vowel: two formants, low and soft.
    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.value = 330;
    f1.Q.value = 4;
    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass";
    f2.frequency.value = 800;
    f2.Q.value = 5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.09, s + 0.3);
    g.gain.setValueAtTime(0.09, s + seconds - 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, s + seconds);
    o.connect(f1).connect(g);
    o.connect(f2).connect(g);
    g.connect(ctx.destination);
    o.start(s);
    vib.start(s);
    o.stop(s + seconds + 0.1);
    vib.stop(s + seconds + 0.1);
  }
}

/** Celebration when the winner is revealed. */
function fanfare(ctx: AudioContext) {
  const t = ctx.currentTime + 0.05;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(ctx, f, t + i * 0.12, 0.3, 0.13));
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => note(ctx, f, t + 0.55, 1.4, 0.09, "sawtooth"));
}
// Slice colours taken from the wheel design.
const COLORS = ["#6e1530", "#2f9488", "#f0b72f", "#f2683f", "#c8203a"];
const pad = (n: number) => String(n).padStart(4, "0");

// Where the slices sit inside the 1024px frame image (measured from the artwork).
const CX = 512;
const CY = 573;
const R_IN = 104;
const R_OUT = 332;

/** Point on the wheel, angle in degrees clockwise from the top. */
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
};

/**
 * The "Who is the lucky winner?" artwork as a fixed frame, with the slice area
 * cut out. It starts empty, and each member who enters adds a coloured slice
 * underneath; only the slices spin.
 */
function Wheel({ entrants, rotation, winner, spinRef }: { entrants: Entrant[]; rotation: number; winner?: number; spinRef?: Ref<SVGGElement> }) {
  const n = entrants.length;
  const step = 360 / Math.max(n, 1);
  const font = Math.max(9, Math.min(34, 1100 / Math.max(n, 1)));
  const slice = (i: number) =>
    `M${at(i * step, R_IN)} L${at(i * step, R_OUT)} A${R_OUT} ${R_OUT} 0 ${step > 180 ? 1 : 0} 1 ${at((i + 1) * step, R_OUT)} L${at((i + 1) * step, R_IN)} A${R_IN} ${R_IN} 0 ${step > 180 ? 1 : 0} 0 ${at(i * step, R_IN)} Z`;
  const color = (i: number) => COLORS[i === n - 1 && n % COLORS.length === 1 ? 2 : i % COLORS.length];
  return (
    <div className="relative aspect-square w-full">
      <svg viewBox="0 0 1024 1024" className="absolute inset-0 h-full w-full" aria-hidden>
        <g transform={`translate(${CX} ${CY})`}>
          <circle r={R_OUT} fill="#f8f2e6" />
          <g ref={spinRef} style={{ transform: `rotate(${rotation}deg)`, transformOrigin: "0px 0px", transition: `transform ${SPIN_MS}ms cubic-bezier(0.1, 0.75, 0.08, 1)` }}>
            {n === 1 && <circle r={R_OUT} fill={COLORS[0]} />}
            {n > 1 && entrants.map((e, i) => <path key={e.id} d={slice(i)} fill={color(i)} stroke="#f6dfa0" strokeWidth={n > 80 ? 1 : 3} />)}
            {n > 1 &&
              entrants.map((e, i) =>
                e.id === winner ? <path key="win" d={slice(i)} fill="#fff6d0" fillOpacity="0.35" stroke="#fff1b8" strokeWidth="8" className="animate-pulse" /> : null,
              )}
            {n > 0 &&
              n <= 180 &&
              entrants.map((e, i) => {
                const mid = (i + 0.5) * step;
                const left = mid > 180; // flip so labels are never upside down
                return (
                  <text
                    key={e.id}
                    transform={`rotate(${left ? mid + 90 : mid - 90})`}
                    x={left ? -(R_IN + R_OUT) / 2 : (R_IN + R_OUT) / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={font}
                    fontWeight={800}
                    fill="#fffaf0"
                    stroke="#3a0d18"
                    strokeWidth={font / 7}
                    paintOrder="stroke"
                    style={{ fontFamily: "var(--font-sans)" }}
                  >
                    BANZ-{pad(e.id)}
                  </text>
                );
              })}
          </g>
        </g>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/lottery-wheel-frame.png" alt="Who is the lucky winner? Spin to win." className="pointer-events-none absolute inset-0 h-full w-full select-none" />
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
  const [party, setParty] = useState<Draw | null>(null);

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

  // The winner stays on screen until closed (✕ or Esc), or until the next prize starts spinning.
  useEffect(() => {
    if (!party) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setParty(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [party]);
  useEffect(() => {
    if (spinning) setParty(null);
  }, [spinning]);

  // When the wheel stops, reveal the winner.
  useEffect(() => {
    if (!spinning) return;
    const t = setTimeout(() => {
      setShown((s) => [...s, spinning.place]);
      setParty(spinning);
      const ctx = audio.current;
      if (ctx && soundOn) {
        blast(ctx);
        fanfare(ctx);
        cheer(ctx);
        wooo(ctx);
      }
      setSpinning(null);
    }, SPIN_MS + 400);
    return () => clearTimeout(t);
  }, [spinning, soundOn]);

  const revealed = (place: number) => data?.draws.find((d) => d.place === place && shown.includes(place));
  const justWon = spinning ? null : data?.draws.filter((d) => shown.includes(d.place)).at(-1);

  return (
    <main className="relative grid min-h-dvh gap-6 bg-[#f8f2e6] p-6 text-ink lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:p-10">
      {party && <Celebration prize={lottery.prizeName[party.place]} number={`BANZ-${pad(party.id)}`} name={party.first} onClose={() => setParty(null)} />}
      {!soundOn && (
        <button
          onClick={enableSound}
          className="fixed top-4 right-4 z-20 rounded-full bg-gold px-5 py-3 font-semibold text-maroon-deep shadow-xl hover:bg-saffron"
        >
          🔊 Sound on
        </button>
      )}
      
      <div className="relative mx-auto w-full max-w-[min(94vh,860px)]">
        <Wheel entrants={wheel} rotation={rotation} winner={justWon?.id} spinRef={spinG} />
      </div>

      <div className="relative">
        <div className="flex items-center gap-4">
          <Seal size={72} className="h-16 w-16 rounded-full ring-2 ring-gold/70" />
          <p className="text-[1.125rem] font-semibold text-saffron-ink">{lottery.occasion}</p>
        </div>
        <h1 className="mt-4 font-sans text-[clamp(2.5rem,5vw,4.5rem)] leading-[0.95] font-black uppercase italic text-heading">{lottery.title}</h1>
        <p className="mt-3 text-[1.25rem] text-ink-soft">
          {data ? `${data.entries.length} member${data.entries.length === 1 ? "" : "s"} in the draw` : "Connecting…"}
        </p>

        <div aria-live="polite" className="mt-8 min-h-28">
          {spinning ? (
            <p className="animate-pulse font-sans text-[clamp(2rem,4vw,3.25rem)] font-black uppercase italic text-saffron-ink">
              Drawing the {lottery.prizeName[spinning.place]}…
            </p>
          ) : justWon ? (
            <div>
              <p className="text-[1.25rem] font-semibold text-saffron-ink">{lottery.prizeName[justWon.place]} goes to</p>
              <p className="font-mono text-[clamp(3rem,7vw,6rem)] leading-none font-black text-heading">BANZ-{pad(justWon.id)}</p>
              <p className="mt-2 font-display text-[clamp(1.75rem,3vw,2.75rem)]">{justWon.first}</p>
            </div>
          ) : (
            <p className="text-[1.5rem] text-ink-soft">Scan the QR code and enter your membership number to join the draw.</p>
          )}
        </div>

        <ol className="mt-8 grid gap-3">
          {[1, 2, 3].map((p) => {
            const w = revealed(p);
            return (
              <li key={p} className={`flex items-center gap-5 rounded-2xl px-5 py-4 ${p === 1 ? "bg-maroon text-on-dark" : "bg-white ring-1 ring-line"}`}>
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
