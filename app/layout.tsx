import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { AppChrome } from "@/components/layout/app-chrome";
import { RealtimeRoot } from "@/components/layout/realtime-root";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { LenisProvider } from "@/components/motion/lenis-provider";
import { SentryUserSync } from "@/components/sentry/sentry-user-sync";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Repwise — Personal Training & 1-on-1 Coaching Platform",
  description:
    "Discover elite personal trainers, stream adaptive workout video programs, chat directly with coaches, and book 1-on-1 video sessions.",
};

const THEME_INIT_SCRIPT = `(function(){try{var p=new URLSearchParams(location.search).get("theme");var t=p==="dark"||p==="light"?p:localStorage.getItem("repwise-theme");if(t==="dark"){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${geistMono.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)] overflow-x-clip">
        <ThemeProvider>
          <SentryUserSync />
          <RealtimeRoot>
            <LenisProvider>
              <AppChrome>{children}</AppChrome>
            </LenisProvider>
          </RealtimeRoot>
          <Toaster
            position="bottom-right"
            toastOptions={{
              className:
                "!rounded-2xl !border !border-black/10 !bg-white !text-[#111315] !shadow-xl dark:!border-white/12 dark:!bg-[#171B22] dark:!text-[#F4F6F9]",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
