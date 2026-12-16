"use client";

import { useActionState } from "react";
import { drawPrize, type DrawState } from "@/app/admin/actions";

/** The committee's big button on the phone. */
export function DrawButton({ label, disabled }: { label: string; disabled?: boolean }) {
  const [state, action, pending] = useActionState<DrawState>(drawPrize, {});
  return (
    <form action={action}>
      <button
        disabled={pending || disabled}
        className="flex min-h-24 w-full items-center justify-center rounded-3xl bg-maroon px-6 font-sans text-[1.75rem] font-black uppercase italic text-on-dark shadow-xl hover:bg-maroon-deep disabled:opacity-40"
      >
        {pending ? "Drawing…" : label}
      </button>
      <div role="status" aria-live="polite" className="mt-4 min-h-8 text-center text-[1.125rem]">
        {state.message && (
          <p>
            <strong className="text-heading">{state.message}</strong>
            <br />
            <span className="text-ink-soft">The wheel is spinning on the big screen now.</span>
          </p>
        )}
        {state.error && <p className="font-semibold text-heading">{state.error}</p>}
      </div>
    </form>
  );
}
