export default function ApiLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, background: "#10120f", color: "#f2efe6" }}>
        {children}
      </body>
    </html>
  );
}
