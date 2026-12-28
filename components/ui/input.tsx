import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm text-[#111315] placeholder:text-[#767E8C] shadow-xs transition-all focus:border-[#5D940D] focus:outline-none focus:ring-3 focus:ring-[#B8F227]/45 disabled:opacity-50 dark:border-white/12 dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:placeholder:text-[#7B8494] dark:focus:border-[#B8F227]",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "min-h-[104px] w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#111315] placeholder:text-[#767E8C] shadow-xs transition-all focus:border-[#5D940D] focus:outline-none focus:ring-3 focus:ring-[#B8F227]/45 disabled:opacity-50 dark:border-white/12 dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:placeholder:text-[#7B8494] dark:focus:border-[#B8F227]",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
