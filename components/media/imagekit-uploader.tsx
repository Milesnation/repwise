"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  CheckCircle2,
  Film,
  ImageIcon,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ImageKitUploaderProps {
  kind: "image" | "video";
  currentUrl?: string;
  onUploaded: (url: string, fileName: string) => void;
  label?: string;
}

export function ImageKitUploader({
  kind,
  currentUrl,
  onUploaded,
  label,
}: ImageKitUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadedName, setUploadedName] = useState<string | null>(null);

  function simulateUpload(fileName: string, previewUrl: string) {
    setUploading(true);
    setProgress(12);
    const steps = [34, 61, 86, 100];
    steps.forEach((val, idx) => {
      setTimeout(() => {
        setProgress(val);
        if (val === 100) {
          setUploading(false);
          setUploadedName(fileName);
          onUploaded(previewUrl, fileName);
          toast.success(
            `${kind === "video" ? "Video lesson" : "Cover image"} uploaded to ImageKit CDN (Preview)`
          );
        }
      }, (idx + 1) * 260);
    });
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url =
      kind === "image"
        ? URL.createObjectURL(file)
        : "https://ik.imagekit.io/demo/sample-video.mp4";
    simulateUpload(file.name, url);
  }

  function handleDemoSample() {
    if (kind === "image") {
      simulateUpload("barbell-studio-cover.jpg", "/images/program-strength.jpg");
    } else {
      simulateUpload(
        "lesson-technique-breakdown.mp4",
        "https://ik.imagekit.io/demo/sample-video.mp4"
      );
    }
  }

  return (
    <div className="space-y-2">
      {label && (
        <span className="block text-xs font-bold text-[#111315] dark:text-[#E5E9F0]">
          {label}
        </span>
      )}
      <div
        className={cn(
          "relative rounded-[22px] border-2 border-dashed p-5 transition-all",
          uploading
            ? "border-[#4A7A07] bg-[#F6FDE6] dark:border-[#B8F227] dark:bg-[#B8F227]/10"
            : "border-black/12 bg-[#F8F9FB] hover:border-black/25 dark:border-white/15 dark:bg-[#171B22] dark:hover:border-white/25"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={
            kind === "image"
              ? "image/*"
              : "video/mp4,video/webm,video/quicktime"
          }
          onChange={handleFileChange}
          className="hidden"
        />

        {kind === "image" && currentUrl && !uploading ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative aspect-[16/10] w-40 shrink-0 overflow-hidden rounded-2xl bg-[#EAECEF] dark:bg-[#222832]">
              <Image
                src={currentUrl}
                alt="Program cover preview"
                fill
                sizes="160px"
                className="object-cover"
              />
            </div>
            <div className="flex-1 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#426C07] dark:text-[#B8F227]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Optimized via ImageKit CDN
              </p>
              <p className="text-xs text-[#525866] dark:text-[#A1AAB8]">
                {uploadedName ?? "Studio cover photo attached"}
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-bold text-[#111315] hover:bg-[#F3F5F7] cursor-pointer dark:border-white/12 dark:bg-[#1F252F] dark:text-white dark:hover:bg-[#28303E]"
              >
                Replace Cover Image
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center py-2">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#111315] shadow-xs border border-black/8 dark:bg-[#1F252F] dark:border-white/10">
              {kind === "video" ? (
                <Film className="h-5 w-5 text-[#4A7A07] dark:text-[#B8F227]" />
              ) : (
                <ImageIcon className="h-5 w-5 text-[#4A7A07] dark:text-[#B8F227]" />
              )}
            </span>

            {uploading ? (
              <div className="mt-3 w-full max-w-xs space-y-2">
                <p className="text-xs font-bold text-[#111315] dark:text-white">
                  Uploading to ImageKit...{" "}
                  <span className="font-mono text-[#4A7A07] dark:text-[#B8F227]">
                    {progress}%
                  </span>
                </p>
                <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    style={{ width: `${progress}%` }}
                    className="h-full rounded-full bg-[#9FE61B] dark:bg-[#B8F227] transition-all duration-200"
                  />
                </div>
              </div>
            ) : (
              <>
                <p className="mt-3 text-xs font-bold text-[#111315] dark:text-white">
                  {uploadedName
                    ? `Ready: ${uploadedName}`
                    : kind === "video"
                      ? "Upload HD MP4 / MOV lesson video"
                      : "Upload 16:9 Program Cover Image"}
                </p>
                <p className="mt-1 text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                  Direct ImageKit upload · Adaptive HLS & WebP
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141619] px-4 py-2 text-xs font-bold text-white hover:bg-[#23272D] cursor-pointer dark:bg-[#F4F6F9] dark:text-[#111315]"
                  >
                    <UploadCloud className="h-3.5 w-3.5 text-[#B8F227] dark:text-[#426C07]" />
                    Choose File
                  </button>
                  <button
                    type="button"
                    onClick={handleDemoSample}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-bold text-[#111315] hover:bg-[#F3F5F7] cursor-pointer dark:border-white/12 dark:bg-[#1F252F] dark:text-white dark:hover:bg-[#28303E]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#4A7A07] dark:text-[#B8F227]" />
                    Simulate Sample Upload
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
