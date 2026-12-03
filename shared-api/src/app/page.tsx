export default function ApiHome() {
  return (
    <main style={{ maxWidth: 720, margin: "12vh auto", padding: 24 }}>
      <p style={{ letterSpacing: "0.25em", color: "#b89a67", textTransform: "uppercase" }}>ZISTEA</p>
      <h1 style={{ fontWeight: 300, fontSize: "2.5rem" }}>Reservation API</h1>
      <p style={{ lineHeight: 1.7, opacity: 0.7 }}>
        This service hosts the shared booking API and database for the ZISTEA website and admin
        portal. Health check: <a style={{ color: "#b89a67" }} href="/api/health">/api/health</a>.
      </p>
    </main>
  );
}
