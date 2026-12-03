/**
 * Server-side session authentication (HMAC-signed cookie, scrypt password hashes).
 * Swap this module for Firebase Auth in production without touching route logic.
 */
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb, newId } from "./db";
import type { AdminUser, Role, SessionUser } from "./types";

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

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

export function createSessionToken(user: SessionUser): string {
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, name: user.name, email: user.email, role: user.role, exp: Date.now() + SESSION_TTL_SECONDS * 1000 }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function parseSessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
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

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return parseSessionToken(store.get(SESSION_COOKIE)?.value);
}

export function authenticate(email: string, password: string): SessionUser | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM admins WHERE email = ? AND is_active = 1").get(email.trim().toLowerCase()) as unknown as AdminUser | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) return null;
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

export function hasRole(user: SessionUser | null, roles: Role[]): boolean {
  return !!user && roles.includes(user.role);
}

/**
 * The portal uses a single console password (no email/username). Configure it
 * with ZISTEA_ADMIN_PASSWORD on the API; "technavira" is the default.
 */
export function verifyPortalPassword(candidate: string): boolean {
  const configured = process.env.ZISTEA_ADMIN_PASSWORD;
  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error("ZISTEA_ADMIN_PASSWORD must be configured in production.");
  }
  const expected = crypto
    .createHash("sha256")
    .update(configured ?? "technavira")
    .digest();
  const supplied = crypto.createHash("sha256").update(candidate).digest();
  return crypto.timingSafeEqual(expected, supplied);
}

export function logActivity(action: string, entity: string, actor: SessionUser | string, entityId?: string, details?: unknown): void {
  const db = getDb();
  const actorName = typeof actor === "string" ? actor : actor.name;
  const actorRole = typeof actor === "string" ? null : actor.role;
  db.prepare(
    "INSERT INTO activity_logs (id,actor,actor_role,action,entity,entity_id,details,created_at) VALUES (?,?,?,?,?,?,?,?)",
  ).run(
    newId("log_"), actorName, actorRole, action, entity, entityId ?? null,
    details === undefined ? null : JSON.stringify(details), new Date().toISOString(),
  );
}
