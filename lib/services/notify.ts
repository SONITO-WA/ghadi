import { newId, nowIso, one, run, type DB } from "@/lib/db";

/**
 * Notifications (US #5) : notification in-app + e-mail dans l'outbox.
 * En production, un worker lit `outbox` et l'envoie via un fournisseur (SES, Brevo, SMS Maroc Telecom…).
 */
type Msg = { fr: [string, string]; ar: [string, string] };

const T = {
  bookingNew: { fr: ["Nouvelle demande", "{ref} · {kg} kg pour {route}."], ar: ["طلب جديد", "{ref} · {kg} كلغ لـ {route}."] },
  bookingAccepted: { fr: ["Demande acceptée", "{ref} : le transporteur a accepté ton colis."], ar: ["تم قبول الطلب", "{ref}: الناقل قبل طردك."] },
  bookingRefused: { fr: ["Demande refusée", "{ref} : le transporteur ne peut pas prendre ce colis. Tu as été remboursé si tu avais payé."], ar: ["تم رفض الطلب", "{ref}: الناقل لا يستطيع نقل هذا الطرد."] },
  bookingPicked: { fr: ["Colis pris en charge", "{ref} est entre les mains du transporteur."], ar: ["تم استلام الطرد", "{ref} عند الناقل الآن."] },
  bookingTransit: { fr: ["Colis en route", "{ref} roule vers {to}."], ar: ["الطرد في الطريق", "{ref} في الطريق إلى {to}."] },
  bookingDelivered: { fr: ["Colis livré", "{ref} a été remis au destinataire. Note ton transporteur."], ar: ["تم التسليم", "{ref} وصل إلى المستلم. قيّم الناقل."] },
  bookingCancelled: { fr: ["Réservation annulée", "{ref} a été annulée par le client."], ar: ["تم إلغاء الحجز", "{ref} ألغاه الزبون."] },
  payoutScheduled: { fr: ["Paiement en route", "{amount} pour {ref} vont être virés sur ton RIB."], ar: ["الدفع في الطريق", "{amount} مقابل {ref} ستُحوَّل إلى حسابك البنكي."] },
  payoutNoRib: { fr: ["Ajoute ton RIB", "{amount} pour {ref} sont dans ton portefeuille. Ajoute ton RIB dans ton profil pour être payé automatiquement."], ar: ["أضف RIB", "{amount} مقابل {ref} في محفظتك. أضف رقم حسابك في ملفك لتتوصل بالدفع تلقائيا."] },
  payout: { fr: ["Paiement reçu", "{amount} crédités sur ton portefeuille pour {ref}."], ar: ["توصلت بالدفع", "{amount} أضيفت إلى محفظتك مقابل {ref}."] },
  subscriptionActive: { fr: ["Abonnement actif", "Ton abonnement {plan} est actif jusqu'au {date}."], ar: ["الاشتراك مفعل", "اشتراك {plan} مفعل حتى {date}."] },
  accountVerified: { fr: ["Compte vérifié", "Tes documents sont validés. Tu peux publier tes trajets retour."], ar: ["تم التحقق من الحساب", "تم قبول وثائقك. يمكنك نشر رحلات العودة."] },
  accountRejected: { fr: ["Documents refusés", "Tes documents n'ont pas pu être validés. Renvoie une CIN lisible."], ar: ["تم رفض الوثائق", "أعد إرسال بطاقة تعريف واضحة."] },
  topupApproved: { fr: ["Recharge validée", "{amount} ajoutés à ton portefeuille ({ref})."], ar: ["تم قبول الشحن", "{amount} أضيفت إلى محفظتك ({ref})."] },
  topupRejected: { fr: ["Recharge refusée", "La recharge {ref} n'a pas été retrouvée sur nos relevés."], ar: ["تم رفض الشحن", "لم نجد الشحن {ref}."] },
  transferToCheck: { fr: ["Virement à vérifier", "Preuve reçue pour {ref} ({amount})."], ar: ["تحويل للتحقق", "توصلنا بإثبات {ref} ({amount})."] },
  transferApproved: { fr: ["Paiement confirmé", "Ton virement {ref} ({amount}) est validé."], ar: ["تم تأكيد الدفع", "تم قبول تحويلك {ref} ({amount})."] },
  transferRejected: { fr: ["Virement non retrouvé", "Le virement {ref} n'apparaît pas sur notre compte. Vérifie la référence et renvoie la preuve."], ar: ["لم نجد التحويل", "التحويل {ref} غير موجود في حسابنا. تحقق من المرجع وأعد إرسال الإثبات."] },
  withdrawalPaid: { fr: ["Virement envoyé", "Ton retrait de {amount} a été viré."], ar: ["تم التحويل", "تم تحويل {amount}."] },
  withdrawalRejected: { fr: ["Retrait refusé", "Ton retrait de {amount} a été recrédité sur ton portefeuille."], ar: ["تم رفض السحب", "أعيد {amount} إلى محفظتك."] },
} satisfies Record<string, Msg>;

export type NotifKey = keyof typeof T;

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export function notify(db: DB, userId: string, key: NotifKey, vars: Record<string, string | number>, link?: string) {
  const u = one<{ email: string; locale: string }>(db, "SELECT email, locale FROM users WHERE id = ?", userId);
  if (!u) return;
  const [title, body] = (u.locale === "ar" ? T[key].ar : T[key].fr).map((s) => fill(s, vars));
  const at = nowIso();
  const id = newId();
  run(db, "INSERT INTO notifications (id, user_id, title, body, link, read, created_at) VALUES (?,?,?,?,?,0,?)", id, userId, title, body, link ?? null, at);
  schedulePush(db, id, userId, { title, body, link, tag: key });
  run(db, "INSERT INTO outbox (user_id, channel, recipient, subject, body, created_at) VALUES (?,?,?,?,?,?)", userId, "EMAIL", u.email, `GhaDi — ${title}`, body, at);
}

/**
 * Push vers le téléphone/PC de l'utilisateur, après la fin de la transaction en cours :
 * si la transaction a été annulée, la notification n'existe plus et rien n'est envoyé.
 */
function schedulePush(db: DB, notificationId: string, userId: string, payload: { title: string; body: string; link?: string | null; tag?: string }) {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) return;
  setTimeout(() => {
    if (!one(db, "SELECT 1 FROM notifications WHERE id = ?", notificationId)) return;
    import("@/lib/push").then((m) => m.pushToUser(db, userId, payload)).catch((e) => console.error("[push]", e));
  }, 0);
}

export function sendSms(db: DB, userId: string | null, phone: string, body: string) {
  run(db, "INSERT INTO outbox (user_id, channel, recipient, subject, body, created_at) VALUES (?,?,?,?,?,?)", userId, "SMS", phone, null, body, nowIso());
  if (process.env.NODE_ENV !== "test") console.info(`[SMS → ${phone}] ${body}`);
}

export function sendEmail(db: DB, userId: string | null, email: string, subject: string, body: string) {
  run(db, "INSERT INTO outbox (user_id, channel, recipient, subject, body, created_at) VALUES (?,?,?,?,?,?)", userId, "EMAIL", email, subject, body, nowIso());
  if (process.env.NODE_ENV !== "test") console.info(`[E-mail → ${email}] ${subject}\n${body}`);
}
