import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ZISTEA Admin", template: "%s | ZISTEA Admin" },
  description: "Internal reservation management console for ZISTEA.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#10120F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      style={
        {
          "--font-display": "'Cormorant Garamond', Georgia, serif",
          "--font-sans": "'Manrope', system-ui, sans-serif",
        } as React.CSSProperties
      }
    >
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600;700&family=Manrope:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body className="grain">{children}</body>
    </html>
  );
}
