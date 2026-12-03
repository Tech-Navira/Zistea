import { calculatePrice, configFromSettings, durationPresets } from "../src/lib/pricing";
import { getSettings, getDb } from "../src/lib/db";
import { checkAvailability } from "../src/lib/availability";
import { createReservation, lookupBooking, runSchedulerTick, submitUtr } from "../src/lib/reservation-service";
import { addDays, businessDate } from "../src/lib/time";

async function main() {
const settings = getSettings();
console.log("Settings:", settings.businessName, settings.upiId, "tables:", settings.activeTables);

console.log("\nPricing presets:");
for (const d of durationPresets(settings)) {
  const p = calculatePrice(d, configFromSettings(settings));
  console.log(`  ${d} min -> Rs.${p.total} (blocks ${p.extraBlocks})`);
}

const date = addDays(businessDate(), 2);
const arrival = "19:00";
console.log("\nAvailability before:", checkAvailability({ date, arrivalTime: arrival, durationMin: 90 }).tables);

const created = await createReservation({
  date,
  arrivalTime: arrival,
  durationMin: 120,
  tableId: "table-2",
  name: "Smoke Test Guest",
  mobile: "9999900001",
  source: "online",
});
console.log("\nCreated:", created.reservation.booking_ref, "amount:", created.price.total);
console.log("UPI:", created.upi.uri);
console.log("QR generated:", created.upi.qrDataUrl.startsWith("data:image/png"));

const after = checkAvailability({ date, arrivalTime: arrival, durationMin: 90 });
console.log("Table 2 after booking:", after.tables.find((t) => t.tableId === "table-2"));

try {
  await createReservation({
    date, arrivalTime: arrival, durationMin: 90, tableId: "table-2",
    name: "Overlap Guest", mobile: "9999900002", source: "online",
  });
  console.log("ERROR: overlapping booking was allowed");
} catch (error) {
  console.log("Overlap correctly rejected:", (error as Error).message);
}

const utrUpdated = submitUtr(created.reservation.id, "TESTUTR123456");
console.log("UTR recorded:", utrUpdated.payments[0]?.utr);

const found = lookupBooking(created.reservation.booking_ref, "9999900001");
console.log("Lookup:", found?.customer_name, found?.table_label, found?.status);

console.log("Scheduler tick:", runSchedulerTick());

// Cleanup smoke rows so repeated runs stay deterministic.
const db = getDb();
for (const mobile of ["9999900001", "9999900002"]) {
  db.prepare("DELETE FROM payments WHERE reservation_id IN (SELECT id FROM reservations WHERE customer_mobile = ?)").run(mobile);
  db.prepare("DELETE FROM whatsapp_notifications WHERE reservation_id IN (SELECT id FROM reservations WHERE customer_mobile = ?)").run(mobile);
  db.prepare("DELETE FROM reservations WHERE customer_mobile = ?").run(mobile);
  db.prepare("DELETE FROM customers WHERE mobile = ?").run(mobile);
}
console.log("\nSmoke test complete; temporary rows removed.");
}

main().catch((error) => { console.error(error); process.exit(1); });
