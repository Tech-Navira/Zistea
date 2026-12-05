import { redirect } from "next/navigation";

export const metadata = {
  title: "ZISTEA Admin",
  description: "Admin portal for ZISTEA restaurant",
};

export default function AdminPage() {
  redirect("/admin");
}
