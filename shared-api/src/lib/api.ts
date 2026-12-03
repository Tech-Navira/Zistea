import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { currentUser, hasRole } from "./auth";
import type { Role, SessionUser } from "./types";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export async function parseJson<T>(request: Request, schema: { parse: (v: unknown) => T }): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new Error("Invalid JSON body.");
  }
  try {
    return schema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error(error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; "));
    }
    throw error;
  }
}

export async function requireRole(roles: Role[]): Promise<{ user: SessionUser } | { response: NextResponse }> {
  const user = await currentUser();
  if (!user || !hasRole(user, roles)) {
    return { response: fail("Authentication required.", 401) };
  }
  return { user };
}
