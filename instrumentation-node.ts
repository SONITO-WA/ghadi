import tls from "node:tls";

/**
 * Fait confiance aussi aux certificats racine du système d'exploitation : indispensable quand un antivirus
 * (Avast, Kaspersky…) ou un proxy d'entreprise inspecte le HTTPS. Sans cela, les appels sortants
 * (photos Unsplash, Google OAuth, Stripe, notifications push) échouent avec « unable to verify the first certificate ».
 */
const t = tls as unknown as { getCACertificates?: (k: string) => string[]; setDefaultCACertificates?: (c: string[]) => void };
try {
  if (t.getCACertificates && t.setDefaultCACertificates) {
    t.setDefaultCACertificates([...new Set([...t.getCACertificates("default"), ...t.getCACertificates("system")])]);
  }
} catch (e) {
  console.warn("[tls] certificats système non chargés :", e);
}
