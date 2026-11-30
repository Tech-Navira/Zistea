import type { Metadata } from "next";
import { LoginForm } from "@/components/dashboard/LoginForm";

export const metadata: Metadata = { title: "Admin Sign In", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return <LoginForm mode="admin" />;
}
