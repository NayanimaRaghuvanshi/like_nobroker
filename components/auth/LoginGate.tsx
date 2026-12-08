"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";

/** Shown by protected server pages when there is no session; refreshes the page after login. */
export function LoginGate({ title = "Login required", message = "Log in or create a free account to continue." }: { title?: string; message?: string }) {
  const router = useRouter();
  const { user, openAuth } = useAuthStore();
  useEffect(() => { if (user) router.refresh(); }, [user, router]);
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-light"><Lock className="h-7 w-7 text-primary" /></div>
      <h1 className="mt-4 text-2xl lg:text-3xl">{title}</h1>
      <p className="mt-2 text-text-secondary">{message}</p>
      <button onClick={() => openAuth(() => router.refresh())} className="btn-primary mt-6">Login / Signup</button>
    </div>
  );
}
