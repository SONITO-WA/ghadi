/** Erreur métier : `code` est traduit dans l'interface (dictionnaires FR/AR → errors). */
export type ErrorCode =
  | "EMAIL_TAKEN"
  | "INVALID_CREDENTIALS"
  | "ACCOUNT_SUSPENDED"
  | "WEAK_PASSWORD"
  | "INVALID_INPUT"
  | "INVALID_OTP"
  | "INVALID_TOKEN"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "NO_SUBSCRIPTION"
  | "PLAN_LIMIT"
  | "CARRIER_NOT_VERIFIED"
  | "SAME_CITY"
  | "BAD_DATES"
  | "TRIP_UNAVAILABLE"
  | "CAPACITY_EXCEEDED"
  | "TYPE_NOT_ACCEPTED"
  | "INSUFFICIENT_FUNDS"
  | "PREPAID_BALANCE_LOW"
  | "INVALID_STATE"
  | "AWAITING_PAYMENT"
  | "INVALID_CODE"
  | "CODE_LOCKED"
  | "CANNOT_CANCEL"
  | "NOT_DELIVERED"
  | "ALREADY_RATED"
  | "MIN_WITHDRAWAL"
  | "TRIP_HAS_BOOKINGS"
  | "INVALID_RIB";

export class AppError extends Error {
  constructor(public code: ErrorCode, message?: string) {
    super(message ?? code);
    this.name = "AppError";
  }
}

export const isAppError = (e: unknown): e is AppError => e instanceof AppError;
