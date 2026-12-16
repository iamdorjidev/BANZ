"use client";

import Link from "next/link";
import { useActionState } from "react";
import { enter } from "@/app/[lang]/lottery/actions";

const pad = (n: number) => `BANZ-${String(n).padStart(4, "0")}`;

/** The QR-code form: type your member number, get confirmed in the draw. */
export function LotteryEntry() {
  const [state, action, pending] = useActionState(enter, {});
  const r = state.result;

  if (r && (r.status === "entered" || r.status === "already")) {
    return (
      <div role="status" className="text-center">
        <p className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold text-[2.5rem] text-maroon-deep">✓</p>
        <p className="mt-6 font-sans text-[2rem] leading-tight font-black uppercase italic text-heading">
          {r.status === "entered" ? "You're in the draw!" : "You're already in!"}
        </p>
        <p className="mt-3 text-[1.25rem]">
          Kuzuzangpo la {r.first} · <strong className="text-heading">{pad(r.id)}</strong>
        </p>
        <p className="mt-4 text-ink-soft">Watch the big screen — 3rd, 2nd and 1st prizes are drawn live. Good luck!</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <label htmlFor="member_no" className="block text-[1.125rem] font-semibold">
        Your membership number
      </label>
      <input
        id="member_no"
        name="member_no"
        required
        defaultValue={state.value ?? ""}
        key={state.value ?? ""}
        placeholder="e.g. BANZ-0042 or 42"
        autoComplete="off"
        autoCapitalize="characters"
        className="block w-full rounded-2xl border-2 border-ink-soft bg-cream px-5 py-4 text-center font-mono text-[1.5rem] tracking-wider focus:border-saffron"
      />

      <div role="alert" aria-live="polite">
        {r?.status === "invalid" && <p className="font-semibold text-heading">Please enter your number as shown in your welcome email, e.g. BANZ-0042.</p>}
        {r?.status === "closed" && <p className="font-semibold text-heading">Sorry — the draw has started, so entries are closed.</p>}
        {r?.status === "unavailable" && <p className="font-semibold text-heading">Something went wrong. Please try again in a moment.</p>}
        {r?.status === "not-member" && (
          <div className="rounded-2xl bg-sand p-5">
            <p className="font-semibold text-heading">We can't find that membership number. You need to be a registered member to enter.</p>
            <Link href="/membership#register" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-maroon px-6 font-semibold text-on-dark hover:bg-maroon-deep">
              Register now — it's free
            </Link>
            <p className="mt-3 text-[0.9375rem] text-ink-soft">You will get your number straight away. Then come back here to enter.</p>
          </div>
        )}
      </div>

      <button disabled={pending} className="inline-flex min-h-14 w-full items-center justify-center rounded-full bg-maroon px-6 text-[1.25rem] font-black uppercase italic text-on-dark shadow-lg hover:bg-maroon-deep disabled:opacity-60">
        {pending ? "Checking…" : "Enter the draw"}
      </button>
    </form>
  );
}
