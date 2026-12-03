const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const db = new DatabaseSync(path.join(process.cwd(), "data", "zistea.db"));
const rows = db.prepare("SELECT booking_ref, customer_name, customer_mobile, date, arrival_time, status, payment_status, created_at FROM reservations ORDER BY created_at DESC LIMIT 15").all();
console.table(rows);
console.log("TOTAL:", db.prepare("SELECT COUNT(*) n FROM reservations").get().n);
console.log("PAYMENTS:", db.prepare("SELECT status, COUNT(*) n FROM payments GROUP BY status").all());
