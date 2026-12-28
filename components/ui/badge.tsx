import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full font-semibold tracking-tight transition-colors",
  {
    variants: {
      variant: {
        volt: "bg-[#B8F227] text-[#111315] px-3 py-1 text-xs",
        limeSoft:
          "bg-[#EDFBD0] text-[#426C07] px-3 py-1 text-xs dark:bg-[#B8F227]/15 dark:text-[#C9FA4C]",
        obsidian:
          "bg-[#141619] text-white px-3 py-1 text-xs dark:bg-white/12 dark:text-white",
        outline:
          "bg-white/90 text-[#111315] border border-black/10 px-3 py-1 text-xs dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:border-white/12",
        subtle:
          "bg-[#ECEFF3] text-[#525866] px-2.5 py-1 text-xs dark:bg-[#1A1F27] dark:text-[#A1AAB8]",
        live:
          "bg-[#111315] text-white px-3 py-1 text-xs dark:bg-white/10 dark:text-white dark:border dark:border-white/12",
      },
    },
    defaultVariants: {
      variant: "subtle",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}
