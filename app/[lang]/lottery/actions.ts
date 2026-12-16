"use server";

import { enterLottery, type EnterResult } from "@/lib/lottery";

export type EntryState = { result?: EnterResult; value?: string };

export async function enter(_prev: EntryState, data: FormData): Promise<EntryState> {
  const value = String(data.get("member_no") ?? "").slice(0, 20);
  return { result: await enterLottery(value), value };
}
