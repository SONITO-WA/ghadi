"use server";

import { revalidatePath } from "next/cache";
import { guard, str, type ActionState } from "@/lib/action";
import { getDb } from "@/lib/db/server";
import { requireUser } from "@/lib/session";
import { setCarrierVerification, setUserStatus } from "@/lib/services/admin";
import { approveTopUp, approveTransfer, rejectTopUp, rejectTransfer, settleWithdrawal } from "@/lib/services/wallet";

const ok = () => revalidatePath("/admin", "layout");

export async function userStatusAction(_: ActionState, f: FormData): Promise<ActionState> {
  const a = await requireUser("ADMIN");
  const r = await guard(() => setUserStatus(getDb(), a.id, str(f, "id"), str(f, "status") === "SUSPENDED" ? "SUSPENDED" : "ACTIVE"));
  ok();
  return r;
}

export async function verifyCarrierAction(_: ActionState, f: FormData): Promise<ActionState> {
  const a = await requireUser("ADMIN");
  const r = await guard(() => setCarrierVerification(getDb(), a.id, str(f, "id"), str(f, "v") === "VERIFIED" ? "VERIFIED" : "REJECTED"));
  ok();
  return r;
}

export async function topupDecisionAction(_: ActionState, f: FormData): Promise<ActionState> {
  await requireUser("ADMIN");
  const r = await guard(() => (str(f, "d") === "approve" ? approveTopUp(getDb(), str(f, "id")) : rejectTopUp(getDb(), str(f, "id"))));
  ok();
  return r;
}

export async function transferDecisionAction(_: ActionState, f: FormData): Promise<ActionState> {
  await requireUser("ADMIN");
  const r = await guard(() => (str(f, "d") === "approve" ? approveTransfer(getDb(), str(f, "id")) : rejectTransfer(getDb(), str(f, "id"))));
  ok();
  return r;
}

export async function withdrawalDecisionAction(_: ActionState, f: FormData): Promise<ActionState> {
  await requireUser("ADMIN");
  const r = await guard(() => settleWithdrawal(getDb(), str(f, "id"), str(f, "d") === "paid"));
  ok();
  return r;
}
