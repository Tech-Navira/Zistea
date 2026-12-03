/**
 * Session verification for the admin portal.
 *
 * The shared API issues the signed `zistea_session` cookie after login. This
 * module lets the portal's server-side layouts re-verify that cookie locally
 * using the shared secret — no database access lives in this codebase.
 */
import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { Role, SessionUser } from "./types";

export const SESSION_COOKIE = "zistea_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

function secret(): string {
  const configured = process.env.ZISTEA_SESSION_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("ZISTEA_SESSION_SECRET must be configured in production.");
  }
  return "zistea-local-dev-secret-change-me";
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function parseSessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  if (
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Date.now()) return null;
    return { id: data.id, name: data.name, email: data.email, role: data.role as Role };
  } catch {
    return null;
  }
}

export async function currentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return parseSessionToken(store.get(SESSION_COOKIE)?.value);
}
