"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChefHat, Loader2 } from "lucide-react";
import { useKitchenAuth } from "@/lib/auth/auth-context";

export function KitchenAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useKitchenAuth();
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
            <ChefHat className="w-7 h-7 stroke-[2.2]" />
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#C4D3BC]">
            <Loader2 className="w-4 h-4 animate-spin text-[#90A955]" />
            <span>
              {isLoading
                ? "Verifying staff session..."
                : "Redirecting to staff sign in..."}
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
