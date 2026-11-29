"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Leaf, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";

export function StudentAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const blocked = isLoading || !isAuthenticated;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <>
      {blocked && (
        <div className="fixed inset-0 z-50 bg-[#0D1B0E] text-[#F4F7EF] flex flex-col items-center justify-center gap-4 p-6">
          <div className="w-14 h-14 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center shadow-lg">
            <Leaf className="w-7 h-7 stroke-[2.3]" />
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#C4D3BC]">
            <Loader2 className="w-4 h-4 animate-spin text-[#90A955]" />
            <span>
              {isLoading
                ? "Verifying campus session..."
                : "Redirecting to sign in..."}
            </span>
          </div>
        </div>
      )}
      <div className={blocked ? "hidden" : "contents"} aria-hidden={blocked}>
        {children}
      </div>
    </>
  );
}
