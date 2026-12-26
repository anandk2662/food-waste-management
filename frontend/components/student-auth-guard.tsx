"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Flame, Loader2 } from "lucide-react";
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
        <div className="fixed inset-0 z-50 bg-[#0F0D0B] text-[#FAF6F0] flex flex-col items-center justify-center gap-4 p-6">
          <div className="w-14 h-14 rounded-2xl bg-[#F97316] text-[#0F0D0B] flex items-center justify-center shadow-lg shadow-[#F97316]/25">
            <Flame className="w-7 h-7 stroke-[2.3]" />
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#B8AFA6]">
            <Loader2 className="w-4 h-4 animate-spin text-[#F97316]" />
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
