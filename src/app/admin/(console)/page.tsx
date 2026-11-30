import { currentUser } from "@/lib/auth";
import { AdminConsole } from "@/components/dashboard/AdminConsole";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const user = (await currentUser())!;
  return <AdminConsole user={user} section="overview" />;
}
