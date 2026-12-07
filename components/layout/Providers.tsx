"use client";
import { useEffect } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { AuthModal } from "@/components/auth/AuthModal";
import { Toaster } from "@/components/shared/Toast";
import { ScrollToTop } from "@/components/shared/ScrollToTop";

export function Providers({ children }: { children: React.ReactNode }) {
  const load = useAuthStore((s) => s.load);
  useEffect(() => { void load(); }, [load]);
  return (
    <>
      {children}
      <AuthModal />
      <Toaster />
      <ScrollToTop />
    </>
  );
}
