import crypto from "node:crypto";

/**
 * Adaptateur CMI (Centre Monétique Interbancaire) — 3-D Secure, modèle "3D_PAY_HOSTING".
 * Activation : renseigner CMI_CLIENT_ID, CMI_STORE_KEY, CMI_GATEWAY_URL puis, dans lib/payments/index.ts,
 * rendre un formulaire auto-soumis vers `gatewayUrl` avec les champs retournés par `buildCmiForm`.
 * Le callback CMI (callbackUrl) doit vérifier le hash avec `verifyCmiHash` puis appeler completePayment().
 */
export const cmiEnabled = () => Boolean(process.env.CMI_CLIENT_ID && process.env.CMI_STORE_KEY);

export function buildCmiForm(p: { paymentId: string; amount: number; email: string; appUrl: string; lang: "fr" | "ar" }) {
  const fields: Record<string, string> = {
    clientid: process.env.CMI_CLIENT_ID ?? "",
    amount: (p.amount / 100).toFixed(2),
    currency: "504", // MAD
    oid: p.paymentId,
    okUrl: `${p.appUrl}/paiement/retour?p=${p.paymentId}`,
    failUrl: `${p.appUrl}/paiement/retour?p=${p.paymentId}&cancelled=1`,
    callbackUrl: `${p.appUrl}/api/payments/cmi`,
    trantype: "PreAuth",
    storetype: "3D_PAY_HOSTING",
    hashAlgorithm: "ver3",
    lang: p.lang,
    email: p.email,
    rnd: crypto.randomBytes(10).toString("hex"),
    encoding: "UTF-8",
  };
  fields.HASH = cmiHash(fields);
  return { gatewayUrl: process.env.CMI_GATEWAY_URL ?? "", fields };
}

/** Hash "ver3" : valeurs triées par clé (insensible à la casse), échappées, jointes par « | », + store key, SHA-512 base64. */
export function cmiHash(fields: Record<string, string>) {
  const keys = Object.keys(fields)
    .filter((k) => !["hash", "encoding"].includes(k.toLowerCase()))
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  const plain = keys.map((k) => fields[k].replace(/\\/g, "\\\\").replace(/\|/g, "\\|")).join("|") + "|" + (process.env.CMI_STORE_KEY ?? "");
  return crypto.createHash("sha512").update(plain).digest("base64");
}

export const verifyCmiHash = (fields: Record<string, string>) => cmiHash(fields) === fields.HASH;
