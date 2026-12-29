"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Menu,
  MessageSquare,
  LayoutDashboard,
  Dumbbell,
  X,
} from "lucide-react";
import { BrandMark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Explore" },
  { href: "/#programs", label: "Programs" },
  { href: "/trainers", label: "Trainers" },
  { href: "/messages", label: "Messages" },
  { href: "/dashboard/client", label: "Client" },
  { href: "/dashboard/trainer", label: "Trainer Studio" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <header className="sticky top-0 z-40 w-full px-4 pt-3 pb-2">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full bg-white/82 pl-2.5 pr-3 py-2 backdrop-blur-xl border border-white/95 shadow-[0_12px_36px_-14px_rgba(17,19,21,0.1)] dark:bg-[#12151B]/82 dark:border-white/10 dark:shadow-[0_16px_40px_-14px_rgba(0,0,0,0.65)]">
        {/* Left brand */}
        <Link
          href="/"
          className="rounded-full transition-opacity hover:opacity-85"
        >
          <BrandMark />
        </Link>

        {/* Center pill nav */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-1 rounded-full bg-[#F2F4F7] p-1 dark:bg-[#1A1F27]"
        >
          {NAV_LINKS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200",
                  active
                    ? "bg-white text-[#111315] shadow-xs dark:bg-[#262D38] dark:text-white"
                    : "text-[#4A515D] hover:text-[#111315] dark:text-[#A6AFBE] dark:hover:text-white"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="hidden md:flex items-center gap-2 pr-1">
          <ThemeToggle />
          <Link
            href="/auth/sign-in"
            className="rounded-full px-3.5 py-2 text-[13px] font-semibold text-[#4A515D] transition-colors hover:text-[#111315] dark:text-[#A6AFBE] dark:hover:text-white"
          >
            Sign In
          </Link>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141619] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_18px_-6px_rgba(17,19,21,0.45)] transition-all hover:bg-[#23272D] active:scale-[0.98] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
          >
            Get Started
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle className="md:hidden" />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F4F7] text-[#111315] dark:bg-[#1A1F27] dark:text-white cursor-pointer"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="mx-auto mt-2 max-w-6xl rounded-3xl glass-band p-4 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition-colors",
                    active
                      ? "bg-[#141619] text-white dark:bg-[#F4F6F9] dark:text-[#111315]"
                      : "text-[#111315] hover:bg-black/[0.04] dark:text-[#F4F6F9] dark:hover:bg-white/[0.06]"
                  )}
                >
                  <span>{item.label}</span>
                  {item.href === "/messages" && (
                    <MessageSquare className="h-4 w-4 opacity-60" aria-hidden="true" />
                  )}
                  {item.href.startsWith("/dashboard") && (
                    <LayoutDashboard className="h-4 w-4 opacity-60" aria-hidden="true" />
                  )}
                  {item.href === "/" && (
                    <Dumbbell className="h-4 w-4 opacity-60" aria-hidden="true" />
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-black/8 pt-3 dark:border-white/10">
            <Link
              href="/auth/sign-in"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center rounded-full border border-black/10 bg-white py-2.5 text-sm font-semibold text-[#111315] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/onboarding"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-full bg-[#141619] py-2.5 text-sm font-semibold text-white dark:bg-[#F4F6F9] dark:text-[#111315]"
            >
              Get Started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
