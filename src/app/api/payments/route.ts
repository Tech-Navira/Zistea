import { z } from "zod";
import { fail, ok, parseJson, requireRole } from "@/lib/api";
import { getDb } from "@/lib/db";
import { recordStaffPayment, rejectPayment } from "@/lib/reservation-service";
import type { Payment } from "@/lib/types";

export async function GET() {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  const payments = getDb().prepare(
    `SELECT p.*, r.booking_ref, r.customer_name FROM payments p
     JOIN reservations r ON r.id = p.reservation_id ORDER BY p.created_at DESC LIMIT 300`,
  ).all() as unknown as Array<Payment & { booking_ref: string; customer_name: string }>;
  return ok(payments);
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("record"), reservationId: z.string(), amount: z.coerce.number().positive(), method: z.enum(["upi", "cash", "card"]) }),
  z.object({ action: z.literal("reject"), paymentId: z.string() }),
]);

export async function POST(request: Request) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  try {
    const input = await parseJson(request, actionSchema);
    if (input.action === "record") {
      return ok(recordStaffPayment(input.reservationId, input.amount, input.method, guard.user));
    }
    rejectPayment(input.paymentId, guard.user);
    return ok({ rejected: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Payment action failed.");
  }
}
