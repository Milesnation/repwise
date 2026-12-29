"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function ScrollRevealSections({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const blocks = container.querySelectorAll<HTMLElement>(
        "[data-scroll-section]"
      );
      blocks.forEach((block) => {
        gsap.from(block, {
          y: 22,
          opacity: 0,
          duration: 0.7,
          ease: "power3.out",
          clearProps: "opacity,transform",
          scrollTrigger: {
            trigger: block,
            start: "top 86%",
            once: true,
          },
        });
      });
    });

    return () => mm.revert();
  }, []);

  return <div ref={containerRef}>{children}</div>;
}
