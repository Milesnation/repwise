"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "./brand-mark";

export function Footer() {
  const [email, setEmail] = useState("");

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success("Subscribed to Repwise updates.");
    setEmail("");
  }

  return (
    <footer className="mt-20 border-t border-black/[0.06] bg-white/75 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#12151B]/80">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-4 space-y-2.5">
            <BrandMark />
            <p className="text-xs leading-relaxed text-[#767E8C] dark:text-[#A1AAB8]">
              Stronger Today. Coached Smarter.
            </p>
          </div>

          <div className="md:col-span-4 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[#525866] dark:text-[#A1AAB8]">
            <Link href="/" className="hover:text-[#111315] dark:hover:text-white">
              Explore
            </Link>
            <Link href="/#programs" className="hover:text-[#111315] dark:hover:text-white">
              Programs
            </Link>
            <Link href="/#trainers" className="hover:text-[#111315] dark:hover:text-white">
              Trainers
            </Link>
            <Link href="/messages" className="hover:text-[#111315] dark:hover:text-white">
              Messages
            </Link>
            <Link href="/dashboard/client" className="hover:text-[#111315] dark:hover:text-white">
              Client
            </Link>
            <Link href="/dashboard/trainer" className="hover:text-[#111315] dark:hover:text-white">
              Trainer Studio
            </Link>
          </div>

          <div className="md:col-span-4">
            <form
              onSubmit={handleSubscribe}
              className="flex items-center gap-2 rounded-full border border-black/10 bg-white p-1.5 dark:border-white/12 dark:bg-[#1A1F27]"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Email address"
                className="w-full bg-transparent pl-3.5 text-xs text-[#111315] placeholder:text-[#767E8C] focus:outline-none dark:text-white dark:placeholder:text-[#7B8494]"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#B8F227] text-[#111315] transition-transform hover:scale-105 cursor-pointer"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-black/[0.05] pt-5 text-[11px] text-[#767E8C] dark:border-white/[0.08] dark:text-[#7B8494]">
          <p>© 2026 Repwise</p>
          <div className="flex items-center gap-4">
            <Link href="/auth/sign-in" className="hover:text-[#111315] dark:hover:text-white">
              Sign In
            </Link>
            <Link href="/onboarding" className="hover:text-[#111315] dark:hover:text-white">
              Become a Coach
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
