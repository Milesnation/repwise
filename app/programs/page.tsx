import { Suspense } from "react";
import { LiveCatalogServer } from "@/components/marketplace/live-catalog-server";

export default function ProgramsPage() {
  return (
    <Suspense
      fallback={
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:py-24">
          <div className="h-10 w-64 animate-pulse rounded-full bg-black/8 dark:bg-white/10" />
          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="aspect-[16/10] w-full animate-pulse rounded-2xl bg-black/5 dark:bg-white/5"
              />
            ))}
          </div>
        </section>
      }
    >
      <LiveCatalogServer />
    </Suspense>
  );
}
