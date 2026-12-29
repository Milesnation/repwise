"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  DollarSign,
  Eye,
  Film,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { ImageKitUploader } from "@/components/media/imagekit-uploader";
import type {
  LessonItem,
  ProgramCategory,
  ProgramLevel,
  ProgramWithLessons,
} from "@/lib/types";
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

export function ProgramEditor({
  program: initialProgram,
}: {
  program?: ProgramWithLessons;
}) {
  const router = useRouter();
  const [savedProgramId, setSavedProgramId] = useState<string | null>(
    initialProgram?.id ?? null
  );
  const [savedSlug, setSavedSlug] = useState<string | null>(
    initialProgram?.slug ?? null
  );
  const isNew = !savedProgramId;

  const [title, setTitle] = useState(initialProgram?.title ?? "");
  const [tagline, setTagline] = useState(initialProgram?.short_tagline ?? "");
  const [description, setDescription] = useState(
    initialProgram?.description ?? ""
  );
  const [category, setCategory] = useState<ProgramCategory>(
    CATEGORIES.includes(initialProgram?.category as ProgramCategory)
      ? (initialProgram?.category as ProgramCategory)
      : "Strength"
  );
  const [level, setLevel] = useState<ProgramLevel>(
    LEVELS.includes(initialProgram?.level as ProgramLevel)
      ? (initialProgram?.level as ProgramLevel)
      : "Intermediate"
  );
  const [priceDollars, setPriceDollars] = useState(
    initialProgram ? String(Math.round(initialProgram.price_cents / 100)) : "79"
  );
  const [coverUrl, setCoverUrl] = useState(
    initialProgram?.cover_image_url ?? ""
  );
  const [outcomesText, setOutcomesText] = useState(
    initialProgram?.outcomes?.join("\n") ?? ""
  );
  const [equipmentText, setEquipmentText] = useState(
    initialProgram?.equipment?.join(", ") ?? ""
  );
  const [published, setPublished] = useState(initialProgram?.published ?? true);

  const [lessons, setLessons] = useState<LessonItem[]>(
    initialProgram?.lessons ?? []
  );
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonDesc, setNewLessonDesc] = useState("");
  const [newLessonVideo, setNewLessonVideo] = useState("");
  const [newLessonFileId, setNewLessonFileId] = useState<string | null>(null);
  const [newLessonDurationMin, setNewLessonDurationMin] = useState("9");
  const [newLessonPreview, setNewLessonPreview] = useState(
    (initialProgram?.lessons.length ?? 0) === 0
  );

  const [savingProgram, setSavingProgram] = useState(false);
  const [deletingProgram, setDeletingProgram] = useState(false);
  const [mutatingLesson, setMutatingLesson] = useState(false);

  function parseListLines(raw: string): string[] {
    return raw
      .split(/\n+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function parseCommaList(raw: string): string[] {
    return raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  async function handleSaveProgram(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 3) {
      toast.error("Program title must be at least 3 characters.");
      return;
    }

    const parsedDollars = Number(priceDollars);
    if (!Number.isFinite(parsedDollars) || parsedDollars < 0) {
      toast.error("Please enter a valid price.");
      return;
    }
    const priceCents = Math.round(parsedDollars * 100);
    const resolvedCover = coverUrl.trim() || "/images/program-strength.jpg";
    const resolvedDescription =
      description.trim() ||
      "Guided training block built by your Repwise personal trainer.";
    const outcomes = parseListLines(outcomesText);
    const equipment = parseCommaList(equipmentText);

    setSavingProgram(true);
    try {
      if (isNew) {
        const res = await fetch("/api/programs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cleanTitle,
            short_tagline: tagline.trim(),
            description: resolvedDescription,
            category,
            level,
            cover_image_url: resolvedCover,
            price_cents: priceCents,
            published,
            outcomes,
            equipment,
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload?.program?.id) {
          throw new Error(payload?.error || "Could not create program.");
        }

        const createdId = payload.program.id as string;
        const createdSlug = payload.program.slug as string;

        // Persist any lessons queued before saving the new program
        for (const lesson of lessons) {
          await fetch(`/api/programs/${createdId}/lessons`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: lesson.title,
              description: lesson.description,
              video_url: lesson.video_url,
              poster_url: lesson.poster_url || resolvedCover,
              imagekit_file_id: lesson.imagekit_file_id ?? null,
              duration_seconds: lesson.duration_seconds,
              is_preview: lesson.is_preview,
            }),
          });
        }

        setSavedProgramId(createdId);
        setSavedSlug(createdSlug);

        toast.success(
          published
            ? `"${cleanTitle}" published live to the catalog.`
            : `"${cleanTitle}" saved as draft.`
        );
        router.push("/dashboard/trainer");
        router.refresh();
      } else {
        const res = await fetch(`/api/programs/${savedProgramId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cleanTitle,
            short_tagline: tagline.trim(),
            description: resolvedDescription,
            category,
            level,
            cover_image_url: resolvedCover,
            price_cents: priceCents,
            published,
            outcomes,
            equipment,
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload?.error || "Could not save program changes.");
        }

        toast.success(`"${cleanTitle}" saved to Postgres.`);
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingProgram(false);
    }
  }

  async function handleDeleteProgram() {
    if (!savedProgramId) return;
    const confirmed = window.confirm(
      `Delete "${title || "this program"}" and all of its lessons? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingProgram(true);
    try {
      const res = await fetch(`/api/programs/${savedProgramId}`, {
        method: "DELETE",
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload?.error || "Could not delete program.");
      }
      toast.success("Program deleted.");
      router.push("/dashboard/trainer");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
      setDeletingProgram(false);
    }
  }

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = newLessonTitle.trim();
    if (cleanTitle.length < 2) {
      toast.error("Please add a lesson title.");
      return;
    }

    const cleanVideo = newLessonVideo.trim();
    if (
      !cleanVideo ||
      (!cleanVideo.startsWith("http") &&
        !cleanVideo.startsWith("/api/storage/asset/"))
    ) {
      toast.error("Please upload a lesson video (or enter a valid video URL).");
      return;
    }

    const durationMins = Number(newLessonDurationMin);
    const durationSeconds =
      Number.isFinite(durationMins) && durationMins > 0
        ? Math.round(durationMins * 60)
        : 540;

    if (savedProgramId) {
      setMutatingLesson(true);
      try {
        const res = await fetch(`/api/programs/${savedProgramId}/lessons`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cleanTitle,
            description: newLessonDesc.trim(),
            video_url: cleanVideo,
            poster_url: coverUrl || "/images/program-strength.jpg",
            imagekit_file_id: newLessonFileId,
            duration_seconds: durationSeconds,
            is_preview: newLessonPreview,
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload?.lesson) {
          throw new Error(payload?.error || "Could not add lesson.");
        }
        setLessons((prev) => [...prev, payload.lesson as LessonItem]);
        setNewLessonTitle("");
        setNewLessonDesc("");
        setNewLessonVideo("");
        setNewLessonFileId(null);
        setNewLessonPreview(false);
        toast.success(`Added Lesson ${payload.lesson.position}: ${cleanTitle}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to add lesson.");
      } finally {
        setMutatingLesson(false);
      }
      return;
    }

    // Program not created yet — queue locally until user clicks "Publish Program"
    const draftLesson: LessonItem = {
      id: `draft-${crypto.randomUUID()}`,
      program_id: "draft",
      title: cleanTitle,
      description: newLessonDesc.trim(),
      video_url: cleanVideo,
      poster_url: coverUrl || "/images/program-strength.jpg",
      imagekit_file_id: newLessonFileId,
      duration_seconds: durationSeconds,
      position: lessons.length + 1,
      is_preview: newLessonPreview,
    };
    setLessons((prev) => [...prev, draftLesson]);
    setNewLessonTitle("");
    setNewLessonDesc("");
    setNewLessonVideo("");
    setNewLessonFileId(null);
    setNewLessonPreview(false);
    toast.success(`Queued Lesson ${draftLesson.position} (will save with program)`);
  }

  async function moveLesson(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= lessons.length) return;

    const next = [...lessons];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reordered = next.map((item, i) => ({ ...item, position: i + 1 }));
    setLessons(reordered);

    if (savedProgramId) {
      setMutatingLesson(true);
      try {
        const res = await fetch(`/api/programs/${savedProgramId}/lessons`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderedIds: reordered.map((l) => l.id) }),
        });
        if (!res.ok) {
          throw new Error("Could not persist lesson order.");
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Reorder failed.");
      } finally {
        setMutatingLesson(false);
      }
    }
  }

  async function removeLesson(lessonId: string) {
    if (savedProgramId && !lessonId.startsWith("draft-")) {
      setMutatingLesson(true);
      try {
        const res = await fetch(
          `/api/programs/${savedProgramId}/lessons?lessonId=${encodeURIComponent(lessonId)}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          throw new Error("Could not delete lesson.");
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Delete failed.");
        setMutatingLesson(false);
        return;
      } finally {
        setMutatingLesson(false);
      }
    }

    setLessons((prev) =>
      prev
        .filter((l) => l.id !== lessonId)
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
                <span className="text-[#4A7A07] dark:text-[#B8F227]">
                  Workout Program
                </span>
              </>
            ) : (
              <>
                Edit{" "}
                <span className="text-[#4A7A07] dark:text-[#B8F227]">
                  {title || "Program"}
                </span>
              </>
            )}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedSlug && (
            <Link
              href={`/programs/${savedSlug}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 text-xs font-bold text-[#111315] hover:bg-[#F3F5F7] dark:border-white/12 dark:bg-[#1A1F27] dark:text-white dark:hover:bg-[#222832]"
            >
              <Eye className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
              View Live Player
            </Link>
          )}
          {savedProgramId && (
            <button
              type="button"
              disabled={deletingProgram}
              onClick={handleDeleteProgram}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-4 text-xs font-bold text-rose-600 hover:bg-rose-500/15 disabled:opacity-50 cursor-pointer dark:text-rose-400"
            >
              {deletingProgram ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Delete Program
            </button>
          )}
        </div>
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
              <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6370]" />
              <Input
                id="prog-price"
                type="number"
                min={0}
                max={5000}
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
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Outline your training structure, progression cues, and expected results..."
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prog-outcomes"
              className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
            >
              Key Outcomes (one per line)
            </label>
            <Textarea
              id="prog-outcomes"
              rows={3}
              value={outcomesText}
              onChange={(e) => setOutcomesText(e.target.value)}
              placeholder={"Dial in squat & hinge mechanics\nBuild progressive weekly volume"}
            />
          </div>
          <div>
            <label
              htmlFor="prog-equipment"
              className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
            >
              Equipment Needed (comma-separated)
            </label>
            <Input
              id="prog-equipment"
              value={equipmentText}
              onChange={(e) => setEquipmentText(e.target.value)}
              placeholder="Barbell & Rack, Dumbbells, Adjustable Bench"
            />
          </div>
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
              <p className="text-[11px] text-[#5B6370] dark:text-[#A1AAB8]">
                Publishes immediately to visitors via Neon Realtime
              </p>
            </div>
          </button>

          <Button
            type="submit"
            variant="obsidian"
            size="lg"
            disabled={savingProgram}
          >
            {savingProgram ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4 text-[#B8F227] dark:text-[#426C07]" />
            )}
            {isNew ? "Create & Save Program" : "Save Program Changes"}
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
                    {String(lesson.position).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-extrabold text-[#111315] dark:text-white">
                        {lesson.title}
                      </p>
                      {lesson.is_preview && (
                        <Badge variant="volt" className="text-[11px] px-2 py-0.5">
                          Free Preview
                        </Badge>
                      )}
                    </div>
                    <p className="truncate text-xs text-[#525866] dark:text-[#A1AAB8]">
                      {lesson.description || lesson.video_url}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="mr-2 font-mono text-xs font-bold text-[#5B6370] dark:text-[#A1AAB8]">
                    {formatDuration(lesson.duration_seconds)}
                  </span>
                  <button
                    type="button"
                    onClick={() => moveLesson(idx, -1)}
                    disabled={idx === 0 || mutatingLesson}
                    aria-label="Move lesson up"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white border border-black/8 text-[#111315] disabled:opacity-30 cursor-pointer dark:bg-[#1F252F] dark:border-white/10 dark:text-white"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLesson(idx, 1)}
                    disabled={idx === lessons.length - 1 || mutatingLesson}
                    aria-label="Move lesson down"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white border border-black/8 text-[#111315] disabled:opacity-30 cursor-pointer dark:bg-[#1F252F] dark:border-white/10 dark:text-white"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLesson(lesson.id)}
                    disabled={mutatingLesson}
                    aria-label="Delete lesson"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white border border-black/8 text-[#E11D48] hover:bg-[#FFE4E6] disabled:opacity-30 cursor-pointer dark:bg-[#1F252F] dark:border-white/10 dark:hover:bg-rose-500/20"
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

          <div className="grid gap-4 sm:grid-cols-3">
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
                placeholder="e.g. Pause Bench Press Variations"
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
            <div>
              <label
                htmlFor="les-duration"
                className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
              >
                Duration (minutes)
              </label>
              <Input
                id="les-duration"
                type="number"
                min={1}
                max={180}
                value={newLessonDurationMin}
                onChange={(e) => setNewLessonDurationMin(e.target.value)}
              />
            </div>
          </div>

          <ImageKitUploader
            kind="video"
            onUploaded={(url, _name, fileId) => {
              setNewLessonVideo(url);
              setNewLessonFileId(fileId ?? null);
            }}
          />

          <div>
            <label
              htmlFor="les-video-url"
              className="mb-1.5 block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]"
            >
              Video URL (auto-filled after ImageKit upload)
            </label>
            <Input
              id="les-video-url"
              type="url"
              value={newLessonVideo}
              onChange={(e) => setNewLessonVideo(e.target.value)}
              placeholder="https://ik.imagekit.io/..."
            />
          </div>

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
                    ? "border-[#4A7A07] bg-[#B8F227] text-[#111315]"
                    : "border-black/20 bg-white text-transparent dark:border-white/25 dark:bg-transparent"
                )}
              >
                <Check className="h-3.5 w-3.5" />
              </span>
              Unlock as Free Preview lesson for visitors
            </button>

            <Button
              type="submit"
              variant="volt"
              size="md"
              disabled={mutatingLesson}
            >
              {mutatingLesson ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add Lesson to Playlist
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
