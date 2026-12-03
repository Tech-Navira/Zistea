const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const db = new DatabaseSync(path.join(process.cwd(), "data", "zistea.db"));
db.exec("PRAGMA foreign_keys = ON;");
const mobiles = ["8888811111", "8888811112", "8888811113", "9998877766"];
const where = "reservation_id IN (SELECT id FROM reservations WHERE customer_mobile = ?)";
for (const mobile of mobiles) {
  db.prepare(`DELETE FROM refunds WHERE ${where}`).run(mobile);
  db.prepare(`DELETE FROM payments WHERE ${where}`).run(mobile);
  db.prepare(`DELETE FROM whatsapp_notifications WHERE ${where}`).run(mobile);
  db.prepare("DELETE FROM activity_logs WHERE entity_id IN (SELECT id FROM reservations WHERE customer_mobile = ?)").run(mobile);
  db.prepare("DELETE FROM reservations WHERE customer_mobile = ?").run(mobile);
  db.prepare("DELETE FROM customers WHERE mobile = ?").run(mobile);
}
console.log("E2E test rows removed.");
