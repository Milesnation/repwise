"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { upload } from "@imagekit/next";
import {
  CheckCircle2,
  Film,
  ImageIcon,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ImageKitUploaderProps {
  kind: "image" | "video";
  currentUrl?: string;
  onUploaded: (url: string, fileName: string, fileId?: string) => void;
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

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setProgress(5);

    try {
      const folder = kind === "video" ? "/repwise/lessons" : "/repwise/covers";
      let uploadedUrl: string | undefined;
      let uploadedFileName: string | undefined;
      let uploadedFileId: string | undefined;

      // Try ImageKit CDN first; gracefully fall back to Neon Object Storage if ImageKit rejects
      try {
        const authRes = await fetch("/api/imagekit/auth");
        const authParams = await authRes.json().catch(() => ({}));

        if (authRes.ok && authParams?.signature && authParams?.publicKey) {
          const result = await upload({
            file,
            fileName: `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]+/g, "-")}`,
            folder,
            publicKey: authParams.publicKey,
            token: authParams.token,
            expire: authParams.expire,
            signature: authParams.signature,
            onProgress: (evt) => {
              if (evt.total > 0) {
                setProgress(
                  Math.min(99, Math.round((evt.loaded / evt.total) * 100))
                );
              }
            },
          });
          if (result.url) {
            uploadedUrl = result.url;
            uploadedFileName = result.name || file.name;
            uploadedFileId = result.fileId;
          }
        }
      } catch {
        // Fall through to Neon Object Storage
      }

      if (!uploadedUrl) {
        setProgress(35);
        const form = new FormData();
        form.append("file", file);
        form.append("folder", kind === "video" ? "lessons" : "covers");

        const storageRes = await fetch("/api/storage/upload", {
          method: "POST",
          body: form,
        });
        const storagePayload = await storageRes.json().catch(() => ({}));
        if (!storageRes.ok || !storagePayload?.url) {
          throw new Error(
            storagePayload?.error || "Could not upload file."
          );
        }
        uploadedUrl = storagePayload.url as string;
        uploadedFileName = file.name;
      }

      setProgress(100);
      setUploadedName(uploadedFileName || file.name);
      onUploaded(uploadedUrl, uploadedFileName || file.name, uploadedFileId);
      toast.success(
        `${kind === "video" ? "Video lesson" : "Cover image"} uploaded successfully.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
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
                unoptimized={
                  currentUrl.startsWith("http") || currentUrl.startsWith("/api/")
                }
                className="object-cover"
              />
            </div>
            <div className="flex-1 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#426C07] dark:text-[#B8F227]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Hosted on ImageKit CDN
              </p>
              <p className="truncate text-xs text-[#525866] dark:text-[#A1AAB8]">
                {uploadedName ?? currentUrl}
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
                    ? `Uploaded: ${uploadedName}`
                    : kind === "video"
                      ? "Upload HD MP4 / MOV lesson video"
                      : "Upload 16:9 Program Cover Image"}
                </p>
                <p className="mt-1 text-[11px] text-[#5B6370] dark:text-[#8C95A6]">
                  Direct ImageKit CDN upload · Adaptive streaming & WebP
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
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
