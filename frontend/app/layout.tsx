import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth/auth-context";
import { StudentStoreProvider } from "@/lib/student-store";
import { ToastProvider } from "@/components/toast-provider";

export const metadata: Metadata = {
  title: "Saffron Table — Demand-Aware Campus Dining",
  description:
    "Pre-order campus meals, skip pickup queues with instant QR passes, and eliminate kitchen food waste.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full bg-[#0F0D0B] text-[#FAF6F0] font-sans flex flex-col">
        <ToastProvider>
          <AuthProvider>
            <StudentStoreProvider>{children}</StudentStoreProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
