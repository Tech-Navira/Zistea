import { ok } from "@/lib/api";
import { runSchedulerTick } from "@/lib/reservation-service";
import { dispatchScheduledNotifications } from "@/lib/whatsapp";

/** Call from Vercel Cron / system cron every minute to drive time-based jobs. */
export async function GET(request: Request) {
  const expected = process.env.ZISTEA_CRON_SECRET;
  if (expected && request.headers.get("authorization") !== `Bearer ${expected}`) {
    return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), { status: 401 });
  }
  const jobs = runSchedulerTick();
  const notifications = await dispatchScheduledNotifications();
  return ok({ ...jobs, notifications });
}
