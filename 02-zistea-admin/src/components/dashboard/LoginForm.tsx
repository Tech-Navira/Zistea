"use client";

import { useEffect, useState } from "react";

import { ArrowLeft, LockKeyhole } from "lucide-react";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export function LoginForm({ mode }: { mode: "admin" | "staff" }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const locked = lockedUntil !== null && seconds > 0;

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (lockedUntil === null) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) {
        setLockedUntil(null);
        setRemainingAttempts(null);
        setError("");
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  async function submit(event?: React.SyntheticEvent) {
    event?.preventDefault();
    if (!hydrated || locked || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, portal: mode }),
      });
      const json = await response.json();
      if (!json.ok) {
        if (typeof json.lockedUntil === "number" && json.retryAfterSeconds > 0) {
          setLockedUntil(json.lockedUntil);
          setSeconds(json.retryAfterSeconds);
          setError(`Too many incorrect attempts. Try again in ${json.retryAfterSeconds} seconds.`);
          setRemainingAttempts(null);
        } else {
          setError(json.error ?? "Login failed.");
          setRemainingAttempts(json.remainingAttempts ?? null);
        }
        return;
      }
      // Hard navigation keeps the short portal hostnames working: a client-side
      // RSC fetch would be issued against the proxy host and can fail.
      window.location.assign(mode === "admin" ? "/admin" : "/staff");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5 py-16">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(184,154,103,0.08),transparent_55%)]" />
      <div className="relative w-full max-w-md">
        <a href={siteUrl} className="mb-10 inline-flex items-center gap-2 text-xs text-white/40 hover:text-gold"><ArrowLeft size={13} /> Back to ZISTEA</a>
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-8 backdrop-blur-xl sm:p-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold"><LockKeyhole size={20} /></div>
          <p className="eyebrow mt-7">{mode === "admin" ? "Owner & Admin" : "Staff Operations"}</p>
          <h1 className="mt-3 font-display text-4xl text-pearl">Sign in to ZISTEA</h1>
          <p className="mt-3 text-sm text-white/40">Secure access to the {mode === "admin" ? "management console" : "operations console"}.</p>
          {error && (
            <p role="alert" className="mt-6 rounded-lg border border-red-500/30 bg-red-500/[0.07] px-4 py-3 text-sm text-red-200">
              {error}
              {!locked && remainingAttempts !== null && remainingAttempts > 0 && (
                <span className="mt-1 block text-red-200/60">{remainingAttempts} attempt{remainingAttempts === 1 ? "" : "s"} remaining.</span>
              )}
            </p>
          )}
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label className="field-label">Console password</label>
              <input
                type="password"
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
                disabled={locked}
                autoFocus
              />
              <p className="mt-2 text-[15px] leading-relaxed text-white/30">
                After two incorrect attempts, access is paused for one minute.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void submit()}
              className="gold-button w-full"
              disabled={!hydrated || busy || locked}
            >
              {!hydrated ? "Loading…" : locked ? `Try again in ${seconds}s` : busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
