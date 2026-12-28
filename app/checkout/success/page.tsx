import { Suspense } from "react";
import { CheckoutSuccessContent } from "@/components/checkout/checkout-success-content";

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-20">
          <div className="h-72 w-full animate-pulse rounded-[34px] bg-white/70" />
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
