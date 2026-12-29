import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, RefreshCw, XCircle } from "lucide-react";

async function CheckoutCancelContent({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  await connection();
  const { from } = await searchParams;
  const safeFrom =
    from && from.startsWith("/") && !from.startsWith("//") ? from : null;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-16">
      <div className="glass-band w-full rounded-[32px] p-8 text-center">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#FFE4E6] text-[#E11D48] dark:bg-rose-500/15 dark:text-rose-400">
          <XCircle className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#111315] dark:text-white">
          Checkout Cancelled
        </h1>
        <p className="mt-2 text-sm text-[#525866] dark:text-[#A1AAB8]">
          No charge was made. Your selected program or 1-on-1 slot is still
          available whenever you are ready.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {safeFrom ? (
            <Link
              href={safeFrom}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#141619] px-5 text-xs font-bold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#426C07]" />
              Try Again
            </Link>
          ) : (
            <Link
              href="/#programs"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#141619] px-5 text-xs font-bold text-white hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#426C07]" />
              Browse Programs
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-black/10 bg-white px-5 text-xs font-bold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-16">
          <div className="h-64 w-full animate-pulse rounded-[32px] bg-black/8 dark:bg-white/10" />
        </div>
      }
    >
      <CheckoutCancelContent searchParams={searchParams} />
    </Suspense>
  );
}
