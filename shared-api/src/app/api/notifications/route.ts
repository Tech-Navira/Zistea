import { z } from "zod";
import { fail, ok, parseJson, requireRole } from "@/lib/api";
import { listNotifications, scheduleManualReminder } from "@/lib/reservation-service";

export async function GET() {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  return ok(listNotifications());
}

export async function POST(request: Request) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  try {
    const { reservationId } = await parseJson(request, z.object({ reservationId: z.string().min(1) }));
    scheduleManualReminder(reservationId, guard.user);
    return ok({ scheduled: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not schedule reminder.");
  }
}
