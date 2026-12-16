"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminConfigured, endAdminSession, passwordOk, requireAdmin, startAdminSession } from "@/lib/admin-auth";
import { getMember, memberNumber, membersWithoutEmail, removeMember, removeMessage, setIdVerified } from "@/lib/members";
import { sendWelcome } from "@/lib/welcome";
import { addTestEntries, drawNext, removeTestEntries, resetLottery } from "@/lib/lottery";
import { lottery } from "@/content/lottery";

export type LoginState = { error?: string; name?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (!adminConfigured()) return { name, error: "The admin password has not been set up yet (ADMIN_PASSWORD and SESSION_SECRET)." };
  if (!name) return { error: "Enter your name." };
  if (!passwordOk(String(form.get("password") ?? ""))) return { name, error: "That password is not right." };
  await startAdminSession(name);
  redirect("/admin");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}

export async function deleteMember(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (Number.isInteger(id) && id > 0) await removeMember(id);
  revalidatePath("/admin", "layout");
}

export type ResendState = { message?: string; error?: string };

/** Send (or re-send) the confirmation email to one member. */
export async function resendOne(_prev: ResendState, form: FormData): Promise<ResendState> {
  await requireAdmin();
  const m = await getMember(Number(form.get("id")));
  if (!m) return { error: "Member not found." };
  const out = await sendWelcome(m);
  revalidatePath("/admin", "layout");
  return out.result === "sent" ? { message: `Sent to ${m.email}.` } : { error: out.detail };
}

/** Send the confirmation to everyone who has not had one yet. */
export async function resendAll(): Promise<ResendState> {
  await requireAdmin();
  const pending = await membersWithoutEmail();
  let sent = 0;
  let firstError: string | undefined;
  for (const m of pending) {
    const out = await sendWelcome(m);
    if (out.result === "sent") sent++;
    else {
      firstError = out.detail;
      break; // the same problem would hit everyone — stop and report it
    }
  }
  revalidatePath("/admin", "layout");
  return firstError
    ? { error: `${sent} sent. Stopped because: ${firstError}` }
    : { message: pending.length ? `${sent} confirmation emails sent.` : "Everyone has already been emailed." };
}

export async function deleteMessage(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (Number.isInteger(id) && id > 0) await removeMessage(id);
  revalidatePath("/admin", "layout");
}

export async function toggleIdVerified(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (Number.isInteger(id) && id > 0) await setIdVerified(id, form.get("verified") === "1");
  revalidatePath("/admin", "layout");
}

export type DrawState = { message?: string; error?: string };

/** Draws the next prize (3rd, then 2nd, then 1st). The big screen picks it up and spins. */
export async function drawPrize(): Promise<DrawState> {
  await requireAdmin();
  const r = await drawNext();
  revalidatePath("/admin/lottery");
  if (r.status === "drawn") return { message: `${lottery.prizeName[r.draw.place]}: ${memberNumber(r.draw.id)} · ${r.draw.first}` };
  if (r.status === "done") return { error: "All three prizes have been drawn." };
  if (r.status === "empty") return { error: "Nobody left in the draw who hasn't already won." };
  return { error: "The database is not connected." };
}

export async function clearLottery(form: FormData) {
  await requireAdmin();
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "RESET") return;
  await resetLottery();
  revalidatePath("/admin/lottery");
}

export async function addLotteryTestData() {
  await requireAdmin();
  await addTestEntries(82);
  revalidatePath("/admin/lottery");
}

export async function removeLotteryTestData() {
  await requireAdmin();
  await removeTestEntries();
  revalidatePath("/admin/lottery");
}
