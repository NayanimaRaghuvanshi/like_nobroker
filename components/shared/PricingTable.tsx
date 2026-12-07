"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { api } from "@/lib/client-api";
import { toast } from "./Toast";
import { cn, formatINR } from "@/lib/utils";

interface Plan { id: string; name: string; monthly: number; cta: string; popular?: boolean; features: Record<string, string | boolean> }

declare global {
  interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } }
}

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function PricingTable({ plans, audience, faqs }: { plans: readonly Plan[]; audience: "owners" | "seekers"; faqs: [string, string][] }) {
  const router = useRouter();
  const { user, requireAuth, load } = useAuthStore();
  const [annual, setAnnual] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  async function subscribe(plan: Plan) {
    if (plan.monthly === 0) return router.push(audience === "owners" ? "/post-property" : "/flats-for-rent");
    requireAuth(async () => {
      setBusy(plan.id);
      try {
        const r = await api<{ order: { id: string; amount: number; currency: string; demo: boolean }; keyId: string | null }>("/api/payments/create-order", { method: "POST", json: { audience, plan: plan.id, annual } });
        const finish = async (paymentId: string, signature: string) => {
          await api("/api/payments/verify", { method: "POST", json: { orderId: r.order.id, paymentId, signature, plan: plan.id } });
          await load();
          toast(`You're now on ${plan.name}! 🎉`, "success");
          router.push(audience === "owners" ? "/dashboard/owner?tab=billing" : "/dashboard/seeker");
        };
        if (r.order.demo || !r.keyId) {
          // No Razorpay keys configured: simulate a successful payment.
          await finish(`pay_demo_${Date.now()}`, "demo");
          return;
        }
        if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("Couldn't load the payment gateway");
        new window.Razorpay({
          key: r.keyId, amount: r.order.amount, currency: r.order.currency, order_id: r.order.id, name: "FlatFinder",
          description: `${plan.name} plan`, prefill: { contact: user?.phone, email: user?.email ?? undefined }, theme: { color: "#6366F1" },
          handler: (resp: { razorpay_payment_id: string; razorpay_signature: string }) => void finish(resp.razorpay_payment_id, resp.razorpay_signature),
        }).open();
      } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(null); }
    });
  }

  return (
    <>
      <div className="mt-8 flex justify-center">
        <div className="inline-flex rounded-full bg-primary-light p-1" role="radiogroup" aria-label="Billing period">
          <button role="radio" aria-checked={!annual} onClick={() => setAnnual(false)} className={cn("rounded-full px-5 py-2 text-sm font-semibold", !annual ? "bg-primary text-white" : "text-primary")}>Monthly</button>
          <button role="radio" aria-checked={annual} onClick={() => setAnnual(true)} className={cn("rounded-full px-5 py-2 text-sm font-semibold", annual ? "bg-primary text-white" : "text-primary")}>Annual — Save 20%</button>
        </div>
      </div>
      <div className={cn("mx-auto mt-12 grid max-w-6xl items-center gap-6", plans.length === 4 ? "md:grid-cols-2 2xl:grid-cols-4" : "xl:grid-cols-3")}>
        {plans.map((p) => {
          const price = annual ? Math.round(p.monthly * 0.8) : p.monthly;
          const current = user?.subscriptionPlan === p.id;
          return (
            <div key={p.id} className={cn("relative rounded-2xl bg-surface p-6 transition-transform", p.popular ? "border-2 border-primary shadow-lg xl:scale-105" : "border border-border shadow-sm")}>
              {p.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">Most Popular</span>}
              <h2 className="text-xl lg:text-xl">{p.name}</h2>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-heading text-3xl font-bold tabular-nums">{p.monthly ? formatINR(price) : "₹0"}</span>
                <span className="text-sm text-text-secondary">/mo</span>
              </div>
              <div className="h-5 text-xs text-text-secondary">{annual && p.monthly ? `Billed ${formatINR(price * 12)} yearly` : ""}</div>
              <ul className="mt-5 space-y-2.5 text-sm">
                {Object.entries(p.features).map(([k, v]) => (
                  <li key={k} className="flex items-start gap-2">
                    {v === false ? <X className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" /> : <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />}
                    <span className={v === false ? "text-text-muted" : ""}>{k}{typeof v === "string" ? <>: <b>{v}</b></> : ""}</span>
                  </li>
                ))}
              </ul>
              <button disabled={busy === p.id || current} onClick={() => void subscribe(p)} className={cn("mt-6 w-full", p.popular ? "btn-primary" : "btn-secondary")}>
                {busy === p.id ? <Loader2 className="h-5 w-5 animate-spin" /> : current ? "Current plan" : p.cta}
              </button>
            </div>
          );
        })}
      </div>
      <section id="faq" className="mx-auto mt-20 max-w-3xl">
        <h2 className="text-center">Frequently Asked Questions</h2>
        <div className="mt-8 divide-y divide-border rounded-xl border border-border bg-surface">
          {faqs.map(([q, a]) => (
            <details key={q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{q}<span className="text-primary transition-transform group-open:rotate-45">+</span></summary>
              <p className="mt-2 text-sm text-text-secondary">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
