import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-all duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D940D]/50 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#090B0E] active:scale-[0.98]",
  {
    variants: {
      variant: {
        obsidian:
          "bg-[#141619] text-white shadow-[0_8px_20px_-6px_rgba(17,19,21,0.45)] hover:bg-[#22262C] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white",
        volt:
          "bg-[#B8F227] text-[#111315] shadow-[0_8px_20px_-8px_rgba(116,178,16,0.5)] hover:bg-[#A8E318]",
        outline:
          "bg-white text-[#111315] border border-black/10 shadow-xs hover:bg-[#F7F8FA] hover:border-black/20 dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:border-white/12 dark:hover:bg-[#222832]",
        subtle:
          "bg-[#EAECEF] text-[#111315] hover:bg-[#DFE3E8] dark:bg-[#1A1F27] dark:text-[#F4F6F9] dark:hover:bg-[#242B36]",
        ghost:
          "bg-transparent text-[#525866] hover:text-[#111315] hover:bg-black/[0.05] dark:text-[#A1AAB8] dark:hover:text-white dark:hover:bg-white/[0.06]",
        danger:
          "bg-[#E11D48] text-white hover:bg-[#BE123C]",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-6 text-sm",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "obsidian",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

export { buttonVariants };
