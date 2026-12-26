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

const THEME_INIT_SCRIPT = `(function(){try{if(localStorage.getItem('saffron-theme')==='light'){document.documentElement.classList.add('light');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-canvas text-ink font-sans flex flex-col">
        <ToastProvider>
          <AuthProvider>
            <KitchenStoreProvider>{children}</KitchenStoreProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
