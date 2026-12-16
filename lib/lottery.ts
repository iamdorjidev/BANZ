import "server-only";
import { db as membersDb } from "./members";
import { lottery } from "@/content/lottery";
import type { D1Database } from "./env";

// Created on first use, like the members table. One line per statement (D1).
const TABLES = [
  "CREATE TABLE IF NOT EXISTS lottery_entries (member_id INTEGER PRIMARY KEY, entered_at TEXT NOT NULL DEFAULT (datetime('now')))",
  "CREATE TABLE IF NOT EXISTS lottery_draws (place INTEGER PRIMARY KEY, member_id INTEGER NOT NULL UNIQUE, drawn_at TEXT NOT NULL DEFAULT (datetime('now')))",
];

const ready = new WeakSet<D1Database>();
async function db(): Promise<D1Database | null> {
  const d = await membersDb();
  if (d && !ready.has(d)) {
    for (const sql of TABLES) await d.prepare(sql).run();
    // Test entries (for practice runs) have a name here instead of a member record.
    await d.prepare("ALTER TABLE lottery_entries ADD COLUMN test_name TEXT").run().catch(() => {});
    ready.add(d);
  }
  return d;
}

/** Accepts "BANZ-0042", "banz 42", "0042" or "42". */
export function parseMemberNo(input: string): number | null {
  const m = /^\s*(?:banz)?[\s-]*0*(\d{1,6})\s*$/i.exec(input);
  const n = m ? Number(m[1]) : NaN;
  return Number.isInteger(n) && n > 0 ? n : null;
}

type Row = { member_id: number; first_name: string | null; name: string | null; test_name?: string | null };
const firstName = (r: Row) => r.test_name || r.first_name || (r.name ?? "").split(" ")[0];

export type Entrant = { id: number; first: string };
export type Draw = { place: number; id: number; first: string; drawnAt: string };
export type LotteryState = { connected: boolean; entries: Entrant[]; draws: Draw[] };

export type EnterResult =
  | { status: "entered" | "already"; id: number; first: string }
  | { status: "invalid" | "not-member" | "closed" | "unavailable" };

export async function enterLottery(input: string): Promise<EnterResult> {
  const id = parseMemberNo(input);
  if (!id) return { status: "invalid" };
  const d = await db();
  if (!d) return { status: "unavailable" };
  const member = await d.prepare("SELECT id AS member_id, first_name, name FROM members WHERE id = ?").bind(id).first<Row>();
  if (!member) return { status: "not-member" };
  const drawn = await d.prepare("SELECT count(*) AS n FROM lottery_draws").first<{ n: number }>();
  if (Number(drawn?.n ?? 0) > 0) return { status: "closed" };
  const res = await d.prepare("INSERT OR IGNORE INTO lottery_entries (member_id) VALUES (?)").bind(id).run();
  return { status: res.meta.changes ? "entered" : "already", id, first: firstName(member) };
}

export async function lotteryState(): Promise<LotteryState> {
  const d = await db();
  if (!d) return { connected: false, entries: [], draws: [] };
  const entries = (
    await d
      .prepare("SELECT e.member_id, e.test_name, m.first_name, m.name FROM lottery_entries e LEFT JOIN members m ON m.id = e.member_id WHERE m.id IS NOT NULL OR e.test_name IS NOT NULL ORDER BY e.entered_at, e.member_id")
      .all<Row>()
  ).results.map((r) => ({ id: r.member_id, first: firstName(r) }));
  const draws = (
    await d
      .prepare("SELECT d.place, d.member_id, d.drawn_at, e.test_name, m.first_name, m.name FROM lottery_draws d LEFT JOIN lottery_entries e ON e.member_id = d.member_id LEFT JOIN members m ON m.id = d.member_id ORDER BY d.drawn_at, d.place DESC")
      .all<Row & { place: number; drawn_at: string }>()
  ).results.map((r) => ({ place: r.place, id: r.member_id, first: firstName(r), drawnAt: r.drawn_at }));
  return { connected: true, entries, draws };
}

/** The next place to draw (3, then 2, then 1), or null when all are drawn. */
export const nextPlace = (draws: Draw[]) => lottery.places.find((p) => !draws.some((x) => x.place === p)) ?? null;

export type DrawResult = { status: "drawn"; draw: Draw } | { status: "done" | "empty" | "unavailable" };

export async function drawNext(): Promise<DrawResult> {
  const d = await db();
  if (!d) return { status: "unavailable" };
  const { entries, draws } = await lotteryState();
  const place = nextPlace(draws);
  if (!place) return { status: "done" };
  // Nobody can win twice.
  const pool = entries.filter((e) => !draws.some((x) => x.id === e.id));
  if (!pool.length) return { status: "empty" };
  const r = new Uint32Array(1);
  crypto.getRandomValues(r);
  const winner = pool[r[0] % pool.length];
  // `place` is the primary key, so a double-tap cannot draw the same prize twice.
  const res = await d.prepare("INSERT OR IGNORE INTO lottery_draws (place, member_id) VALUES (?, ?)").bind(place, winner.id).run();
  if (!res.meta.changes) return drawNext();
  const saved = (await lotteryState()).draws.find((x) => x.place === place)!;
  return { status: "drawn", draw: saved };
}

/** Clears entries and results (for a practice run, or the next event). */
export async function resetLottery() {
  const d = await db();
  if (!d) return;
  await d.prepare("DELETE FROM lottery_draws").run();
  await d.prepare("DELETE FROM lottery_entries").run();
}

/* ---- Practice runs ---- */

const TEST_FROM = 90001; // far above real member numbers
const TEST_NAMES = ["Pema", "Karma", "Sonam", "Tashi", "Dorji", "Tshering", "Dechen", "Kinley", "Ugyen", "Jigme", "Namgay", "Choki", "Yeshey", "Wangmo", "Phuntsho", "Sangay", "Lhamo", "Tandin", "Rinzin", "Chimi", "Nima", "Dawa", "Passang", "Kezang", "Thinley", "Deki", "Norbu", "Zangmo", "Leki", "Gyeltshen"];

/** Adds pretend entrants (BANZ-90001 and up, marked "(test)") so the wheel can be tried. */
export async function addTestEntries(count = 82) {
  const d = await db();
  if (!d) return 0;
  let added = 0;
  for (let i = 0; i < count; i++) {
    const id = TEST_FROM + i;
    const res = await d
      .prepare("INSERT OR IGNORE INTO lottery_entries (member_id, test_name) VALUES (?, ?)")
      .bind(id, `${TEST_NAMES[i % TEST_NAMES.length]} (test)`)
      .run();
    added += res.meta.changes ? 1 : 0;
  }
  return added;
}

/** Removes every test entrant, and any prize a test entrant won. Real entries are kept. */
export async function removeTestEntries() {
  const d = await db();
  if (!d) return;
  await d.prepare("DELETE FROM lottery_draws WHERE member_id IN (SELECT member_id FROM lottery_entries WHERE test_name IS NOT NULL)").run();
  await d.prepare("DELETE FROM lottery_entries WHERE test_name IS NOT NULL").run();
}

export async function countTestEntries() {
  const d = await db();
  if (!d) return 0;
  return Number((await d.prepare("SELECT count(*) AS n FROM lottery_entries WHERE test_name IS NOT NULL").first<{ n: number }>())?.n ?? 0);
}
