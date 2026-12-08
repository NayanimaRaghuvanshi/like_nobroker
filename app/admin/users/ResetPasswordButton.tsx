"use client";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { api } from "@/lib/client-api";
import { toast } from "@/components/shared/Toast";

/** Sets a temporary password for a user who forgot theirs; the admin passes it on to them. */
export function ResetPasswordButton({ userId, name }: { userId: string; name: string }) {
  const [loading, setLoading] = useState(false);
  const [temp, setTemp] = useState<string | null>(null);

  async function reset() {
    if (!confirm(`Reset the password for ${name}? Their current password will stop working.`)) return;
    setLoading(true);
    try {
      const r = await api<{ temporaryPassword: string }>(`/api/admin/users/${userId}/reset-password`, { method: "POST" });
      setTemp(r.temporaryPassword);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }

  if (temp) {
    return (
      <span className="text-xs">
        New password: <b className="select-all font-mono text-sm text-text-primary">{temp}</b>
        <span className="block text-text-muted">Share it with the user; they can change it later.</span>
      </span>
    );
  }
  return (
    <button onClick={reset} disabled={loading} className="btn-ghost btn-sm whitespace-nowrap">
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Reset password
    </button>
  );
}
