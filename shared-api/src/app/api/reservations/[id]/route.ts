import { z } from "zod";
import { fail, ok, requireRole } from "@/lib/api";
import {
  addInternalNote,
  cancelReservation,
  extendReservation,
  getReservation,
  updateReservationStatus,
} from "@/lib/reservation-service";
import type { ReservationStatus } from "@/lib/types";
import { logActivity } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

const statusSchema = z.object({
  action: z.literal("status"),
  status: z.enum([
    "pending_payment", "confirmed", "arrived", "occupied", "completed", "cancelled", "no_show",
  ]),
});
const extendSchema = z.object({ action: z.literal("extend"), extraMinutes: z.coerce.number().int() });
const noteSchema = z.object({ action: z.literal("note"), note: z.string().min(1).max(500) });
const cancelSchema = z.object({ action: z.literal("cancel"), reason: z.string().max(200).optional() });

export async function PATCH(request: Request, context: Ctx) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  const { id } = await context.params;
  try {
    const raw = await request.json() as { action?: string };
    if (raw.action === "status") {
      const input = statusSchema.parse(raw);
      // Cancellation via status also needs refund handling.
      if (input.status === "cancelled") {
        return ok(cancelReservation(id, guard.user, "Cancelled by staff"));
      }
      return ok(updateReservationStatus(id, input.status as ReservationStatus, guard.user));
    }
    if (raw.action === "extend") {
      const input = extendSchema.parse(raw);
      return ok(extendReservation(id, input.extraMinutes, guard.user));
    }
    if (raw.action === "note") {
      const input = noteSchema.parse(raw);
      addInternalNote(id, input.note, guard.user);
      return ok({ updated: true });
    }
    if (raw.action === "cancel") {
      const input = cancelSchema.parse(raw);
      return ok(cancelReservation(id, guard.user, input.reason ?? "Cancelled by staff"));
    }
    return fail("Unknown action.");
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Update failed.", 400);
  }
}

export async function GET(_request: Request, context: Ctx) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  const { id } = await context.params;
  const reservation = getReservation(id);
  if (!reservation) return fail("Reservation not found.", 404);
  logActivity("reservation.viewed", "reservations", guard.user, id);
  return ok(reservation);
}

