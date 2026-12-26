"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { AuroraBackdrop } from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-toggle";
import { useKitchenAuth } from "@/lib/auth/auth-context";

export default function KitchenLoginPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useKitchenAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(
        user?.portal_state === "counter" ? "/counter-orders" : "/dashboard"
      );
    }
  }, [isAuthenticated, isLoading, router, user]);

  return (
    <AuroraBackdrop className="min-h-screen bg-canvas text-ink">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          <LoginForm />
        </div>
      </div>
    </AuroraBackdrop>
  );
}
