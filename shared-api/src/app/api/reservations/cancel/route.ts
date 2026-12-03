import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { cancelReservation, lookupBooking } from "@/lib/reservation-service";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({ reference: z.string().min(5), mobile: z.string().min(10) });

/** Customer-initiated cancellation, verified by Booking ID + mobile number. */
export async function POST(request: Request) {
  try {
    const rate = checkRateLimit(request, "reservations:cancel", 10, 60_000);
    if (rate.limited) {
      return fail(`Too many cancellation attempts. Try again in ${rate.retryAfterSeconds}s.`, 429);
    }
    const { reference, mobile } = await parseJson(request, schema);
    const booking = lookupBooking(reference, mobile);
    if (!booking) return fail("Booking not found.", 404);
    if (["cancelled", "no_show", "completed"].includes(booking.status)) return fail("This booking is already closed.");
    return ok(cancelReservation(booking.id, "Customer", "Cancelled by guest via My Booking"));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Cancellation failed.");
  }
}
