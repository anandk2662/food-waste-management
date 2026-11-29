import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth/auth-context";
import { StudentStoreProvider } from "@/lib/student-store";
import { ToastProvider } from "@/components/toast-provider";

export const metadata: Metadata = {
  title: "Verdant Canteen — Demand-Aware Campus Dining",
  description:
    "Pre-order campus meals, skip pickup queues with instant QR tokens, and help cut food waste.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full bg-[#0D1B0E] text-[#F4F7EF] font-sans flex flex-col">
        <ToastProvider>
          <AuthProvider>
            <StudentStoreProvider>{children}</StudentStoreProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
