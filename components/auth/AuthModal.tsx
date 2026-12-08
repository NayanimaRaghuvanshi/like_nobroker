"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { Modal } from "@/components/shared/Modal";
import { LogoIcon } from "@/components/shared/Logo";
import { toast } from "@/components/shared/Toast";
import { useAuthStore, type SessionUser } from "@/store/useAuthStore";
import { api, ApiError } from "@/lib/client-api";
import { cn } from "@/lib/utils";

type Mode = "login" | "signup";
type Role = "seeker" | "owner" | "both";

function PhoneField({ value, onChange, invalid }: { value: string; onChange: (v: string) => void; invalid: boolean }) {
  return (
    <div>
      <label htmlFor="phone" className="label">Mobile number</label>
      <div className={cn("flex items-center rounded-lg border bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20", invalid ? "border-error" : "border-border")}>
        <span className="border-r border-border px-3 py-3 text-[15px] font-medium text-text-secondary">+91</span>
        <input
          id="phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="98765 43210"
          value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 10))}
          className="w-full rounded-r-lg px-3 py-3 text-[15px] tracking-wide outline-none"
        />
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete, invalid }: {
  id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; invalid: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input
          id={id} type={show ? "text" : "password"} autoComplete={autoComplete} value={value}
          onChange={(e) => onChange(e.target.value)} className={cn("input pr-11", invalid && "input-error")}
        />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-text-secondary hover:text-text-primary">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function AuthModal() {
  const { modalOpen, closeAuth, completeAuth } = useAuthStore();
  const [mode, setMode] = useState<Mode>("login");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("seeker");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    setError(null); setPassword(""); setConfirm("");
    fetch("/api/auth/login").then((r) => r.json()).then((d) => setDemoMode(!!d.demo)).catch(() => {});
  }, [modalOpen]);

  const switchMode = (m: Mode) => { setMode(m); setError(null); setPassword(""); setConfirm(""); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone)) return setError("Enter a valid 10-digit mobile number");
    if (mode === "signup") {
      if (name.trim().length < 2) return setError("Please enter your name");
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email");
      if (password.length < 6) return setError("Password must be at least 6 characters");
      if (password !== confirm) return setError("Passwords don't match");
    } else if (!password) {
      return setError("Enter your password");
    }
    setLoading(true); setError(null);
    try {
      if (mode === "login") {
        const r = await api<{ user: SessionUser }>("/api/auth/login", { method: "POST", json: { phone, password } });
        toast(`Welcome back${r.user.name ? `, ${r.user.name.split(" ")[0]}` : ""}!`, "success");
        completeAuth(r.user);
      } else {
        const r = await api<{ user: SessionUser }>("/api/auth/register", { method: "POST", json: { name, phone, password, email, role } });
        toast("Welcome to FlatFinder! 🎉", "success");
        completeAuth(r.user);
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Something went wrong. Please try again.";
      // Number already registered: move to the login tab, keeping the typed number and the message.
      if (err instanceof ApiError && err.status === 409 && mode === "signup") switchMode("login");
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={modalOpen} onClose={closeAuth} className="md:max-w-md">
      <form onSubmit={submit} noValidate>
        <div className="mb-5 text-center">
          <LogoIcon className="mx-auto mb-3 h-12 w-12" />
          <h3 className="text-2xl">{mode === "login" ? "Welcome back" : "Create your account"}</h3>
          <p className="mt-1 text-sm text-text-secondary">
            {mode === "login" ? "Log in with your mobile number and password" : "It's free and takes less than a minute"}
          </p>
        </div>

        <div role="tablist" className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-semibold">
          {(["login", "signup"] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}
              className={cn("rounded-md py-2 transition-colors", mode === m ? "bg-white text-primary shadow-sm" : "text-text-secondary hover:text-text-primary")}>
              {m === "login" ? "Log in" : "Sign up"}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {mode === "signup" && (
            <div>
              <label htmlFor="name" className="label">Full name</label>
              <input id="name" autoComplete="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
          )}
          <PhoneField value={phone} onChange={(v) => { setPhone(v); setError(null); }} invalid={!!error && /mobile/i.test(error)} />
          <PasswordField
            id="password" label={mode === "signup" ? "Create password" : "Password"} value={password}
            onChange={(v) => { setPassword(v); setError(null); }}
            autoComplete={mode === "signup" ? "new-password" : "current-password"} invalid={!!error && /password/i.test(error)}
          />
          {mode === "signup" && (
            <>
              <PasswordField id="confirm" label="Confirm password" value={confirm} onChange={(v) => { setConfirm(v); setError(null); }}
                autoComplete="new-password" invalid={!!error && /match/i.test(error)} />
              <div>
                <label htmlFor="email" className="label">Email <span className="text-text-muted">(optional)</span></label>
                <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <fieldset>
                <legend className="label">I am a</legend>
                <div className="grid grid-cols-3 gap-2">
                  {([["seeker", "Tenant"], ["owner", "Owner"], ["both", "Both"]] as const).map(([v, l]) => (
                    <label key={v} className={cn("cursor-pointer rounded-lg border px-2 py-2.5 text-center text-sm font-medium transition-colors", role === v ? "border-2 border-primary bg-primary-light text-primary" : "border-border hover:border-primary")}>
                      <input type="radio" name="role" value={v} checked={role === v} onChange={() => setRole(v)} className="sr-only" />
                      {l}
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </div>

        {error && <p className="error-text" role="alert">{error}</p>}

        <button type="submit" disabled={loading} className="btn-primary mt-5 w-full">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>{mode === "login" ? "Log in" : "Create account"} <ArrowRight className="h-4 w-4" /></>}
        </button>

        {mode === "login" ? (
          <p className="mt-4 text-center text-sm text-text-secondary">
            New here? <button type="button" onClick={() => switchMode("signup")} className="font-semibold text-primary hover:underline">Create an account</button>
            <span className="mt-1 block text-xs">Forgot password? <Link href="/contact" onClick={closeAuth} className="text-primary underline">Contact us</Link> and we&apos;ll reset it.</span>
          </p>
        ) : (
          <p className="mt-4 text-center text-xs text-text-secondary">
            By signing up, you agree to our <Link href="/terms" className="text-primary underline" onClick={closeAuth}>Terms</Link> and <Link href="/privacy" className="text-primary underline" onClick={closeAuth}>Privacy Policy</Link>
          </p>
        )}

        {demoMode && mode === "login" && (
          <p className="mt-3 rounded-lg bg-slate-50 p-2 text-center text-[11px] text-text-muted">
            Demo accounts (password <b>demo1234</b>): owner <b>9876543210</b> · seeker <b>9123456789</b> · admin <b>9000000000</b>
          </p>
        )}
      </form>
    </Modal>
  );
}
