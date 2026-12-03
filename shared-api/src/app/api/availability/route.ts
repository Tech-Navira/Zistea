import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { checkAvailability } from "@/lib/availability";
import { runSchedulerTick } from "@/lib/reservation-service";

const schema = z.object({
  date: z.string(),
  arrivalTime: z.string(),
  durationMin: z.coerce.number().int(),
  online: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  try {
    const input = await parseJson(request, schema);
    runSchedulerTick();
    return ok(checkAvailability(input));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Unable to check availability.");
  }
}
