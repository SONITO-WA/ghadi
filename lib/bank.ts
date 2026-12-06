/**
 * Coordonnées bancaires de GhaDi affichées aux clients pour les virements.
 * À renseigner dans .env.local (jamais dans le code) : GHADI_BANK_NAME, GHADI_ACCOUNT_NAME, GHADI_RIB.
 */
export function bankDetails() {
  const rib = process.env.GHADI_RIB?.trim();
  return {
    configured: Boolean(rib),
    bank: process.env.GHADI_BANK_NAME?.trim() || "—",
    holder: process.env.GHADI_ACCOUNT_NAME?.trim() || "GhaDi",
    rib: rib || "RIB à configurer (GHADI_RIB dans .env.local)",
  };
}

/** Moyens de virement acceptés : tous aboutissent à un virement vers le RIB de GhaDi. */
export const TRANSFER_CHANNELS = ["BANK_TRANSFER", "MOBILE_BANKING", "MOBILE_MONEY", "CASH_AGENCY"] as const;
export type TransferChannel = (typeof TRANSFER_CHANNELS)[number];
