import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MapPin, MessageSquare } from "lucide-react";
import { BookingWidget } from "@/components/bookings/booking-widget";
import { TRAINERS, getProgramsByTrainer, getTrainerById } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";

export function generateStaticParams() {
  return TRAINERS.map((t) => ({ id: t.id }));
}

export default async function TrainerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trainer = getTrainerById(id);

  if (!trainer) {
    notFound();
  }

  const trainerPrograms = getProgramsByTrainer(trainer.id);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link
        href="/#trainers"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#767E8C] transition-colors hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Trainers
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 space-y-8">
          <div className="glass-band rounded-[30px] p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[22px] border border-white bg-[#EAECEF] shadow-sm sm:h-32 sm:w-32 dark:border-white/12 dark:bg-[#1A1F27]">
                <Image
                  src={trainer.avatar_url}
                  alt={trainer.display_name}
                  fill
                  sizes="128px"
                  className="object-cover object-top"
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#5D940D] dark:text-[#B8F227]">
                  {trainer.specialty}
                </p>
                <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
                  {trainer.display_name}
                </h1>
                <p className="flex items-center gap-1.5 text-xs text-[#767E8C] dark:text-[#A1AAB8]">
                  <MapPin className="h-3.5 w-3.5" />
                  {trainer.location} · {trainer.clients_coached}+ athletes
                </p>

                <div className="pt-1.5">
                  <Link
                    href={`/messages?trainer=${trainer.id}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#141619] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#23272D] dark:bg-[#F4F6F9] dark:text-[#111315] dark:hover:bg-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#426C07]" />
                    Message Coach
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-7 border-t border-black/[0.06] pt-6 space-y-4 dark:border-white/[0.08]">
              <p className="text-sm leading-relaxed text-[#2C313A] dark:text-[#D5DCE6]">
                {trainer.bio}
              </p>
              <p className="text-xs font-medium text-[#767E8C] dark:text-[#7B8494]">
                {trainer.credentials.join(" · ")}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-extrabold tracking-[-0.025em] text-[#111315] dark:text-white">
              Programs by{" "}
              <span className="text-[#5D940D] dark:text-[#B8F227]">
                {trainer.display_name.split(" ")[0]}
              </span>
            </h2>

            <div className="grid gap-4">
              {trainerPrograms.map((program) => (
                <Link
                  key={program.id}
                  href={`/programs/${program.slug}`}
                  className="card-elevated group flex flex-col gap-4 overflow-hidden rounded-[22px] p-3.5 transition-all hover:-translate-y-0.5 sm:flex-row sm:items-center"
                >
                  <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] sm:w-44 dark:bg-[#1A1F27]">
                    <Image
                      src={program.cover_image_url}
                      alt={program.title}
                      fill
                      sizes="180px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  <div className="flex flex-1 items-center justify-between gap-4 px-1">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#5D940D] dark:text-[#B8F227]">
                        {program.category} · {program.level}
                      </p>
                      <h3 className="mt-1 truncate text-base font-bold text-[#111315] group-hover:text-[#5D940D] transition-colors dark:text-white dark:group-hover:text-[#B8F227]">
                        {program.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#767E8C] dark:text-[#A1AAB8]">
                        {program.lessons.length} video lessons
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-mono text-sm font-extrabold tabular-nums text-[#111315] dark:text-white">
                        {formatCurrency(program.price_cents)}
                      </span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F7] text-[#111315] group-hover:bg-[#141619] group-hover:text-[#B8F227] transition-colors dark:bg-[#222832] dark:text-white dark:group-hover:bg-[#B8F227] dark:group-hover:text-[#111315]">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <BookingWidget trainer={trainer} />
        </div>
      </div>
    </div>
  );
}
