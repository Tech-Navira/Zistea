import { getDb, getSettings } from "../src/lib/db";

const db = getDb();
const settings = getSettings(db);
const tables = db.prepare("SELECT label FROM tables ORDER BY sort_order").all() as Array<{ label: string }>;
console.log("ZISTEA database initialized at:", process.env.ZISTEA_DB_PATH ?? "data/zistea.db");
console.log("Tables:", tables.map((t) => t.label).join(", "));
console.log("Pricing:", `${settings.baseDuration}min/₹${settings.basePrice} + ₹${settings.incrementPrice} per ${settings.incrementMinutes}min`);
console.log("Demo mode:", settings.demoMode);
