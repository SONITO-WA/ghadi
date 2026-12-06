"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db/server";
import { run } from "@/lib/db";
import { currentUser, endSession } from "@/lib/session";

export async function setLocale(locale: "fr" | "ar") {
  (await cookies()).set("lang", locale === "ar" ? "ar" : "fr", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const u = await currentUser();
  if (u) run(getDb(), "UPDATE users SET locale = ? WHERE id = ?", locale, u.id);
  revalidatePath("/", "layout");
}

export async function logout(form?: FormData) {
  await endSession();
  redirect(form?.get("switch") ? "/connexion" : "/");
}

export async function markNotificationsRead() {
  const u = await currentUser();
  if (!u) return;
  run(getDb(), "UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0", u.id);
  revalidatePath("/", "layout");
}
