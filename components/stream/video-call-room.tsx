"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CallingState,
  ParticipantView,
  StreamCall,
  StreamVideo,
  StreamVideoClient,
  VideoPreview,
  hasScreenShare,
  useCall,
  useCallStateHooks,
  type Call,
} from "@stream-io/video-react-sdk";
import "@stream-io/video-react-sdk/dist/css/styles.css";
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Camera,
  CameraOff,
  Check,
  Copy,
  FileText,
  Loader2,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Sparkles,
  Users,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/layout/brand-mark";
import { cn, formatDuration } from "@/lib/utils";

interface CallSessionPayload {
  apiKey: string;
  token: string;
  callId: string;
  callType: "default";
  focusNote: string;
  scheduledLabel: string;
  user: {
    id: string;
    name: string;
    image: string;
  };
  counterpart: {
    id: string;
    streamId: string;
    display_name: string;
    avatar_url: string;
    specialty: string;
    role: string;
  };
}

function NoCameraPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#161A20] text-white/60">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
        <CameraOff className="h-7 w-7" />
      </span>
      <p className="text-sm font-semibold">{label}</p>
    </div>
  );
}

function ActiveCallExperience({
  session,
  onLeft,
}: {
  session: CallSessionPayload;
  onLeft: () => void;
}) {
  const call = useCall();
  const {
    useCallCallingState,
    useLocalParticipant,
    useRemoteParticipants,
    useMicrophoneState,
    useCameraState,
    useScreenShareState,
  } = useCallStateHooks();

  const callingState = useCallCallingState();
  const localParticipant = useLocalParticipant();
  const remoteParticipants = useRemoteParticipants();
  const { microphone, isMute: isMicMuted } = useMicrophoneState();
  const { camera, isMute: isCamMuted } = useCameraState();
  const { screenShare, isMute: isScreenShareMuted } = useScreenShareState();

  const [isJoining, setIsJoining] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [floatingEmoji, setFloatingEmoji] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sessionNotes, setSessionNotes] = useState(
    "• Warm-up: 90/90 hip openers + 2 ramp-up sets\n• Cue: Hold 3-second eccentric & keep weight centered over midfoot\n• Next week target: +5 lbs on working sets"
  );

  const isJoined = callingState === CallingState.JOINED;
  const micOn = !isMicMuted;
  const camOn = !isCamMuted;
  const screenSharing = !isScreenShareMuted;

  useEffect(() => {
    if (!isJoined) return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isJoined]);

  // Listen for live Stream Video reactions from either participant
  useEffect(() => {
    if (!call) return;
    const unsub = call.on("call.reaction_new", (event) => {
      const emoji = event.reaction?.emoji_code;
      if (!emoji) return;
      setFloatingEmoji(emoji);
      setTimeout(() => setFloatingEmoji(null), 1500);
    });
    return () => {
      unsub();
    };
  }, [call]);

  async function toggleMic() {
    try {
      await microphone.toggle();
    } catch {
      toast.error("Could not access microphone. Check browser permissions.");
    }
  }

  async function toggleCam() {
    try {
      await camera.toggle();
    } catch {
      toast.error("Could not access camera. Check browser permissions.");
    }
  }

  async function toggleScreenShare() {
    try {
      await screenShare.toggle();
    } catch {
      toast.error("Screen sharing was cancelled or blocked.");
    }
  }

  async function handleJoin() {
    if (!call || isJoining) return;
    setIsJoining(true);
    try {
      await call.join({ create: true });
      toast.success(`Connected to ${session.counterpart.display_name}'s room`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not join the coaching call."
      );
    } finally {
      setIsJoining(false);
    }
  }

  async function sendReaction(emoji: string) {
    setFloatingEmoji(emoji);
    setTimeout(() => setFloatingEmoji(null), 1500);
    if (!call) return;
    try {
      await call.sendReaction({ type: "reaction", emoji_code: emoji });
    } catch {
      // Visual reaction already displayed locally
    }
  }

  async function handleLeave() {
    try {
      if (call && isJoined) {
        await call.leave();
      }
    } catch {
      // Proceed cleanly
    }
    toast.success("Left 1-on-1 coaching session.");
    onLeft();
  }

  async function copyRoomLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success("Room link copied! Open it in another account to test 1-on-1.");
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      toast.error("Could not copy room link.");
    }
  }

  /* 1. PRE-JOIN GREENROOM */
  if (!isJoined) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0C0E12] text-white">
        <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <Link href="/" className="hover:opacity-90">
            <BrandMark inverted />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-xs font-semibold text-white/80 sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-[#B8F227] animate-pulse" />
              Stream WebRTC HD Ready
            </span>
            <Link
              href="/messages"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Messages
            </Link>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10">
          <div className="grid w-full gap-8 lg:grid-cols-12 lg:items-center">
            {/* Live Browser Camera Preview */}
            <div className="lg:col-span-7 space-y-4">
              <div className="relative aspect-video w-full overflow-hidden rounded-[28px] border border-white/12 bg-[#161A20] shadow-2xl [&_.str-video__video-preview-container]:h-full [&_.str-video__video-preview-container]:w-full [&_.str-video__video-preview-container]:max-w-none [&_video]:h-full [&_video]:w-full [&_video]:object-cover">
                {camOn ? (
                  <VideoPreview
                    DisabledVideoPreview={() => (
                      <NoCameraPlaceholder label="Camera preview unavailable" />
                    )}
                    NoCameraPreview={() => (
                      <NoCameraPlaceholder label="No camera detected — you can still join with audio" />
                    )}
                  />
                ) : (
                  <NoCameraPlaceholder label="Camera is turned off" />
                )}

                <span className="absolute left-4 top-4 z-10 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  {session.user.name} (You)
                </span>

                {/* Pre-join Mic & Cam Controls */}
                <div className="absolute inset-x-0 bottom-4 z-10 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleMic()}
                    className={cn(
                      "inline-flex h-12 w-12 items-center justify-center rounded-full border transition-all cursor-pointer",
                      micOn
                        ? "border-white/20 bg-black/60 text-white hover:bg-black/80"
                        : "border-rose-500 bg-rose-600 text-white"
                    )}
                    aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
                  >
                    {micOn ? (
                      <Mic className="h-5 w-5" />
                    ) : (
                      <MicOff className="h-5 w-5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleCam()}
                    className={cn(
                      "inline-flex h-12 w-12 items-center justify-center rounded-full border transition-all cursor-pointer",
                      camOn
                        ? "border-white/20 bg-black/60 text-white hover:bg-black/80"
                        : "border-rose-500 bg-rose-600 text-white"
                    )}
                    aria-label={camOn ? "Turn off camera" : "Turn on camera"}
                  >
                    {camOn ? (
                      <Camera className="h-5 w-5" />
                    ) : (
                      <CameraOff className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-white/60">
                <span>Camera: {camOn ? "Enabled" : "Off"}</span>
                <span>Microphone: {micOn ? "Enabled" : "Muted"}</span>
              </div>
            </div>

            {/* Session Info + Join CTA */}
            <div className="lg:col-span-5 rounded-[28px] border border-white/10 bg-[#14171D] p-7 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8F227]/15 px-3 py-1 text-xs font-bold text-[#B8F227]">
                  <Sparkles className="h-3.5 w-3.5" />
                  1-on-1 Coaching Room
                </span>
                <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
                  Ready to train with {session.counterpart.display_name}?
                </h1>
              </div>

              <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.04] p-4 border border-white/8">
                <Image
                  src={session.counterpart.avatar_url}
                  alt={session.counterpart.display_name}
                  width={52}
                  height={52}
                  unoptimized={
                    session.counterpart.avatar_url.startsWith("http") ||
                    session.counterpart.avatar_url.startsWith("/api/")
                  }
                  className="h-13 w-13 rounded-2xl object-cover"
                />
                <div>
                  <p className="text-sm font-extrabold text-white">
                    {session.counterpart.display_name}
                  </p>
                  <p className="text-xs text-white/65">
                    {session.counterpart.specialty}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#B8F227]">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {session.scheduledLabel}
                  </p>
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-bold uppercase tracking-wider text-white/45">
                  Session Focus
                </p>
                <p className="leading-relaxed text-white/80">
                  {session.focusNote}
                </p>
              </div>

              <button
                type="button"
                disabled={isJoining}
                onClick={() => void handleJoin()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#B8F227] text-sm font-extrabold text-[#111315] shadow-[0_12px_32px_-8px_rgba(184,242,39,0.5)] transition-all hover:bg-[#A7E418] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                {isJoining ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Video className="h-4 w-4" />
                    Join Coaching Room Now
                  </>
                )}
              </button>

              <p className="text-center font-mono text-[11px] text-white/45">
                CALL ID: {session.callId}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* 2. ACTIVE LIVE 1-ON-1 CALL STAGE */
  const screenSharer = remoteParticipants.find((p) => hasScreenShare(p));
  const primaryRemote = screenSharer ?? remoteParticipants[0] ?? null;

  return (
    <div className="relative flex min-h-screen flex-col bg-[#090B0E] text-white overflow-hidden">
      {/* Top Floating Room Header */}
      <header className="z-20 flex items-center justify-between px-5 py-3.5 bg-gradient-to-b from-black/75 to-transparent">
        <div className="flex items-center gap-3">
          <BrandMark inverted showText={false} />
          <div>
            <p className="text-sm font-extrabold text-white">
              1-on-1 with {session.counterpart.display_name}
            </p>
            <p className="text-[11px] text-white/65">{session.focusNote}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 font-mono text-xs font-bold tabular-nums text-white backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#B8F227] animate-pulse" />
            {formatDuration(elapsedSec)}
          </span>
          <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#B8F227] sm:inline-flex">
            <Users className="h-3.5 w-3.5" />
            {remoteParticipants.length + 1} in room
          </span>
        </div>
      </header>

      {/* Main Call Stage + Optional Notes Panel */}
      <div className="relative flex flex-1 gap-4 px-4 pb-24 pt-1">
        {/* Remote Video Stage (or Waiting Lobby if counterpart hasn't joined yet) */}
        <div className="relative flex-1 overflow-hidden rounded-[28px] border-2 border-[#B8F227]/45 bg-[#14171D] shadow-2xl [&_.str-video__participant-view]:h-full [&_.str-video__participant-view]:w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover">
          {primaryRemote ? (
            <ParticipantView
              participant={primaryRemote}
              trackType={screenSharer ? "screenShareTrack" : "videoTrack"}
              ParticipantViewUI={null}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-[#B8F227]/60">
                <Image
                  src={session.counterpart.avatar_url}
                  alt={session.counterpart.display_name}
                  fill
                  unoptimized={
                    session.counterpart.avatar_url.startsWith("http") ||
                    session.counterpart.avatar_url.startsWith("/api/")
                  }
                  className="object-cover object-top"
                />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-extrabold text-white">
                  Waiting for {session.counterpart.display_name} to join...
                </p>
                <p className="max-w-sm text-xs text-white/60">
                  Your live Stream WebRTC room is active. Share this room link
                  or wait for your coach to connect.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyRoomLink()}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#B8F227]" />
                    Link Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Room Link
                  </>
                )}
              </button>
            </div>
          )}

          {screenSharing && (
            <div className="absolute left-1/2 top-5 z-10 -translate-x-1/2 rounded-full bg-[#B8F227] px-4 py-1.5 text-xs font-extrabold text-[#111315] shadow-lg">
              You are sharing your screen · Form Review Mode
            </div>
          )}

          {floatingEmoji && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 text-6xl transition-transform duration-300 ease-out scale-110">
              {floatingEmoji}
            </div>
          )}

          {/* Remote Name Tag */}
          <div className="absolute bottom-5 left-5 z-10 flex items-center gap-2.5 rounded-full bg-black/60 px-4 py-2 backdrop-blur-md border border-white/10">
            <span
              className={cn(
                "flex h-2.5 w-2.5 rounded-full",
                primaryRemote ? "bg-[#B8F227]" : "bg-amber-400 animate-pulse"
              )}
            />
            <span className="text-xs font-bold text-white">
              {primaryRemote?.name || session.counterpart.display_name}
              {primaryRemote ? " · Connected" : " · Waiting"}
            </span>
          </div>

          {/* Floating Self PiP View */}
          <div className="absolute bottom-5 right-5 z-10 h-32 w-44 overflow-hidden rounded-2xl border border-white/20 bg-[#1B1F27] shadow-2xl sm:h-40 sm:w-56 [&_.str-video__participant-view]:h-full [&_.str-video__participant-view]:w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover">
            {localParticipant && camOn ? (
              <ParticipantView
                participant={localParticipant}
                mirror
                ParticipantViewUI={null}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-white/50">
                <CameraOff className="h-6 w-6" />
              </div>
            )}
            <div className="absolute bottom-2 left-2 z-10 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
              {!micOn && <MicOff className="h-3 w-3 text-rose-400" />}
              You
            </div>
          </div>
        </div>

        {/* Collapsible Session Notes Sidebar */}
        {notesOpen && (
          <aside className="flex w-80 shrink-0 flex-col rounded-[28px] border border-white/10 bg-[#14171D] p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-white">
                  Coaching Notes
                </h2>
                <p className="text-[11px] text-white/55">
                  Live cues & form takeaways
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotesOpen(false)}
                aria-label="Close notes"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              className="mt-4 flex-1 resize-none rounded-2xl border border-white/10 bg-black/30 p-3.5 text-xs leading-relaxed text-white/90 focus:border-[#B8F227] focus:outline-none"
            />
          </aside>
        )}
      </div>

      {/* Bottom Floating Stream CallControls Bar */}
      <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/12 bg-[#161920]/90 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => void toggleMic()}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer",
              micOn
                ? "bg-white/10 text-white hover:bg-white/20"
                : "bg-rose-600 text-white"
            )}
            aria-label={micOn ? "Mute" : "Unmute"}
          >
            {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => void toggleCam()}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer",
              camOn
                ? "bg-white/10 text-white hover:bg-white/20"
                : "bg-rose-600 text-white"
            )}
            aria-label={camOn ? "Camera off" : "Camera on"}
          >
            {camOn ? (
              <Camera className="h-5 w-5" />
            ) : (
              <CameraOff className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void toggleScreenShare()}
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors cursor-pointer",
              screenSharing
                ? "bg-[#B8F227] text-[#111315]"
                : "bg-white/10 text-white hover:bg-white/20"
            )}
            aria-label="Toggle screen share"
          >
            <MonitorUp className="h-5 w-5" />
          </button>

          <div className="mx-1 hidden h-6 w-px bg-white/15 sm:block" />

          <div className="hidden items-center gap-1 sm:flex">
            {["🔥", "💪", "👏"].map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => void sendReaction(em)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/8 text-base transition-transform hover:scale-115 hover:bg-white/15 cursor-pointer"
                aria-label={`Send ${em} reaction`}
              >
                {em}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors cursor-pointer",
              notesOpen
                ? "bg-[#B8F227] text-[#111315]"
                : "bg-white/10 text-white hover:bg-white/20"
            )}
          >
            <FileText className="h-4 w-4" />
            Notes
          </button>

          <button
            type="button"
            onClick={() => void handleLeave()}
            className="ml-1 inline-flex h-11 items-center gap-2 rounded-full bg-rose-600 px-5 text-xs font-extrabold text-white transition-colors hover:bg-rose-700 cursor-pointer"
          >
            <PhoneOff className="h-4 w-4" />
            End Call
          </button>
        </div>
      </div>
    </div>
  );
}

