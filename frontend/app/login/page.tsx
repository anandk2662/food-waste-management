"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { AuroraBackdrop } from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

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
