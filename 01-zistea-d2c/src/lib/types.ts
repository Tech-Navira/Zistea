/**
 * ZISTEA domain types.
 * Single source of truth shared by server services and client components.
 */

export type TableLabel = "Table 1" | "Table 2" | "Table 3" | "Table 4" | "Table 5";

export type ReservationStatus =
  | "pending_payment"
  | "confirmed"
  | "arrived"
  | "occupied"
  | "completed"
  | "cancelled"
  | "no_show";

export type PaymentStatus = "pending" | "verified" | "rejected" | "refunded";
export type PaymentMethod = "upi" | "cash" | "card";
export type Role = "owner" | "admin" | "staff";
export type NotificationStatus = "scheduled" | "sent" | "failed" | "skipped";

export interface Branch {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  whatsapp: string;
  upi_id: string;
  opening_time: string;
  closing_time: string;
  is_active: number;
}

export interface DiningTable {
  id: string;
  branch_id: string;
  label: TableLabel;
  sort_order: number;
  is_active: number;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  created_at: string;
}

export interface Reservation {
  id: string;
  booking_ref: string;
  branch_id: string;
  table_id: string;
  customer_id: string;
  customer_name: string;
  customer_mobile: string;
  date: string; // YYYY-MM-DD (business timezone)
  arrival_time: string; // HH:MM (business timezone)
  duration_min: number;
  exit_time: string; // HH:MM
  advance_amount: number;
  status: ReservationStatus;
  payment_status: PaymentStatus;
  occasion: string | null;
  special_request: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  reservation_id: string;
  amount: number;
  method: PaymentMethod;
  utr: string | null;
  reference: string | null;
  status: PaymentStatus;
  screenshot_note: string | null;
  created_at: string;
  verified_at: string | null;
  verified_by: string | null;
}

export interface Refund {
  id: string;
  payment_id: string;
  reservation_id: string;
  amount: number;
  reason: string;
  status: "pending" | "processed" | "failed";
  created_at: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  is_active: number;
  created_at: string;
}

export interface WhatsAppNotification {
  id: string;
  reservation_id: string | null;
  template: string;
  recipient: string;
  status: NotificationStatus;
  scheduled_for: string;
  sent_at: string | null;
  error: string | null;
  payload: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  actor_role: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}

/** Configurable business settings (defaults match the ZISTEA brief). */
export interface Settings {
  businessName: string;
  tagline: string;
  whatsapp: string;
  upiId: string;
  openingTime: string;
  closingTime: string;
  activeTables: number;
  advanceBookingDays: number;
  onlineCutoffMinutes: number;
  baseDuration: number;
  basePrice: number;
  incrementMinutes: number;
  incrementPrice: number;
  gracePeriodMinutes: number;
  reminderMinutesBeforeExit: number;
  cancellationRefundHours: number;
  currency: string;
  demoMode: boolean;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** Public-facing reservation view returned by the API (no internal ids leaked). */
export interface PublicReservation extends Reservation {
  table_label: TableLabel;
  payments: Payment[];
  refunds: Refund[];
  notifications: WhatsAppNotification[];
}

export interface TableAvailability {
  tableId: string;
  label: TableLabel;
  available: boolean;
  reason?: string;
}

export interface SlotAvailability {
  date: string;
  arrivalTime: string;
  durationMin: number;
  exitTime: string;
  tables: TableAvailability[];
  open: boolean;
  message: string;
}
