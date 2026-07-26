import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE_NAME = "vita_household_pair";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

function getSecret() {
  const secret = process.env.PAIRING_COOKIE_SECRET;
  if (!secret) {
    throw new Error("PAIRING_COOKIE_SECRET is not set");
  }
  return new TextEncoder().encode(secret);
}

export async function createPairingToken(householdId: string): Promise<string> {
  return new SignJWT({ householdId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret());
}

export async function verifyPairingToken(
  token: string,
): Promise<{ householdId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const householdId = payload.householdId;
    if (typeof householdId !== "string") return null;
    return { householdId };
  } catch {
    return null;
  }
}

export async function setPairingCookie(householdId: string): Promise<void> {
  const token = await createPairingToken(householdId);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getPairedHouseholdId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const verified = await verifyPairingToken(token);
  return verified?.householdId ?? null;
}

export async function clearPairingCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export function generatePairingCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}
