export const MAX_OTP_ATTEMPTS = 5;
const LOCK_WINDOW_MS = 10 * 60 * 1000;

const attemptMap = new Map<
  string,
  { failures: number; lockedUntil: number }
>();

export function resetOtpAttempts(mobile: string): void {
  attemptMap.delete(mobile);
}

export function isOtpLocked(mobile: string): boolean {
  const record = attemptMap.get(mobile);
  if (!record) return false;
  if (Date.now() > record.lockedUntil && record.lockedUntil > 0) {
    attemptMap.delete(mobile);
    return false;
  }
  return record.failures >= MAX_OTP_ATTEMPTS;
}

export function recordOtpFailure(mobile: string): number {
  const existing = attemptMap.get(mobile);
  const nextFailures = (existing?.failures ?? 0) + 1;
  attemptMap.set(mobile, {
    failures: nextFailures,
    lockedUntil: Date.now() + LOCK_WINDOW_MS,
  });
  return Math.max(0, MAX_OTP_ATTEMPTS - nextFailures);
}
