import { ok } from "@/lib/api";
import { getSettings } from "@/lib/db";
import { durationPresets } from "@/lib/pricing";

export async function GET() {
  const s = getSettings();
  return ok({
    businessName: s.businessName,
    tagline: s.tagline,
    whatsapp: s.whatsapp,
    upiId: s.upiId,
    openingTime: s.openingTime,
    closingTime: s.closingTime,
    advanceBookingDays: s.advanceBookingDays,
    onlineCutoffMinutes: s.onlineCutoffMinutes,
    baseDuration: s.baseDuration,
    basePrice: s.basePrice,
    incrementMinutes: s.incrementMinutes,
    incrementPrice: s.incrementPrice,
    gracePeriodMinutes: s.gracePeriodMinutes,
    durationPresets: durationPresets(s),
    demoMode: s.demoMode,
  });
}
