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
            <StudentStoreProvider>{children}</StudentStoreProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
