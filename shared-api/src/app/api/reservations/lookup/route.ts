import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { lookupBooking, runSchedulerTick } from "@/lib/reservation-service";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({ reference: z.string().min(5), mobile: z.string().min(10) });

export async function POST(request: Request) {
  try {
    const rate = checkRateLimit(request, "reservations:lookup", 15, 60_000);
    if (rate.limited) {
      return fail(`Too many lookup attempts. Try again in ${rate.retryAfterSeconds}s.`, 429);
    }
    const { reference, mobile } = await parseJson(request, schema);
    runSchedulerTick();
    const booking = lookupBooking(reference, mobile);
    if (!booking) return fail("No booking found for that Booking ID and mobile number.", 404);
    return ok(booking);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Lookup failed.");
  }
}
