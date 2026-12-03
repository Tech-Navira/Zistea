import { notFound } from "next/navigation";
import { currentUser } from "@/lib/session";
import { StaffConsole } from "@/components/dashboard/StaffConsole";

export const dynamic = "force-dynamic";

export default async function StaffSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!["bookings", "tables"].includes(section)) notFound();
  const user = (await currentUser())!;
  return <StaffConsole user={user} section={section as "bookings" | "tables"} />;
}
