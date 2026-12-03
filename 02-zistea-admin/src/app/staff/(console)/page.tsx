import { currentUser } from "@/lib/session";
import { StaffConsole } from "@/components/dashboard/StaffConsole";

export const dynamic = "force-dynamic";

export default async function StaffOverviewPage() {
  const user = (await currentUser())!;
  return <StaffConsole user={user} section="overview" />;
}
