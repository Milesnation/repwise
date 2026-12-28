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
      <Suspense fallback={<div className="h-[72px]" />}>
        <NavbarGate />
      </Suspense>
      <main className="flex-1 flex flex-col">{children}</main>
      <Suspense fallback={null}>
        <FooterGate />
      </Suspense>
    </>
  );
}
