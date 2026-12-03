import type { Metadata } from "next";
import { LoginForm } from "@/components/dashboard/LoginForm";

export const metadata: Metadata = { title: "Staff Sign In", robots: { index: false, follow: false } };

export default function StaffLoginPage() {
  return <LoginForm mode="staff" />;
}
