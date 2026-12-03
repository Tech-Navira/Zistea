import { DashboardShell } from "./DashboardShell";
import { BookingsView, CalendarView, Overview, TablesView } from "./AdminViews";
import { CustomersView, LogsView, NotificationsView, PaymentsView, RefundsView, SettingsView } from "./AdminMore";
import { AdminCatalogView } from "./AdminCatalog";
import { AdminOrdersView } from "./AdminOrders";
import type { SessionUser } from "@/lib/types";

const config: Record<string, { title: string; subtitle: string }> = {
  overview: { title: "Overview", subtitle: "Live restaurant pulse" },
  orders: { title: "Live Orders", subtitle: "QR table orders & billing sync" },
  catalog: { title: "Catalog Management", subtitle: "Manage menu items, categories, coupons & table QRs" },
  bookings: { title: "Reservations", subtitle: "All bookings & management" },
  calendar: { title: "Calendar", subtitle: "Seven-day table view" },
  tables: { title: "Tables", subtitle: "Table status & occupancy" },
  payments: { title: "Payments", subtitle: "Verification & records" },
  refunds: { title: "Refunds", subtitle: "Refund register" },
  customers: { title: "Customers", subtitle: "Guest records" },
  notifications: { title: "Notifications", subtitle: "WhatsApp notification history" },
  logs: { title: "Activity Logs", subtitle: "Audit trail" },
  settings: { title: "Settings", subtitle: "Business configuration" },
};

export function AdminConsole({ user, section }: { user: SessionUser; section: string }) {
  const meta = config[section] ?? config.overview;
  return (
    <DashboardShell user={user} mode="admin" title={meta.title} subtitle={meta.subtitle}>
      {section === "orders" ? <AdminOrdersView /> :
       section === "catalog" ? <AdminCatalogView /> :
       section === "bookings" ? <BookingsView /> :
       section === "calendar" ? <CalendarView /> :
       section === "tables" ? <TablesView /> :
       section === "payments" ? <PaymentsView /> :
       section === "refunds" ? <RefundsView /> :
       section === "customers" ? <CustomersView /> :
       section === "notifications" ? <NotificationsView /> :
       section === "logs" ? <LogsView /> :
       section === "settings" ? <SettingsView /> :
       <Overview />}
    </DashboardShell>
  );
}
