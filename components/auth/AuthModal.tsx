"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { Modal } from "@/components/shared/Modal";
import { OTPInput } from "@/components/forms/OTPInput";
import { LogoIcon } from "@/components/shared/Logo";
import { toast } from "@/components/shared/Toast";
import { useAuthStore, type SessionUser } from "@/store/useAuthStore";
import { api, ApiError } from "@/lib/client-api";
import { cn, formatPhone } from "@/lib/utils";

type Step = "phone" | "otp" | "profile";

export function AuthModal() {
  const { modalOpen, closeAuth, completeAuth } = useAuthStore();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [pendingUser, setPendingUser] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState({ name: "", email: "", role: "seeker" as "seeker" | "owner" | "both" });

  const [demoMode, setDemoMode] = useState(false);
  useEffect(() => {
    if (!modalOpen) return;
    fetch("/api/auth/send-otp").then((r) => r.json()).then((d) => setDemoMode(!!d.demo)).catch(() => {});
  }, [modalOpen]);
  useEffect(() => {
    if (modalOpen) { setStep("phone"); setOtp(""); setError(null); setDevOtp(null); }
  }, [modalOpen]);
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const validPhone = /^[6-9]\d{9}$/.test(phone);

  async function sendOtp() {
    if (!validPhone) return setError("Enter a valid 10-digit mobile number");
    setLoading(true); setError(null);
    try {
      const r = await api<{ resendIn: number; devOtp?: string }>("/api/auth/send-otp", { method: "POST", json: { phone } });
      setDevOtp(r.devOtp ?? null);
      setCountdown(r.resendIn);
      setOtp("");
      setStep("otp");
    } catch (e) {
      setError((e as Error).message);
    } finally { setLoading(false); }
  }

  async function verify(code = otp) {
    if (code.length !== 6) return setError("Enter the 6-digit OTP");
    setLoading(true); setError(null);
    try {
      const r = await api<{ user: SessionUser; isNew: boolean }>("/api/auth/verify-otp", { method: "POST", json: { phone, otp: code } });
      if (r.isNew) { setPendingUser(r.user); setStep("profile"); }
      else { toast(`Welcome back${r.user.name ? `, ${r.user.name.split(" ")[0]}` : ""}!`, "success"); completeAuth(r.user); }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Verification failed");
      setOtp("");
    } finally { setLoading(false); }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (profile.name.trim().length < 2) return setError("Please enter your name");
    if (profile.email && !/^\S+@\S+\.\S+$/.test(profile.email)) return setError("Enter a valid email");
    setLoading(true); setError(null);
    try {
      const r = await api<{ user: SessionUser }>("/api/auth/me", { method: "PUT", json: profile });
      toast("Welcome to FlatFinder! 🎉", "success");
      completeAuth(r.user);
    } catch (e) {
      setError((e as Error).message);
    } finally { setLoading(false); }
  }

  return (
    <Modal open={modalOpen} onClose={() => (step === "profile" && pendingUser ? completeAuth(pendingUser) : closeAuth())} className="md:max-w-md">
      {step === "phone" && (
        <form onSubmit={(e) => { e.preventDefault(); void sendOtp(); }}>
          <div className="mb-6 text-center">
            <LogoIcon className="mx-auto mb-3 h-12 w-12" />
            <h3 className="text-2xl">Welcome to FlatFinder</h3>
            <p className="mt-1 text-sm text-text-secondary">Enter your mobile number to continue</p>
          </div>
          <label htmlFor="phone" className="label">Mobile number</label>
          <div className={cn("flex items-center rounded-lg border bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20", error ? "border-error" : "border-border")}>
            <span className="border-r border-border px-3 py-3 text-[15px] font-medium text-text-secondary">+91</span>
            <input
              id="phone" autoFocus inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="98765 43210"
              value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 10)); setError(null); }}
              className="w-full rounded-r-lg px-3 py-3 text-[15px] tracking-wide outline-none"
            />
          </div>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary mt-5 w-full">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Send OTP <ArrowRight className="h-4 w-4" /></>}
          </button>
          <p className="mt-4 text-center text-xs text-text-secondary">
            By continuing, you agree to our <Link href="/terms" className="text-primary underline" onClick={closeAuth}>Terms</Link> and <Link href="/privacy" className="text-primary underline" onClick={closeAuth}>Privacy Policy</Link>
          </p>
          {demoMode && (
            <p className="mt-3 rounded-lg bg-slate-50 p-2 text-center text-[11px] text-text-muted">
              Demo accounts: owner <b>9876543210</b> · seeker <b>9123456789</b> · admin <b>9000000000</b>
            </p>
          )}
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={(e) => { e.preventDefault(); void verify(); }}>
          <h3 className="text-2xl">Verify Your Number</h3>
          <p className="mt-1 text-sm text-text-secondary">
            We sent a 6-digit OTP to <span className="font-medium text-text-primary">{formatPhone(phone)}</span>{" "}
            <button type="button" onClick={() => setStep("phone")} className="font-medium text-primary hover:underline">Edit</button>
          </p>
          {devOtp && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-light px-3 py-2.5 text-sm text-text-primary">
              <span>Demo mode: no SMS is sent. Your OTP is <b className="text-base tracking-widest tabular-nums">{devOtp}</b></span>
              <button type="button" onClick={() => { setOtp(devOtp); void verify(devOtp); }} className="shrink-0 font-semibold text-primary hover:underline">Use it</button>
            </div>
          )}
          <div className="mt-6">
            <OTPInput value={otp} onChange={(v) => { setOtp(v); setError(null); }} onComplete={(v) => void verify(v)} error={!!error} disabled={loading} />
          </div>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" disabled={loading || otp.length !== 6} className="btn-primary mt-6 w-full">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Verify <ArrowRight className="h-4 w-4" /></>}
          </button>
          <div className="mt-4 text-center text-sm text-text-secondary">
            Didn&apos;t receive OTP?{" "}
            {countdown > 0 ? (
              <span>Resend in <span className="tabular-nums">0:{String(countdown).padStart(2, "0")}</span></span>
            ) : (
              <button type="button" onClick={() => void sendOtp()} className="font-medium text-primary hover:underline">Resend OTP</button>
            )}
            <div className="mt-1">Or verify via <button type="button" onClick={() => { void sendOtp(); toast("OTP sent on WhatsApp", "info"); }} disabled={countdown > 0} className="font-medium text-success hover:underline disabled:opacity-50">WhatsApp</button></div>
          </div>
        </form>
      )}

      {step === "profile" && (
        <form onSubmit={saveProfile}>
          <h3 className="text-2xl">Complete Your Profile</h3>
          <p className="mt-1 text-sm text-text-secondary">Just a couple of details to personalise FlatFinder.</p>
          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="name" className="label">Name*</label>
              <input id="name" autoFocus className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Your full name" />
            </div>
            <div>
              <label htmlFor="email" className="label">Email <span className="text-text-muted">(optional)</span></label>
              <input id="email" type="email" className="input" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} placeholder="you@example.com" />
            </div>
            <fieldset>
              <legend className="label">I am a</legend>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                {([["seeker", "Looking for a flat"], ["owner", "Property Owner"], ["both", "Both"]] as const).map(([v, l]) => (
                  <label key={v} className={cn("cursor-pointer rounded-lg border px-3 py-2.5 text-center text-sm font-medium transition-colors", profile.role === v ? "border-2 border-primary bg-primary-light text-primary" : "border-border hover:border-primary")}>
                    <input type="radio" name="role" value={v} checked={profile.role === v} onChange={() => setProfile({ ...profile, role: v })} className="sr-only" />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary mt-6 w-full">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Get Started <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>
      )}
    </Modal>
  );
}
