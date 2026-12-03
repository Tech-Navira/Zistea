import { z } from "zod";
import { fail, ok, parseJson, requireRole } from "@/lib/api";
import { getDb, getSettings, saveSettings } from "@/lib/db";
import {
  createReservation,
  getDashboardStats,
  listNotifications,
  listReservations,
  runSchedulerTick,
  scheduleManualReminder,
} from "@/lib/reservation-service";
import { logActivity } from "@/lib/auth";
import { businessDate } from "@/lib/time";
import type { Settings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  const view = new URL(request.url).searchParams.get("view") ?? "stats";
  runSchedulerTick();
  const db = getDb();

  switch (view) {
    case "stats":
      return ok(getDashboardStats());
    case "reservations":
      return ok(listReservations({ limit: 500 }));
    case "tables":
      return ok(db.prepare("SELECT * FROM tables ORDER BY sort_order").all());
    case "customers":
      return ok(db.prepare("SELECT * FROM customers ORDER BY created_at DESC LIMIT 300").all());
    case "notifications":
      return ok(listNotifications());
    case "logs":
      if (guard.user.role === "staff") return fail("Not permitted.", 403);
      return ok(db.prepare("SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 300").all());
    case "settings":
      if (guard.user.role !== "owner") return fail("Only the owner can view settings.", 403);
      return ok(getSettings(db));
    case "summary": {
      const today = businessDate();
      const byStatus = db.prepare("SELECT status, COUNT(*) n FROM reservations WHERE date = ? GROUP BY status").all(today);
      const byHour = db.prepare("SELECT arrival_time, COUNT(*) n FROM reservations WHERE date = ? GROUP BY arrival_time ORDER BY arrival_time").all(today);
      const revenueByDay = db.prepare(
        "SELECT substr(created_at,1,10) day, SUM(amount) total FROM payments WHERE status='verified' GROUP BY day ORDER BY day DESC LIMIT 7",
      ).all();
      return ok({ byStatus, byHour, revenueByDay });
    }
    default:
      return fail("Unknown view.");
  }
}

const settingsPatchSchema = z.object({
  businessName: z.string().min(1).max(80),
  tagline: z.string().min(1).max(120),
  whatsapp: z.string().min(8).max(20),
  upiId: z.string().min(3).max(80),
  openingTime: z.string().regex(/^\d{2}:\d{2}$/),
  closingTime: z.string().regex(/^\d{2}:\d{2}$/),
  activeTables: z.coerce.number().int().min(1).max(50),
  advanceBookingDays: z.coerce.number().int().min(1).max(90),
  onlineCutoffMinutes: z.coerce.number().int().min(0).max(720),
  baseDuration: z.coerce.number().int().min(30).max(480),
  basePrice: z.coerce.number().nonnegative().max(100000),
  incrementMinutes: z.coerce.number().int().min(15).max(240),
  incrementPrice: z.coerce.number().nonnegative().max(100000),
  gracePeriodMinutes: z.coerce.number().int().min(0).max(120),
  reminderMinutesBeforeExit: z.coerce.number().int().min(0).max(120),
  cancellationRefundHours: z.coerce.number().int().min(0).max(168),
  currency: z.string().min(3).max(6),
  demoMode: z.boolean(),
}).partial().strict();

export async function PUT(request: Request) {
  const guard = await requireRole(["owner"]);
  if ("response" in guard) return guard.response;
  try {
    const patch = await parseJson(request, settingsPatchSchema) as Partial<Settings>;
    const updated = saveSettings(patch);
    logActivity("settings.updated", "settings", guard.user, undefined, patch);
    return ok(updated);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not save settings.");
  }
}

export async function POST(request: Request) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  try {
    const body = await parseJson(request, z.object({
      action: z.literal("instant_booking"),
      date: z.string(),
      arrivalTime: z.string(),
      durationMin: z.coerce.number().int(),
      tableId: z.string(),
      name: z.string().min(2),
      mobile: z.string().min(10),
      paymentMethod: z.enum(["upi", "cash", "card"]).optional(),
    }));
    const result = await createReservation({
      date: body.date,
      arrivalTime: body.arrivalTime,
      durationMin: body.durationMin,
      tableId: body.tableId,
      name: body.name,
      mobile: body.mobile,
      source: "staff",
      paymentMethod: body.paymentMethod ?? "cash",
    });
    return ok(result, 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Instant booking failed.");
  }
}
