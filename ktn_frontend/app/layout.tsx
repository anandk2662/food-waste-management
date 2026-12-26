import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth/auth-context";
import { KitchenStoreProvider } from "@/lib/kitchen-store";
import { ToastProvider } from "@/components/toast-provider";

export const metadata: Metadata = {
  title: "Saffron Ops — Kitchen Demand & Waste Console",
  description:
    "Kitchen & admin operations console for confirmed demand, batch prep, QR token redemption, counter POS, and waste tracking.",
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
            <KitchenStoreProvider>{children}</KitchenStoreProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
