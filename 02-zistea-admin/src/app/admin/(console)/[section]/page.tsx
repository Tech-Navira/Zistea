import { notFound } from "next/navigation";
import { currentUser } from "@/lib/session";
import { AdminConsole } from "@/components/dashboard/AdminConsole";

export const dynamic = "force-dynamic";

const sections = ["orders", "catalog", "bookings", "calendar", "tables", "payments", "refunds", "customers", "notifications", "logs", "settings"];

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.includes(section)) notFound();
  const user = (await currentUser())!;
  return <AdminConsole user={user} section={section} />;
}
