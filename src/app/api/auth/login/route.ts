import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { authenticate, setSessionCookie } from "@/lib/auth";
import { logActivity } from "@/lib/auth";

const schema = z.object({ email: z.string().min(3).max(120), password: z.string().min(4) });

export async function POST(request: Request) {
  try {
    const { email, password } = await parseJson(request, schema);
    const user = authenticate(email, password);
    if (!user) return fail("Invalid email or password.", 401);
    await setSessionCookie(user);
    logActivity("auth.login", "admins", user, user.id, { role: user.role });
    return ok(user);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Login failed.");
  }
}
