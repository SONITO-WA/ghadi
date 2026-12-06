import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";

export default async function SpaceHome() {
  const u = await requireUser("CLIENT", "CARRIER");
  redirect(u.role === "CARRIER" ? "/espace/demandes" : "/espace/envois");
}
