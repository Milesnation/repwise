"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Play, Star } from "lucide-react";
import { Repwise3DStage } from "@/components/three/repwise-3d-stage";

const HERO_COACH_AVATARS = [
  { id: "trainer-marcus", display_name: "Marcus Vance", avatar_url: "/images/coach-marcus.jpg" },
  { id: "trainer-elena", display_name: "Elena Rostova", avatar_url: "/images/coach-elena.jpg" },
  { id: "trainer-kenji", display_name: "Kenji Sato", avatar_url: "/images/coach-kenji.jpg" },
  { id: "trainer-maya", display_name: "Maya Lin-Okafor", avatar_url: "/images/coach-maya.jpg" },
] as const;

gsap.registerPlugin(ScrollTrigger);

export function CinematicHero() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const subjectScrollRef = useRef<HTMLDivElement | null>(null);
  const subjectGimbalRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);
  const leftColRef = useRef<HTMLDivElement | null>(null);
  const rightColRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const gimbal = subjectGimbalRef.current;
    const subjectScroll = subjectScrollRef.current;
    if (!section || !gimbal || !subjectScroll) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Subtle entrance choreography from visible defaults
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });

      intro
        .from(
          subjectScroll,
          {
            y: 24,
            scale: 0.96,
            duration: 0.85,
            clearProps: "transform",
          },
          0
        )
        .from(
          watermarkRef.current,
          {
            y: 28,
            duration: 0.9,
            clearProps: "transform",
          },
          0.04
        )
        .from(
          section.querySelectorAll("[data-hero-reveal]"),
          {
            y: 16,
            duration: 0.65,
            stagger: 0.06,
            clearProps: "transform",
          },
          0.05
        );

      // 2. Extended scroll-scrubbed 3D depth separation across the sticky hero runway
      const scrollTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top 72px",
          end: "bottom 72px",
          scrub: 1.05,
          invalidateOnRefresh: true,
        },
      });

      scrollTl
        .fromTo(
          subjectScroll,
          {
            yPercent: 0,
            scale: 1,
            rotateX: 0,
            opacity: 1,
            transformPerspective: 1300,
          },
          {
            yPercent: -5,
            scale: 1.13,
            rotateX: 6,
            opacity: 1,
            transformPerspective: 1300,
            duration: 0.55,
            ease: "none",
          },
          0
        )
        .to(
          subjectScroll,
          {
            yPercent: -11,
            scale: 1.19,
            rotateX: 9,
            opacity: 0.14,
            duration: 0.45,
            ease: "none",
          },
          0.55
        )
        .to(
          watermarkRef.current,
          {
            yPercent: -18,
            scale: 1.12,
            letterSpacing: "0.09em",
            opacity: 0,
            duration: 0.9,
            ease: "none",
          },
          0
        )
        .to(
          leftColRef.current,
          {
            x: -68,
            y: -34,
            rotateY: 10,
            opacity: 0,
            transformPerspective: 1200,
            duration: 0.85,
            ease: "none",
          },
          0.08
        )
        .to(
          rightColRef.current,
          {
            x: 68,
            y: -34,
            rotateY: -10,
            opacity: 0,
            transformPerspective: 1200,
            duration: 0.85,
            ease: "none",
          },
          0.08
        );

      // 3. Mouse-directed 3D orientation (athlete turns to face the mouse side)
      const isFinePointer = window.matchMedia("(pointer: fine)").matches;
      if (!isFinePointer) return;

      const rotYTo = gsap.quickTo(gimbal, "rotateY", {
        duration: 0.62,
        ease: "power3.out",
      });
      const rotXTo = gsap.quickTo(gimbal, "rotateX", {
        duration: 0.62,
        ease: "power3.out",
      });
      const rotZTo = gsap.quickTo(gimbal, "rotateZ", {
        duration: 0.68,
        ease: "power3.out",
      });
      const xTo = gsap.quickTo(gimbal, "x", {
        duration: 0.68,
        ease: "power3.out",
      });
      const yTo = gsap.quickTo(gimbal, "y", {
        duration: 0.68,
        ease: "power3.out",
      });

      const wmXTo = watermarkRef.current
        ? gsap.quickTo(watermarkRef.current, "x", {
            duration: 0.9,
            ease: "power3.out",
          })
        : null;
      const wmYTo = watermarkRef.current
        ? gsap.quickTo(watermarkRef.current, "y", {
            duration: 0.9,
            ease: "power3.out",
          })
        : null;

      const auraXTo = auraRef.current
        ? gsap.quickTo(auraRef.current, "x", {
            duration: 0.8,
            ease: "power3.out",
          })
        : null;
      const auraYTo = auraRef.current
        ? gsap.quickTo(auraRef.current, "y", {
            duration: 0.8,
            ease: "power3.out",
          })
        : null;

      const onPointerMove = (e: PointerEvent) => {
        const rect = section.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;

        const nx = Math.max(
          -1,
          Math.min(1, (e.clientX / window.innerWidth) * 2 - 1)
        );
        const ny = Math.max(
          -1,
          Math.min(1, (e.clientY / window.innerHeight) * 2 - 1)
        );

        // Moving mouse left (nx < 0) rotates negative Y so the subject faces left toward the cursor
        rotYTo(nx * 26);
        rotXTo(-ny * 10);
        rotZTo(nx * 2);
        xTo(nx * 36);
        yTo(ny * 14);

        wmXTo?.(-nx * 22);
        wmYTo?.(-ny * 10);
        auraXTo?.(nx * 44);
        auraYTo?.(ny * 18);

        gimbal.style.setProperty("--shadow-x", `${(-nx * 24).toFixed(1)}px`);
        gimbal.style.setProperty("--shadow-y", `${(24 - ny * 8).toFixed(1)}px`);
      };

      const onPointerLeave = () => {
        rotYTo(0);
        rotXTo(0);
        rotZTo(0);
        xTo(0);
        yTo(0);
        wmXTo?.(0);
        wmYTo?.(0);
        auraXTo?.(0);
        auraYTo?.(0);
        gimbal.style.setProperty("--shadow-x", "0px");
        gimbal.style.setProperty("--shadow-y", "26px");
      };

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("mouseleave", onPointerLeave);

      return () => {
        window.removeEventListener("pointermove", onPointerMove);
        document.documentElement.removeEventListener(
          "mouseleave",
          onPointerLeave
        );
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      data-hero-scroll-track
      className="relative w-full lg:h-[148vh] motion-reduce:lg:h-auto"
    >
      <div
        style={{ perspective: "1300px" }}
        className="relative w-full overflow-hidden lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)] motion-reduce:lg:static motion-reduce:lg:h-auto"
      >
        {/* Hero-Exclusive Three.js 3D Studio Stage (contained cleanly inside hero only) */}
        <Repwise3DStage mode="scroll" />

      {/* Seamless Bottom Fade into Solid Normal Website Canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-t from-[var(--canvas)] via-[var(--canvas)]/60 to-transparent"
      />

      {/* Interactive Hero Content Layer */}
      <div className="relative z-20 mx-auto flex min-h-[calc(100vh-84px)] w-full max-w-6xl flex-col justify-between px-4 pt-4 pb-10 sm:pt-6 sm:pb-12">
        {/* Monumental Architectural Wordmark Floating Behind Cutout Subject */}
        <div
          ref={watermarkRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-[14%] z-0 hidden justify-center overflow-hidden select-none will-change-transform lg:flex"
        >
          <span className="whitespace-nowrap font-sans text-[clamp(5.5rem,15.5vw,13.5rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.045em] text-[#111315]/[0.055] dark:text-white/[0.08]">
            REPWISE
          </span>
        </div>

        {/* Asymmetric Editorial Columns + Open-Air Cutout Subject */}
        <div className="relative z-20 flex flex-1 flex-col justify-between gap-6 pt-2 sm:pt-4 lg:flex-row lg:items-start lg:justify-between lg:pt-6">
          {/* Left Column: 2-Line Headline + Social Proof */}
          <div
            ref={leftColRef}
            className="relative z-20 max-w-lg space-y-6 lg:space-y-9 will-change-transform"
          >
            <h1
              data-hero-reveal
              className="text-[38px] font-extrabold leading-[1.02] tracking-[-0.038em] text-[#111315] sm:text-[50px] lg:text-[54px] dark:text-white"
            >
              Strength <br />
              <span className="whitespace-nowrap">
                Starts{" "}
                <span className="text-[#4A7A07] dark:text-[#B8F227]">
                  With You.
                </span>
              </span>
            </h1>

            <div
              data-hero-reveal
              className="hidden sm:inline-flex flex-col gap-3 rounded-[24px] glass-chip px-4 py-3.5"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-2xl font-extrabold tabular-nums tracking-tight text-[#111315] sm:text-[26px] dark:text-white">
                  1.4K+
                </span>
                <span className="max-w-[130px] text-xs font-medium leading-tight text-[#4A515D] dark:text-[#A6AFBE]">
                  Athletes Coached on Repwise
                </span>
              </div>

              <div className="flex items-center -space-x-2">
                {HERO_COACH_AVATARS.map((trainer) => (
                  <Link
                    key={trainer.id}
                    href={`/trainers/${trainer.id}`}
                    aria-label={`View ${trainer.display_name}`}
                    className="relative h-9 w-9 overflow-hidden rounded-full ring-2 ring-white transition-transform hover:z-10 hover:scale-110 dark:ring-[#14181F]"
                  >
                    <Image
                      src={trainer.avatar_url}
                      alt={trainer.display_name}
                      fill
                      sizes="36px"
                      className="object-cover object-top"
                    />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Center Mouse-Facing 3D Cutout Athlete */}
          <div
            ref={subjectScrollRef}
            style={{ perspective: "1100px" }}
            className="pointer-events-none relative z-10 mx-auto -my-2 flex items-end justify-center will-change-transform lg:absolute lg:inset-x-0 lg:bottom-[-40px] lg:my-0"
          >
            <div
              ref={auraRef}
              aria-hidden="true"
              className="absolute bottom-[14%] h-[260px] w-[260px] rounded-full opacity-50 blur-[70px] will-change-transform sm:h-[360px] sm:w-[360px] lg:h-[420px] lg:w-[420px] dark:opacity-35"
              style={{
                background:
                  "radial-gradient(circle, rgba(184, 242, 39, 0.36) 0%, rgba(184, 242, 39, 0.08) 48%, transparent 74%)",
              }}
            />

            <div
              ref={subjectGimbalRef}
              style={
                {
                  transformStyle: "preserve-3d",
                  transformOrigin: "center 55%",
                  "--shadow-x": "0px",
                  "--shadow-y": "26px",
                } as React.CSSProperties
              }
              className="relative h-[340px] w-[205px] will-change-transform sm:h-[450px] sm:w-[270px] lg:h-[630px] lg:w-[380px]"
            >
              <div
                style={{
                  transform: "translateZ(26px)",
                  filter:
                    "drop-shadow(var(--shadow-x) var(--shadow-y) 30px rgba(10, 14, 20, 0.32))",
                }}
                className="relative h-full w-full"
              >
                <Image
                  src="/images/hero-athlete-cutout.png"
                  alt="Repwise personal trainer curling dumbbells"
                  fill
                  priority
                  sizes="(max-width: 640px) 205px, (max-width: 1024px) 270px, 380px"
                  style={{
                    maskImage:
                      "linear-gradient(to bottom, black 82%, transparent 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, black 82%, transparent 100%)",
                  }}
                  className="object-contain object-bottom select-none"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Trust Pill + Value Prop + Volt CTA */}
          <div
            ref={rightColRef}
            className="relative z-20 flex flex-col items-start justify-between gap-6 will-change-transform lg:max-w-[320px] lg:items-end lg:text-right"
          >
            <div
              data-hero-reveal
              className="hidden lg:inline-flex items-center gap-3 rounded-full glass-chip px-3.5 py-2"
            >
              <div className="flex -space-x-2">
                {HERO_COACH_AVATARS.slice(0, 3).map((trainer) => (
                  <Image
                    key={trainer.id}
                    src={trainer.avatar_url}
                    alt={trainer.display_name}
                    width={26}
                    height={26}
                    className="h-6 w-6 rounded-full object-cover ring-2 ring-white dark:ring-[#14181F]"
                  />
                ))}
              </div>
              <div className="text-left">
                <p className="flex items-center gap-1 font-mono text-[11px] font-bold text-[#111315] dark:text-white">
                  <Star className="h-3 w-3 fill-[#4A7A07] text-[#4A7A07] dark:fill-[#B8F227] dark:text-[#B8F227]" />
                  4.9/5
                </p>
                <p className="text-[11px] font-medium text-[#4A515D] dark:text-[#A6AFBE]">
                  Verified Coaches
                </p>
              </div>
            </div>

            <div
              data-hero-reveal
              className="glass-band w-full rounded-[26px] p-5 space-y-4 lg:mt-24 lg:text-left"
            >
              <p className="text-sm leading-relaxed text-[#3B414D] sm:text-[14.5px] dark:text-[#D5DCE6]">
                Build lasting strength with verified personal trainers,
                structured HD video programs, direct coach chat, and live 1-on-1
                coaching sessions.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="#programs"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#B8F227] px-6 text-xs font-extrabold text-[#111315] shadow-[0_14px_30px_-10px_rgba(184,242,39,0.55)] transition-all hover:bg-[#C6F844] active:scale-[0.98]"
                >
                  Start Training
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/programs/barbell-hypertrophy-blueprint"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-black/10 bg-white/85 px-4 text-xs font-semibold text-[#111315] backdrop-blur-md transition-colors hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                >
                  <Play className="h-3.5 w-3.5 fill-[#4A7A07] text-[#4A7A07] dark:fill-[#B8F227] dark:text-[#B8F227]" />
                  Preview
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
