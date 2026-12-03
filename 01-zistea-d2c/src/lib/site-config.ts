/** Public, non-sensitive brand constants safe for client bundles. */
export const siteConfig = {
  name: "ZISTEA",
  tagline: "Taste Beyond Time",
  phone: "+91 8299587094",
  whatsapp: "918299587094",
  address: "Kakadev, Kanpur, Uttar Pradesh, India",
  hours: "Open daily · 11:00 AM – 11:00 PM",
  upiId: "8923145213@paytm",
  currency: "INR",
};

export function whatsappMessage(text: string): string {
  return `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(text)}`;
}
