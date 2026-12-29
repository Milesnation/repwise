"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BrandMark } from "./brand-mark";

gsap.registerPlugin(ScrollTrigger);

const PLATFORM_LINKS = [
  { href: "/#programs", label: "Programs" },
  { href: "/trainers", label: "Trainers" },
  { href: "/messages", label: "Messages" },
];

const WORKSPACE_LINKS = [
  { href: "/dashboard/client", label: "Client Dashboard" },
  { href: "/dashboard/trainer", label: "Trainer Studio" },
  { href: "/auth/sign-in", label: "Sign In" },
];

export function Footer() {
  const pathname = usePathname();
  const footerRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const topRowRef = useRef<HTMLDivElement | null>(null);
  const wordmarkRef = useRef<HTMLDivElement | null>(null);
  const leftHandRef = useRef<HTMLDivElement | null>(null);
  const rightHandRef = useRef<HTMLDivElement | null>(null);
  const leftHandGimbalRef = useRef<HTMLDivElement | null>(null);
  const rightHandGimbalRef = useRef<HTMLDivElement | null>(null);
  const sparkRef = useRef<HTMLDivElement | null>(null);
  const stampRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const stage = stageRef.current;
    if (!footer || !stage) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Bold, always-visible scroll-scrubbed 3D entrance from mid-section into the footer
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: footer,
          start: "top 98%",
          end: "bottom 104%",
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });

      tl.fromTo(
        stage,
        {
          rotateX: 22,
          scale: 0.91,
          y: 72,
          borderRadius: "36px",
          transformPerspective: 1200,
          transformOrigin: "center top",
        },
        {
          rotateX: 0,
          scale: 1,
          y: 0,
          borderRadius: "0px",
          transformPerspective: 1200,
          transformOrigin: "center top",
          ease: "power1.out",
        },
        0
      )
        .fromTo(
          topRowRef.current,
          {
            y: 36,
            rotateX: 12,
            opacity: 0.85,
            transformPerspective: 1100,
          },
          {
            y: 0,
            rotateX: 0,
            opacity: 1,
            transformPerspective: 1100,
            ease: "power1.out",
          },
          0
        )
        .fromTo(
          leftHandRef.current,
          {
            xPercent: -46,
            y: 52,
            rotateY: 34,
            rotateZ: -9,
            scale: 0.82,
            opacity: 0.78,
            transformPerspective: 1100,
            transformOrigin: "left center",
          },
          {
            xPercent: 0,
            y: 0,
            rotateY: 0,
            rotateZ: 0,
            scale: 1,
            opacity: 1,
            transformPerspective: 1100,
            transformOrigin: "left center",
            ease: "power1.out",
          },
          0
        )
        .fromTo(
          rightHandRef.current,
          {
            xPercent: 46,
            y: 64,
            rotateY: -34,
            rotateZ: 9,
            scale: 0.82,
            opacity: 0.78,
            transformPerspective: 1100,
            transformOrigin: "right center",
          },
          {
            xPercent: 0,
            y: 0,
            rotateY: 0,
            rotateZ: 0,
            scale: 1,
            opacity: 1,
            transformPerspective: 1100,
            transformOrigin: "right center",
            ease: "power1.out",
          },
          0
        )
        .fromTo(
          wordmarkRef.current,
          {
            yPercent: 48,
            rotateX: 30,
            scale: 0.84,
            letterSpacing: "0.1em",
            opacity: 0.55,
            transformPerspective: 1000,
            transformOrigin: "center bottom",
          },
          {
            yPercent: 0,
            rotateX: 0,
            scale: 1,
            letterSpacing: "-0.045em",
            opacity: 1,
            transformPerspective: 1000,
            transformOrigin: "center bottom",
            ease: "power1.out",
          },
          0
        )
        .fromTo(
          sparkRef.current,
          { scale: 0.35, opacity: 0.2 },
          { scale: 1.2, opacity: 1, ease: "power2.out" },
          0.2
        )
        .fromTo(
          stampRef.current,
          {
            y: 30,
            rotateX: -18,
            scale: 0.88,
            opacity: 0.65,
            transformPerspective: 900,
          },
          {
            y: 0,
            rotateX: 0,
            scale: 1,
            opacity: 1,
            transformPerspective: 900,
            ease: "power2.out",
          },
          0.15
        );

      // Sync ScrollTrigger whenever route or page height changes (e.g., /trainers, /dashboard/*)
      const syncFooterProgress = () => {
        ScrollTrigger.refresh();
        const maxScroll =
          document.documentElement.scrollHeight - window.innerHeight;
        if (
          maxScroll <= 24 ||
          footer.getBoundingClientRect().bottom <= window.innerHeight + 8
        ) {
          tl.progress(1);
        }
      };

      let raf1 = 0;
      let raf2 = 0;
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(syncFooterProgress);
      });
      const settleTimer = window.setTimeout(syncFooterProgress, 140);

      let resizeRaf = 0;
      const ro =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              window.cancelAnimationFrame(resizeRaf);
              resizeRaf = window.requestAnimationFrame(syncFooterProgress);
            })
          : null;
      ro?.observe(document.body);

      // 2. Subtle mouse-reactive 3D depth parallax on the reaching hands
      const isFinePointer = window.matchMedia("(pointer: fine)").matches;
      const leftGimbal = leftHandGimbalRef.current;
      const rightGimbal = rightHandGimbalRef.current;
      if (!isFinePointer || !leftGimbal || !rightGimbal) {
        return () => {
          window.clearTimeout(settleTimer);
          window.cancelAnimationFrame(raf1);
          window.cancelAnimationFrame(raf2);
          window.cancelAnimationFrame(resizeRaf);
          ro?.disconnect();
        };
      }

      const lRotY = gsap.quickTo(leftGimbal, "rotationY", {
        duration: 0.7,
        ease: "power3.out",
      });
      const lRotX = gsap.quickTo(leftGimbal, "rotationX", {
        duration: 0.7,
        ease: "power3.out",
      });
      const lX = gsap.quickTo(leftGimbal, "x", {
        duration: 0.75,
        ease: "power3.out",
      });

      const rRotY = gsap.quickTo(rightGimbal, "rotationY", {
        duration: 0.7,
        ease: "power3.out",
      });
      const rRotX = gsap.quickTo(rightGimbal, "rotationX", {
        duration: 0.7,
        ease: "power3.out",
      });
      const rX = gsap.quickTo(rightGimbal, "x", {
        duration: 0.75,
        ease: "power3.out",
      });

      const onPointerMove = (e: PointerEvent) => {
        const rect = footer.getBoundingClientRect();
        if (rect.top > window.innerHeight || rect.bottom < 0) return;

        const nx = Math.max(
          -1,
          Math.min(1, (e.clientX / window.innerWidth) * 2 - 1)
        );
        const ny = Math.max(
          -1,
          Math.min(1, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
        );

        lRotY(nx * 9);
        lRotX(-ny * 5);
        lX(nx * 12);

        rRotY(nx * 9);
        rRotX(-ny * 5);
        rX(nx * 12);
      };

      const onPointerLeave = () => {
        lRotY(0);
        lRotX(0);
        lX(0);
        rRotY(0);
        rRotX(0);
        rX(0);
      };

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("mouseleave", onPointerLeave);

      return () => {
        window.clearTimeout(settleTimer);
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
        window.cancelAnimationFrame(resizeRaf);
        ro?.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        document.documentElement.removeEventListener(
          "mouseleave",
          onPointerLeave
        );
      };
    });

    return () => mm.revert();
  }, [pathname]);

  return (
    <footer
      ref={footerRef}
      style={{ perspective: "1200px" }}
      className="relative mt-20 w-full overflow-hidden bg-[var(--canvas)]"
    >
      <div
        ref={stageRef}
        className="relative w-full overflow-hidden border-t border-black/[0.06] bg-white text-[#111315] will-change-transform dark:border-white/[0.08] dark:bg-[#090B0E] dark:text-white"
      >
        {/* Minimal PLAN.md Navigation Header */}
        <div
          ref={topRowRef}
          className="relative z-20 mx-auto max-w-6xl px-6 pt-16 pb-4 sm:pt-20 will-change-transform"
        >
          <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
            {/* Brand Identity */}
            <div className="space-y-3">
              <BrandMark />
              <p className="max-w-[260px] text-[13px] leading-relaxed text-[#646C7A] dark:text-[#8E96A4]">
                Personal training, video programs, and live 1-on-1 coaching.
              </p>
            </div>

            {/* Core PLAN.md Routes Only */}
            <div className="grid grid-cols-2 gap-12 sm:gap-16">
              <div className="space-y-3">
                <h3 className="text-[13px] font-semibold tracking-tight text-[#111315] dark:text-white">
                  Platform
                </h3>
                <ul className="space-y-2.5 text-[13px] text-[#646C7A] dark:text-[#8E96A4]">
                  {PLATFORM_LINKS.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="transition-colors hover:text-[#111315] dark:hover:text-[#B8F227]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-[13px] font-semibold tracking-tight text-[#111315] dark:text-white">
                  Workspace
                </h3>
                <ul className="space-y-2.5 text-[13px] text-[#646C7A] dark:text-[#8E96A4]">
                  {WORKSPACE_LINKS.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="transition-colors hover:text-[#111315] dark:hover:text-[#B8F227]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Signature 3D Scroll Artwork Stage: Reaching Hands + Centered Brand Stamp + Monumental Cropped Wordmark */}
        <div
          style={{ perspective: "1200px" }}
          className="relative mt-6 min-h-[250px] w-full sm:mt-8 sm:min-h-[340px] lg:min-h-[420px]"
        >
          {/* Subtle Electric-Volt Spark Glow Blooming Between the Reaching Fingertips (Dark Mode Only) */}
          <div
            ref={sparkRef}
            aria-hidden="true"
            className="pointer-events-none hidden dark:block absolute left-1/2 top-[34%] z-0 h-44 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[70px] will-change-transform"
            style={{
              background:
                "radial-gradient(circle, rgba(184, 242, 39, 0.14) 0%, transparent 72%)",
            }}
          />

          {/* Monumental Cropped Bottom Wordmark */}
          <div
            ref={wordmarkRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[-0.14em] z-10 flex justify-center overflow-hidden tracking-[-0.045em] select-none will-change-transform"
          >
            <span className="whitespace-nowrap font-sans text-[clamp(4.8rem,22vw,21.5rem)] font-bold leading-[0.78] tracking-[inherit] text-[#111315]/[0.06] dark:text-white/[0.065]">
              Repwise
            </span>
          </div>

          {/* Left Reaching Hand Artwork (Scrolls & pivots inward in 3D) */}
          <div
            ref={leftHandRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-2 z-20 w-[44vw] max-w-[540px] select-none will-change-transform sm:top-0 sm:w-[40vw] lg:w-[39vw] lg:max-w-[590px]"
          >
            <div
              ref={leftHandGimbalRef}
              style={{ transformStyle: "preserve-3d" }}
              className="w-full will-change-transform"
            >
              <Image
                src="/images/footer-hand-left.png"
                alt=""
                width={1194}
                height={476}
                sizes="(max-width: 640px) 44vw, 39vw"
                className="h-auto w-full object-contain object-left opacity-90 dark:opacity-95"
              />
            </div>
          </div>

          {/* Right Reaching Hand Artwork (Scrolls & pivots inward in 3D) */}
          <div
            ref={rightHandRef}
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-5 z-20 w-[44vw] max-w-[540px] select-none will-change-transform sm:bottom-8 sm:w-[40vw] lg:bottom-10 lg:w-[39vw] lg:max-w-[590px]"
          >
            <div
              ref={rightHandGimbalRef}
              style={{ transformStyle: "preserve-3d" }}
              className="w-full will-change-transform"
            >
              <Image
                src="/images/footer-hand-right.png"
                alt=""
                width={1175}
                height={624}
                sizes="(max-width: 640px) 44vw, 39vw"
                className="h-auto w-full object-contain object-right opacity-90 dark:opacity-95"
              />
            </div>
          </div>

          {/* Centered Minimal Brand Stamp */}
          <div
            ref={stampRef}
            className="relative z-30 flex flex-col items-center justify-center px-4 pt-20 pb-24 text-center will-change-transform sm:pt-28 sm:pb-32 lg:pt-36 lg:pb-44"
          >
            <p className="font-mono text-[11px] font-medium tracking-wide text-[#5B6370] dark:text-[#8C95A6]">
              © 2026
            </p>
            <p className="mt-1 text-[13px] font-semibold tracking-tight text-[#111315] dark:text-[#D5DCE6]">
              Repwise
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
