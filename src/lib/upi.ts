import QRCode from "qrcode";
import type { PaymentMethod } from "./types";

export interface UpiIntent {
  uri: string;
  qrDataUrl: string;
  amount: number;
  note: string;
  upiId: string;
  merchant: string;
  bookingRef: string;
}

/** Builds a UPI deep link following the NPCI upi://pay specification. */
export async function buildUpiIntent(input: {
  upiId: string;
  merchant: string;
  amount: number;
  note: string;
  bookingRef: string;
}): Promise<UpiIntent> {
  const params = new URLSearchParams({
    pa: input.upiId,
    pn: input.merchant,
    am: input.amount.toFixed(2),
    cu: "INR",
    tn: input.note,
    tr: input.bookingRef.replace(/[^A-Za-z0-9]/g, ""),
  });
  const uri = `upi://pay?${params.toString()}`;
  const qrDataUrl = await QRCode.toDataURL(uri, {
    width: 512,
    margin: 2,
    color: { dark: "#080808ff", light: "#ffffffff" },
    errorCorrectionLevel: "M",
  });
  return { uri, qrDataUrl, amount: input.amount, note: input.note, upiId: input.upiId, merchant: input.merchant, bookingRef: input.bookingRef };
}

export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  upi: "UPI",
  cash: "Cash",
  card: "Card",
};
