"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to Rise light mode" : "Switch to Dark mode"}
      title={isDark ? "Switch to Rise mode" : "Switch to Dark mode"}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/90 text-[#111315] transition-all hover:border-black/20 hover:bg-[#F2F4F7] active:scale-95 cursor-pointer dark:border-white/12 dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:hover:border-white/25 dark:hover:bg-[#222832]",
        className
      )}
    >
      <Sun className="h-4 w-4 hidden dark:block text-[#B8F227]" />
      <Moon className="h-4 w-4 block dark:hidden text-[#111315]" />
    </button>
  );
}
