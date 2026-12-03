import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { runSchedulerTick } from "@/lib/reservation-service";
import { dispatchScheduledNotifications } from "@/lib/whatsapp";

/** Call from Vercel Cron / system cron every minute to drive time-based jobs. */
export async function GET(request: Request) {
  const expected = process.env.ZISTEA_CRON_SECRET;
  if (!expected) {
    if (process.env.NODE_ENV === "production") {
      return fail("Cron secret is not configured.", 503);
    }
  } else {
    const authHeader = request.headers.get("authorization") ?? "";
    const expectedHeader = `Bearer ${expected}`;
    const a = Buffer.from(authHeader);
    const b = Buffer.from(expectedHeader);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return fail("Unauthorized", 401);
    }
  }
  const jobs = runSchedulerTick();
  const notifications = await dispatchScheduledNotifications();
  return ok({ ...jobs, notifications });
}
