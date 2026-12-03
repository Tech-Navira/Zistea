import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { submitUtr } from "@/lib/reservation-service";

const schema = z.object({ utr: z.string().min(8).max(30), note: z.string().max(200).optional() });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { utr, note } = await parseJson(request, schema);
    const { id } = await context.params;
    return ok(submitUtr(id, utr, note));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not submit UTR.");
  }
}
