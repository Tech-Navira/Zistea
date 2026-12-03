import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { createReservation, listReservations, runSchedulerTick } from "@/lib/reservation-service";
import { currentUser, hasRole, logActivity } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const createSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date."),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/, "Choose a valid time."),
  durationMin: z.coerce.number().int(),
  tableId: z.string().min(1),
  name: z.string().min(2).max(80),
  mobile: z.string().min(10).max(15),
  occasion: z.string().max(80).optional().nullable(),
  specialRequest: z.string().max(500).optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const user = await currentUser();
    const isStaff = hasRole(user, ["owner", "admin", "staff"]);
    if (!isStaff) {
      const rate = checkRateLimit(request, "reservations:create", 10, 60_000);
      if (rate.limited) {
        return fail(`Too many booking requests. Try again in ${rate.retryAfterSeconds}s.`, 429);
      }
    }
    const body = await parseJson(request, createSchema);
    const source = isStaff ? "staff" : "online";
    const result = await createReservation({ ...body, source });
    return ok(result, 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not create reservation.", 409);
  }
}

export async function GET() {
  const user = await currentUser();
  if (!hasRole(user, ["owner", "admin", "staff"])) return fail("Authentication required.", 401);
  runSchedulerTick();
  const reservations = listReservations({ limit: 500 });
  logActivity("reservations.viewed", "reservations", user!, undefined, { count: reservations.length });
  return ok(reservations);
}
