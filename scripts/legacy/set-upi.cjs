const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const db = new DatabaseSync(path.join(process.cwd(), "data", "zistea.db"));
const upi = "8923145213@paytm";
db.prepare("INSERT INTO settings(key,value) VALUES('upiId',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify(upi));
db.prepare("UPDATE branches SET upi_id = ?").run(upi);
console.log("UPI ID set to:", JSON.parse(db.prepare("SELECT value FROM settings WHERE key='upiId'").get().value));
