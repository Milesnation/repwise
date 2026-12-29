"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./navbar";
import { Footer } from "./footer";

function NavbarGate() {
  const pathname = usePathname();
  if (pathname.startsWith("/calls/")) return null;
  return <Navbar />;
}

function FooterGate() {
  const pathname = usePathname();
  if (
    pathname.startsWith("/calls/") ||
    pathname.startsWith("/auth/") ||
    pathname === "/onboarding"
  ) {
    return null;
  }
  return <Footer />;
}

export function AppChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="fixed left-4 top-4 z-50 -translate-y-24 rounded-full bg-[#141619] px-4 py-2 text-xs font-semibold text-white transition-transform duration-150 focus:translate-y-0 dark:bg-[#B8F227] dark:text-[#111315]"
      >
        Skip to main content
      </a>
      <Suspense fallback={<div className="h-[72px]" />}>
        <NavbarGate />
      </Suspense>
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col focus:outline-none">
        {children}
      </main>
      <Suspense fallback={null}>
        <FooterGate />
      </Suspense>
    </>
  );
}
