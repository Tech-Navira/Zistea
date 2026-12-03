/**
 * WhatsApp integration layer.
 *
 * DEVELOPMENT DEFAULT: every notification is recorded with status "scheduled".
 * The booking confirmation UI also provides an honest click-to-chat link; it
 * does NOT pretend to send background messages.
 *
 * PRODUCTION: set ZISTEA_WHATSAPP_MODE=cloud plus the official WhatsApp Cloud
 * API credentials, approve the templates in Meta Business Manager, and let
 * /api/cron dispatch scheduled notifications. Delivery status and errors are
 * written back to the whatsapp_notifications table.
 */
import { getDb, newId, transaction } from "./db";
import { formatDisplayDate, nowBusiness } from "./time";
import type { WhatsAppNotification } from "./types";

export type TemplateName =
  | "booking_confirmation"
  | "exit_reminder"
  | "manual_exit_reminder"
  | "payment_verified"
  | "cancellation";

export interface TemplateVars {
  name?: string;
  ref?: string;
  date?: string;
  arrival?: string;
  exit?: string;
  table?: string;
  amount?: string;
}

export function renderTemplate(template: TemplateName, vars: TemplateVars): string {
  switch (template) {
    case "booking_confirmation":
      return `Namaste ${vars.name ?? "guest"}, your ZISTEA table is reserved.\n\nBooking ID: ${vars.ref}\nDate: ${vars.date}\nArrival: ${vars.arrival}\nTable: ${vars.table}\n\nTaste Beyond Time.`;
    case "exit_reminder":
    case "manual_exit_reminder":
      return `Namaste ${vars.name ?? "guest"}, a gentle reminder from ZISTEA: your table ${vars.table ?? ""} session ends at ${vars.exit ?? ""}. We hope you enjoyed the evening.`;
    case "payment_verified":
      return `Namaste ${vars.name ?? "guest"}, your advance payment for ${vars.ref} has been verified. Your table is confirmed.`;
    case "cancellation":
      return `Namaste ${vars.name ?? "guest"}, booking ${vars.ref} has been cancelled. Refund status will be updated shortly.`;
  }
}

export function cloudConfigured(): boolean {
  return Boolean(
    process.env.ZISTEA_WHATSAPP_MODE === "cloud" &&
    process.env.WHATSAPP_ACCESS_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID,
  );
}

/** Sends an approved template via the official WhatsApp Cloud API. */
export async function sendCloudTemplate(to: string, template: TemplateName, vars: TemplateVars): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!cloudConfigured()) return { ok: false, error: "WhatsApp Cloud API is not configured." };
  const version = process.env.WHATSAPP_API_VERSION ?? "v21.0";
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const components = Object.entries(vars)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({ type: "text", text: `${key}=${value}` }));
  try {
    const response = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: to.replace(/\D/g, ""),
        type: "template",
        template: { name: template, language: { code: "en" }, components },
      }),
    });
    const json = await response.json() as { messages?: Array<{ id: string }>; error?: { message?: string } };
    if (!response.ok || !json.messages?.[0]) return { ok: false, error: json.error?.message ?? "Unknown API error." };
    return { ok: true, id: json.messages[0].id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Network error." };
  }
}

/** Dispatches scheduled notifications only when the Cloud API is explicitly enabled. */
export async function dispatchScheduledNotifications(): Promise<{ attempted: number; sent: number; failed: number }> {
  if (!cloudConfigured()) return { attempted: 0, sent: 0, failed: 0 };
  const due = getDb().prepare(
    "SELECT * FROM whatsapp_notifications WHERE status = 'scheduled' AND scheduled_for <= ? LIMIT 50",
  ).all(nowBusiness().toISOString()) as unknown as WhatsAppNotification[];
  let sent = 0;
  let failed = 0;
  for (const notification of due) {
    let payload: TemplateVars = {};
    try { payload = JSON.parse(notification.payload) as TemplateVars; } catch { /* ignore malformed payload */ }
    const result = await sendCloudTemplate(
      notification.recipient,
      notification.template as TemplateName,
      { ...payload, date: payload.date ? formatDisplayDate(payload.date) : undefined },
    );
    transaction((db) => {
      db.prepare(
        "UPDATE whatsapp_notifications SET status = ?, sent_at = ?, error = ? WHERE id = ?",
      ).run(result.ok ? "sent" : "failed", result.ok ? nowBusiness().toISOString() : null, result.error ?? null, notification.id);
      if (result.ok) {
        db.prepare(
          `INSERT INTO activity_logs (id,actor,actor_role,action,entity,entity_id,details,created_at)
           VALUES (?,?,?,?,?,?,?,?)`,
        ).run(newId("log_"), "WhatsApp Cloud", "system", "notification.sent", "notifications", notification.id,
          JSON.stringify({ providerMessageId: result.id }), nowBusiness().toISOString());
      }
    });
    if (result.ok) sent += 1; else failed += 1;
  }
  return { attempted: due.length, sent, failed };
}
