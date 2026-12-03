import { ok } from "@/lib/api";
import { getPublicMenu } from "@/lib/catalog-service";

export const dynamic = "force-dynamic";

export async function GET() {
  return ok(getPublicMenu());
}