export function VideoCallRoom({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [session, setSession] = useState<CallSessionPayload | null>(null);
  const [videoClient, setVideoClient] = useState<StreamVideoClient | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let createdClient: StreamVideoClient | null = null;
    let createdCall: Call | null = null;

    async function setupCall() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const res = await fetch("/api/stream/call", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingId }),
        });

        const payload = (await res.json().catch(() => ({}))) as CallSessionPayload & {
          error?: string;
        };

        if (!res.ok || !payload?.apiKey || !payload?.token || !payload?.callId) {
          throw new Error(
            payload?.error || "Could not prepare 1-on-1 Stream Video room."
          );
        }

        if (cancelled) return;

        const client = new StreamVideoClient({
          apiKey: payload.apiKey,
          user: {
            id: payload.user.id,
            name: payload.user.name,
            image: payload.user.image.startsWith("http")
              ? payload.user.image
              : `${window.location.origin}${payload.user.image}`,
          },
          token: payload.token,
        });

        const nextCall = client.call(payload.callType, payload.callId);

        createdClient = client;
        createdCall = nextCall;

        setSession(payload);
        setVideoClient(client);
        setCall(nextCall);
        setIsLoading(false);
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Unable to connect to Stream Video."
          );
          setIsLoading(false);
        }
      }
    }

    void setupCall();

    return () => {
      cancelled = true;
      if (createdCall) {
        void createdCall.leave().catch(() => {});
      }
      if (createdClient) {
        void createdClient.disconnectUser().catch(() => {});
      }
    };
  }, [bookingId]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0C0E12] px-4 text-center text-white">
        <BrandMark inverted />
        <Loader2 className="mt-4 h-7 w-7 animate-spin text-[#B8F227]" />
        <p className="text-sm font-semibold text-white/75">
          Preparing your Stream HD 1-on-1 room...
        </p>
      </div>
    );
  }

  if (errorMessage || !session || !videoClient || !call) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0C0E12] px-4 text-center text-white">
        <BrandMark inverted />
        <AlertCircle className="mt-6 h-8 w-8 text-rose-400" />
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight">
          Coaching Room Unavailable
        </h1>
        <p className="mt-2 max-w-md text-sm text-white/65">
          {errorMessage || `Could not open session ${bookingId}.`}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link
            href="/messages"
            className="inline-flex items-center gap-2 rounded-full bg-[#B8F227] px-5 py-2.5 text-xs font-extrabold text-[#111315]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Messages
          </Link>
        </div>
      </div>
    );
  }

  return (
    <StreamVideo client={videoClient}>
      <StreamCall call={call}>
        <ActiveCallExperience
          session={session}
          onLeft={() => router.push("/messages")}
        />
      </StreamCall>
    </StreamVideo>
  );
}
