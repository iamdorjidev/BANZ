import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { lotteryState, nextPlace } from "@/lib/lottery";
import { memberNumber } from "@/lib/members";
import { lottery } from "@/content/lottery";
import { clearLottery } from "../actions";
import { DrawButton } from "@/components/DrawButton";

export const metadata = { title: "Lucky draw" };

export default async function AdminLottery() {
  await requireAdmin();
  const { connected, entries, draws } = await lotteryState();
  const place = nextPlace(draws);
  const left = entries.filter((e) => !draws.some((d) => d.id === e.id)).length;

  return (
    <div className="mx-auto max-w-xl">
      <p className="kicker">{lottery.occasion}</p>
      <h1 className="font-display text-[2.5rem] leading-none text-heading">{lottery.title}</h1>

      {!connected && <p className="mt-6 rounded-2xl bg-sand p-5 font-semibold text-heading">The database is not connected.</p>}

      <div className="mt-8 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-sand p-5">
          <p className="kicker">Entered</p>
          <p className="font-display text-[3rem] leading-none text-heading tabular-nums">{entries.length}</p>
        </div>
        <div className="rounded-2xl bg-sand p-5">
          <p className="kicker">Still in the draw</p>
          <p className="font-display text-[3rem] leading-none text-heading tabular-nums">{left}</p>
        </div>
      </div>

      <div className="mt-8">
        {place ? (
          <DrawButton label={`Draw ${lottery.prizeName[place]}`} disabled={!left} />
        ) : (
          <p className="rounded-3xl bg-gold p-6 text-center font-sans text-[1.5rem] font-black uppercase italic text-maroon-deep">All prizes drawn</p>
        )}
        <p className="mt-2 text-center text-ink-soft">
          Open <Link href="/draw" className="prose-link">/draw</Link> on the laptop or TV first. Entries close when the first prize is drawn.
        </p>
      </div>

      <ol className="mt-10 space-y-2">
        {[1, 2, 3].map((p) => {
          const w = draws.find((d) => d.place === p);
          return (
            <li key={p} className="flex justify-between rounded-xl border border-line px-4 py-3">
              <span className="font-semibold">{lottery.prizeName[p]}</span>
              <span>{w ? `${memberNumber(w.id)} · ${w.first}` : "—"}</span>
            </li>
          );
        })}
      </ol>

      <details className="mt-10 rounded-2xl border border-line p-5">
        <summary className="cursor-pointer font-semibold text-heading">Everyone entered ({entries.length})</summary>
        <ul className="mt-4 columns-2 text-[0.9375rem]">
          {entries.map((e) => (
            <li key={e.id}>
              {memberNumber(e.id)} · {e.first}
            </li>
          ))}
        </ul>
      </details>

      <form action={clearLottery} className="mt-10 rounded-2xl bg-sand p-5">
        <p className="font-semibold text-heading">Start again</p>
        <p className="mt-1 text-[0.9375rem] text-ink-soft">Deletes all entries and results (use after a practice run). Type RESET to confirm.</p>
        <div className="mt-3 flex gap-2">
          <input name="confirm" placeholder="RESET" autoComplete="off" className="w-32 rounded-full border border-ink-soft bg-cream px-4 py-2" />
          <button className="rounded-full border-[1.5px] border-maroon px-5 font-semibold text-heading hover:bg-maroon hover:text-on-dark">Reset</button>
        </div>
      </form>
    </div>
  );
}
