"use client";

import { useState } from "react";

import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";

export function LoginForm({ mode }: { mode: "admin" | "staff" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await response.json();
      if (!json.ok) throw new Error(json.error);
      if (mode === "admin" && json.data.role === "staff") throw new Error("Please use the Staff portal for this account.");
      // Hard navigation keeps the short portal hostnames working: a client-side
      // RSC fetch would be issued against the proxy host and can fail.
      window.location.assign(mode === "admin" ? "/admin" : "/staff");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070707] px-5 py-16">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.08),transparent_55%)]" />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-10 inline-flex items-center gap-2 text-xs text-white/40 hover:text-gold"><ArrowLeft size={13} /> Back to ZISTEA</Link>
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-8 backdrop-blur-xl sm:p-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold"><LockKeyhole size={20} /></div>
          <p className="eyebrow mt-7">{mode === "admin" ? "Owner & Admin" : "Staff Operations"}</p>
          <h1 className="mt-3 font-display text-4xl text-[#f7f1e2]">Sign in to ZISTEA</h1>
          <p className="mt-3 text-sm text-white/40">Secure access to the {mode === "admin" ? "management console" : "operations console"}.</p>
          {error && <p className="mt-6 rounded-lg border border-red-500/30 bg-red-500/[0.07] px-4 py-3 text-sm text-red-200">{error}</p>}
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div><label className="field-label">Email or username</label><input type="text" className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@zistea.in / empirestaff" required autoComplete="username" /></div>
            <div><label className="field-label">Password</label><input type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" /></div>
            <button className="gold-button w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          </form>
          {process.env.NODE_ENV !== "production" && (
            <div className="mt-8 rounded-lg border border-white/[0.07] bg-black/30 p-4 text-[11px] leading-relaxed text-white/40">
              <p className="mb-2 uppercase tracking-wider text-gold/70">Local demo accounts</p>
              <p>Owner: owner@zistea.in / tieKa5YxKis8</p>
              <p>Staff: empirestaff / empire@321</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
