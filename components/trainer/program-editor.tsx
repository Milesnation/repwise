"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  DollarSign,
  Eye,
  Film,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { ImageKitUploader } from "@/components/media/imagekit-uploader";
import {
  TRAINERS,
  type Lesson,
  type Program,
  type ProgramCategory,
  type ProgramLevel,
} from "@/lib/mock-data";
import {
  savePrototypeProgram,
  usePrototypeStore,
} from "@/lib/prototype-store";
import { cn, formatDuration } from "@/lib/utils";

const CATEGORIES: ProgramCategory[] = [
  "Strength",
  "Mobility",
  "Conditioning",
  "HIIT",
];

const LEVELS: ProgramLevel[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "All Levels",
];

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "new-program"
  );
}

export function ProgramEditor({
  programId: requestedProgramId,
  program: initialProgram,
}: {
  programId?: string;
  program?: Program;
}) {
  const router = useRouter();
  const store = usePrototypeStore();
  const program = requestedProgramId
    ? store.programs.find((p) => p.id === requestedProgramId) ?? initialProgram
    : initialProgram
      ? store.programs.find((p) => p.id === initialProgram.id) ?? initialProgram
      : undefined;
  const isNew = !program;
  const idCounterRef = useRef(100);

  const [title, setTitle] = useState(program?.title ?? "");
  const [tagline, setTagline] = useState(program?.short_tagline ?? "");
  const [description, setDescription] = useState(program?.description ?? "");
  const [category, setCategory] = useState<ProgramCategory>(
    program?.category ?? "Strength"
  );
  const [level, setLevel] = useState<ProgramLevel>(
    program?.level ?? "Intermediate"
  );
  const [priceDollars, setPriceDollars] = useState(
    program ? String(program.price_cents / 100) : "79"
  );
  const [coverUrl, setCoverUrl] = useState(program?.cover_image_url ?? "");
  const [published, setPublished] = useState(program?.published ?? true);

  const [lessons, setLessons] = useState<Lesson[]>(program?.lessons ?? []);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonDesc, setNewLessonDesc] = useState("");
  const [newLessonVideo, setNewLessonVideo] = useState("");
  const [newLessonPreview, setNewLessonPreview] = useState(
    lessons.length === 0
  );

  function handleSaveProgram(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      toast.error("Please enter a program title.");
      return;
    }

    const parsedDollars = Number(priceDollars);
    const priceCents = Number.isFinite(parsedDollars) && parsedDollars > 0
      ? Math.round(parsedDollars * 100)
      : 7900;

    idCounterRef.current += 1;
    const programId =
      program?.id ?? `prog-${slugify(cleanTitle)}-${idCounterRef.current}`;
    const programSlug = program?.slug ?? slugify(cleanTitle);
    const resolvedCover = coverUrl || "/images/program-strength.jpg";

    const updatedProgram: Program = {
      id: programId,
      trainer_id: program?.trainer_id ?? TRAINERS[0].id,
      slug: programSlug,
      title: cleanTitle,
      short_tagline:
        tagline.trim() || "Structured coaching program with HD video lessons.",
      description:
        description.trim() ||
        "Guided training block built by your Repwise personal trainer.",
      category,
      level,
      cover_image_url: resolvedCover,
      price_cents: priceCents,
      published,
      enrolled_count: program?.enrolled_count ?? 0,
      outcomes: program?.outcomes ?? [
        "Build consistent weekly training mechanics",
        "Follow progressive video cues at your own pace",
      ],
      equipment: program?.equipment ?? ["Standard Gym Equipment"],
      created_at: program?.created_at ?? "2026-12-28T12:00:00Z",
      lessons: lessons.map((lesson, idx) => ({
        ...lesson,
        program_id: programId,
        position: idx + 1,
      })),
    };

    const result = savePrototypeProgram(updatedProgram);
    if (!result.ok) {
      toast.error(`Could not save program: ${result.error}`);
      return;
    }

    toast.success(
      isNew
        ? published
          ? `"${cleanTitle}" saved and published to the catalog.`
          : `"${cleanTitle}" saved as a draft.`
        : `"${cleanTitle}" changes saved.`
    );
    router.push("/dashboard/trainer");
  }

  function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!newLessonTitle.trim()) {
      toast.error("Please add a lesson title.");
      return;
    }
    idCounterRef.current += 1;
    const created: Lesson = {
      id: `les-new-${idCounterRef.current}`,
      program_id: program?.id ?? "draft",
      title: newLessonTitle.trim(),
      description:
        newLessonDesc.trim() ||
        "Technique breakdown and guided sets with coach cues.",
      video_url:
        newLessonVideo || "https://ik.imagekit.io/demo/sample-video.mp4",
      poster_url: coverUrl || "/images/program-strength.jpg",
      duration_seconds: 540,
      position: lessons.length + 1,
      is_preview: newLessonPreview,
    };
    setLessons((prev) => [...prev, created]);
    setNewLessonTitle("");
    setNewLessonDesc("");
    setNewLessonVideo("");
    setNewLessonPreview(false);
    toast.success(`Added Lesson ${created.position}: ${created.title}`);
  }

  function moveLesson(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= lessons.length) return;
    setLessons((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((item, i) => ({ ...item, position: i + 1 }));
    });
  }

  function removeLesson(id: string) {
    setLessons((prev) =>
      prev
        .filter((l) => l.id !== id)
        .map((item, i) => ({ ...item, position: i + 1 }))
    );
    toast.info("Lesson removed");
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard/trainer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525866] hover:text-[#111315] dark:text-[#A1AAB8] dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Trainer Studio
          </Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-[#111315] dark:text-white">
            {isNew ? (
              <>
                Create{" "}
                <span className="text-[#5D940D] dark:text-[#B8F227]">
                  Workout Program
                </span>
              </>
            ) : (
              <>
                Edit{" "}
                <span className="text-[#5D940D] dark:text-[#B8F227]">
                  {program.title}
                </span>
              </>
            )}
          </h1>
        </div>

        {program && (
          <Link
            href={`/programs/${program.slug}`}
            className="inline-flex h-10 items-center gap-1.5 self-start rounded-full border border-black/10 bg-white px-4 text-xs font-bold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
          >
            <Eye className="h-3.5 w-3.5 text-[#5D940D] dark:text-[#B8F227]" />
            View Live Player
          </Link>
        )}
      </div>

      {/* Program Metadata Form */}
      <form
        onSubmit={handleSaveProgram}
        className="glass-band rounded-[30px] p-6 sm:p-8 space-y-6"
      >
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="prog-title"
              className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
            >
              Program Title
            </label>
            <Input
              id="prog-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Explosive Kettlebell Conditioning"
            />
          </div>
          <div>
            <label
              htmlFor="prog-price"
              className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
            >
              One-Time Price (USD)
            </label>
            <div className="relative">
              <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8C]" />
              <Input
                id="prog-price"
                type="number"
                min={9}
                max={999}
                required
                value={priceDollars}
                onChange={(e) => setPriceDollars(e.target.value)}
                className="pl-8 font-mono font-bold"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="prog-tagline"
            className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
          >
            Short Card Tagline
          </label>
          <Input
            id="prog-tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="One crisp sentence explaining who this program is for."
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <span className="mb-2 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]">
              Category
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    category === c
                      ? "bg-[#141619] text-white dark:bg-[#B8F227] dark:text-[#111315]"
                      : "bg-white border border-black/10 text-[#525866] dark:bg-[#1A1F27] dark:border-white/10 dark:text-[#A1AAB8]"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]">
              Experience Level
            </span>
            <div className="flex flex-wrap gap-2">
              {LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevel(lv)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    level === lv
                      ? "bg-[#B8F227] text-[#111315]"
                      : "bg-white border border-black/10 text-[#525866] dark:bg-[#1A1F27] dark:border-white/10 dark:text-[#A1AAB8]"
                  )}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="prog-desc"
            className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
          >
            Full Program Overview
          </label>
          <Textarea
            id="prog-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Outline your training structure, progression cues, and expected results..."
          />
        </div>

        <ImageKitUploader
          kind="image"
          label="Program Cover Artwork (ImageKit CDN)"
          currentUrl={coverUrl}
          onUploaded={(url) => setCoverUrl(url)}
        />

        <div className="flex flex-col gap-4 border-t border-black/[0.06] pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setPublished((p) => !p)}
            className="inline-flex items-center gap-3 text-left cursor-pointer"
          >
            <span
              className={cn(
                "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                published ? "bg-[#9FE61B]" : "bg-[#D1D5DB] dark:bg-white/20"
              )}
            >
              <span
                className={cn(
                  "inline-block h-4 w-4 transform rounded-full bg-[#141619] transition-transform",
                  published ? "translate-x-6" : "translate-x-1"
                )}
              />
            </span>
            <div>
              <p className="text-xs font-bold text-[#111315] dark:text-white">
                {published ? "Published Live to Marketplace" : "Saved as Draft"}
              </p>
              <p className="text-[11px] text-[#767E8C] dark:text-[#A1AAB8]">
                Publishes immediately to visitors via Neon Realtime
              </p>
            </div>
          </button>

          <Button type="submit" variant="obsidian" size="lg">
            <Save className="h-4 w-4 text-[#B8F227] dark:text-[#426C07]" />
            {isNew ? "Publish Program" : "Save Program Changes"}
          </Button>
        </div>
      </form>

      {/* Video Lessons Manager */}
      <div className="card-elevated rounded-[30px] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#111315] dark:text-white">
              Video Lessons ({lessons.length})
            </h2>
            <p className="text-xs text-[#525866] dark:text-[#A1AAB8]">
              Flat ordered playlist. Upload MP4/MOV clips directly to ImageKit.
            </p>
          </div>
          <Badge variant="limeSoft">
            <Film className="h-3.5 w-3.5" />
            ImageKit Adaptive
          </Badge>
        </div>

        {/* Ordered Lesson Rows */}
        {lessons.length > 0 && (
          <div className="space-y-2.5">
            {lessons.map((lesson, idx) => (
              <div
                key={lesson.id}
                className="flex flex-col gap-3 rounded-2xl border border-black/[0.06] bg-[#F8F9FB] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08] dark:bg-[#171B22]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#141619] font-mono text-xs font-bold text-[#B8F227] dark:bg-[#B8F227] dark:text-[#111315]">
                    0{lesson.position}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-extrabold text-[#111315] dark:text-white">
                        {lesson.title}
                      </p>
                      {lesson.is_preview && (
                        <Badge variant="volt" className="text-[10px] px-2 py-0.5">
                          Free Preview
                        </Badge>
                      )}
                    </div>
                    <p className="truncate text-xs text-[#525866] dark:text-[#A1AAB8]">
                      {lesson.description}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="mr-2 font-mono text-xs font-bold text-[#767E8C] dark:text-[#A1AAB8]">
                    {formatDuration(lesson.duration_seconds)}
                  </span>
                  <button
                    type="button"
                    onClick={() => moveLesson(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move lesson up"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white border border-black/8 text-[#111315] disabled:opacity-30 cursor-pointer dark:bg-[#1F252F] dark:border-white/10 dark:text-white"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLesson(idx, 1)}
                    disabled={idx === lessons.length - 1}
                    aria-label="Move lesson down"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white border border-black/8 text-[#111315] disabled:opacity-30 cursor-pointer dark:bg-[#1F252F] dark:border-white/10 dark:text-white"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLesson(lesson.id)}
                    aria-label="Delete lesson"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white border border-black/8 text-[#E11D48] hover:bg-[#FFE4E6] cursor-pointer dark:bg-[#1F252F] dark:border-white/10 dark:hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add New Lesson Panel */}
        <form
          onSubmit={handleAddLesson}
          className="rounded-[24px] border border-black/[0.08] bg-white p-5 space-y-4 dark:border-white/[0.08] dark:bg-[#171B22]"
        >
          <p className="text-sm font-extrabold text-[#111315] dark:text-white">
            Add New Video Lesson
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="les-title"
                className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
              >
                Lesson Title
              </label>
              <Input
                id="les-title"
                value={newLessonTitle}
                onChange={(e) => setNewLessonTitle(e.target.value)}
                placeholder="e.g. Lesson 6: Pause Bench Press Variations"
              />
            </div>
            <div>
              <label
                htmlFor="les-desc"
                className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
              >
                Coaching Cues / Summary
              </label>
              <Input
                id="les-desc"
                value={newLessonDesc}
                onChange={(e) => setNewLessonDesc(e.target.value)}
                placeholder="Key technique focus for this video"
              />
            </div>
          </div>

          <ImageKitUploader
            kind="video"
            onUploaded={(url) => setNewLessonVideo(url)}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setNewLessonPreview((v) => !v)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#525866] cursor-pointer dark:text-[#A1AAB8]"
            >
              <span
                className={cn(
                  "inline-flex h-5 w-5 items-center justify-center rounded-md border",
                  newLessonPreview
                    ? "border-[#5D940D] bg-[#B8F227] text-[#111315]"
                    : "border-black/20 bg-white text-transparent dark:border-white/25 dark:bg-transparent"
                )}
              >
                <Check className="h-3.5 w-3.5" />
              </span>
              Unlock as Free Preview lesson for visitors
            </button>

            <Button type="submit" variant="volt" size="md">
              <Plus className="h-4 w-4" />
              Add Lesson to Playlist
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
