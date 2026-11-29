import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth/auth-context";
import { KitchenStoreProvider } from "@/lib/kitchen-store";
import { ToastProvider } from "@/components/toast-provider";

export const metadata: Metadata = {
  title: "Verdant Kitchen Ops — Demand-Aware Food & Waste Console",
  description:
    "Kitchen & admin operations console for pre-order demand, prep tracking, token verification, counter orders, and waste reduction.",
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
            <KitchenStoreProvider>{children}</KitchenStoreProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
