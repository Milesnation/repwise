"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#09090B] px-4 text-[#FAFAFA]">
        <div className="w-full max-w-md rounded-[28px] border border-white/10 bg-[#111114] p-8 text-center space-y-4">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#B8F227]">
            Repwise · Error Captured
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Something went wrong
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            This unexpected error has been reported to Sentry automatically.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-full bg-[#B8F227] px-6 py-2.5 text-sm font-bold text-[#09090B] transition-opacity hover:opacity-90 cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
