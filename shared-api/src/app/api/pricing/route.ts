import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { calculatePrice, configFromSettings, durationPresets } from "@/lib/pricing";
import { getSettings } from "@/lib/db";

const schema = z.object({ durationMin: z.coerce.number().int().positive() });

export async function POST(request: Request) {
  try {
    const { durationMin } = await parseJson(request, schema);
    const settings = getSettings();
    return ok({
      breakdown: calculatePrice(durationMin, configFromSettings(settings)),
      presets: durationPresets(settings).map((d) => calculatePrice(d, configFromSettings(settings))),
    });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Pricing error.");
  }
}

export async function GET() {
  const settings = getSettings();
  return ok({
    config: configFromSettings(settings),
    presets: durationPresets(settings).map((d) => calculatePrice(d, configFromSettings(settings))),
  });
}
