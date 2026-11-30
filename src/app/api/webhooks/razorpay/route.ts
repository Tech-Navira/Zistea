/**
 * Production payment webhook scaffold.
 *
 * This endpoint verifies the Razorpay HMAC SHA-256 signature before any payment
 * is marked successful. Configure RAZORPAY_WEBHOOK_SECRET and point the Razorpay
 * webhook at /api/webhooks/razorpay. In local demo mode the secret is absent and
 * the endpoint rejects all requests — demo payments are verified manually in
 * the admin dashboard, never by a client-side button.
 */
import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { verifyPayment } from "@/lib/reservation-service";
import { getDb } from "@/lib/db";
import type { Payment } from "@/lib/types";

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return fail("Webhook is not configured.", 503);

  const signature = request.headers.get("x-razorpay-signature");
  const body = await request.text();
  if (!signature) return fail("Missing signature.", 401);

  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return fail("Invalid signature.", 401);
  }

  let event: { event?: string; payload?: { payment?: { entity?: { id?: string; status?: string; order_id?: string } } } };
  try {
    event = JSON.parse(body);
  } catch {
    return fail("Invalid payload.", 400);
  }

  if (event.event === "payment.captured" || event.event === "order.paid") {
    const paymentEntity = event.payload?.payment?.entity;
    const db = getDb();
    const payment = db.prepare(
      "SELECT * FROM payments WHERE reference = ? OR utr = ? LIMIT 1",
    ).get(paymentEntity?.id ?? "", paymentEntity?.id ?? "") as unknown as Payment | undefined;
    if (payment) {
      verifyPayment(payment.id, { id: "webhook", name: "Razorpay", email: "system", role: "owner" }, paymentEntity?.id ?? "");
    }
  }
  return ok({ received: true });
}
