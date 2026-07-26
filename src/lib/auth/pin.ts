import bcrypt from "bcryptjs";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = [1, 5, 15, 60, 180] as const;

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash);
}

export function nextLockUntil(failedAttempts: number): Date | null {
  if (failedAttempts < MAX_ATTEMPTS) return null;
  const index = Math.min(failedAttempts - MAX_ATTEMPTS, LOCK_MINUTES.length - 1);
  const minutes = LOCK_MINUTES[index] ?? 180;
  return new Date(Date.now() + minutes * 60_000);
}

export function isLocked(lockedUntil: string | null): boolean {
  if (!lockedUntil) return false;
  return new Date(lockedUntil).getTime() > Date.now();
}

export { MAX_ATTEMPTS };
