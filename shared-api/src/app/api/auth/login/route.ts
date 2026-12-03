import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import {
  logActivity,
  setSessionCookie,
  verifyPortalPassword,
} from "@/lib/auth";
import {
  authGate,
  clientKey,
  clearFailures,
  MAX_FAILED_ATTEMPTS,
  recordFailure,
} from "@/lib/auth-attempts";
import { getDb, newId } from "@/lib/db";
import type { Role, SessionUser } from "@/lib/types";

const schema = z.object({
  password: z.string().min(1).max(200),
  portal: z.enum(["admin", "staff"]).default("admin"),
});

function identityFor(portal: "admin" | "staff"): SessionUser {
  const role: Role = portal === "staff" ? "staff" : "owner";
  const row = getDb()
    .prepare("SELECT id, name, email FROM admins WHERE role = ? AND is_active = 1 ORDER BY created_at LIMIT 1")
    .get(role) as { id: string; name: string; email: string } | undefined;
  return row
    ? { id: row.id, name: row.name, email: row.email, role }
    : {
        id: newId("adm_"),
        name: role === "staff" ? "ZISTEA Staff" : "ZISTEA Owner",
        email: role === "staff" ? "staff@zistea.local" : "owner@zistea.local",
        role,
      };
}

export async function POST(request: Request) {
  try {
    const { password, portal } = await parseJson(request, schema);
    const db = getDb();
    const key = clientKey(request);

    const gate = authGate(db, key);
    if (gate.locked) {
      return fail(`Too many incorrect attempts. Try again in ${gate.remainingSeconds} seconds.`, 429, {
        locked: true,
        lockedUntil: gate.lockedUntil,
        retryAfterSeconds: gate.remainingSeconds,
      });
    }

    if (!verifyPortalPassword(password)) {
      const failed = recordFailure(db, key);
      if (failed.locked) {
        return fail("Too many incorrect attempts. Try again in 1 minute.", 429, {
          locked: true,
          lockedUntil: failed.lockedUntil,
          retryAfterSeconds: failed.remainingSeconds,
        });
      }
      return fail("Incorrect password.", 401, {
        remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - failed.failures),
      });
    }

    clearFailures(db, key);
    const user = identityFor(portal);
    await setSessionCookie(user);
    logActivity("auth.login", "admins", user, user.id, { portal, method: "password" });
    return ok(user);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Login failed.");
  }
}
