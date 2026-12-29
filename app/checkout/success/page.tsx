import { Suspense } from "react";
import { connection } from "next/server";
import { CheckoutSuccessContent } from "@/components/checkout/checkout-success-content";
import { fulfillCheckoutSession } from "@/lib/stripe/fulfill";

async function CheckoutSuccessLoader({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  await connection();
  const { session_id } = await searchParams;

  if (!session_id) {
    return (
      <CheckoutSuccessContent
        result={null}
        errorMessage="No Stripe checkout session ID was provided."
      />
    );
  }

  let result: Awaited<ReturnType<typeof fulfillCheckoutSession>> | null = null;
  let errorMessage: string | null = null;

  try {
    result = await fulfillCheckoutSession(session_id);
  } catch (err) {
    errorMessage =
      err instanceof Error
        ? err.message
        : "We could not verify your Stripe checkout session.";
  }

  return <CheckoutSuccessContent result={result} errorMessage={errorMessage} />;
}

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-20">
          <div className="h-72 w-full animate-pulse rounded-[34px] bg-black/5 dark:bg-white/5" />
        </div>
      }
    >
      <CheckoutSuccessLoader searchParams={searchParams} />
    </Suspense>
  );
}
