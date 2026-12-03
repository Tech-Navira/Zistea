import { fail, ok } from "@/lib/api";
import { getSettings } from "@/lib/db";
import { buildUpiIntent } from "@/lib/upi";

/** Generates a UPI intent + QR for the exact amount, before a booking is created. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const amount = Number(params.get("amount"));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) return fail("Enter a valid amount.");
  const settings = getSettings();
  const intent = await buildUpiIntent({
    upiId: settings.upiId,
    merchant: settings.businessName,
    amount,
    note: "ZISTEA Table Reservation",
    bookingRef: (params.get("ref") ?? "PREVIEW").replace(/[^A-Za-z0-9]/g, ""),
  });
  return ok(intent);
}
