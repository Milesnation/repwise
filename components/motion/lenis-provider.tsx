"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface LenisContextValue {
  scrollTo: (target: number | HTMLElement | string, immediate?: boolean) => void;
}

const LenisContext = createContext<LenisContextValue>({
  scrollTo: () => {},
});

export function useLenisScroll() {
  return useContext(LenisContext);
}

export function LenisProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduceMotion) return;

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      anchors: true,
      stopInertiaOnNavigate: true,
    });
    lenisRef.current = lenis;

    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onLoad = () => {
      lenis.resize();
      ScrollTrigger.refresh();
    };
    const onPopState = () => {
      // Clear active inertia when browser history navigation changes routes
      lenis.stop();
      lenis.start();
      lenis.resize();
      ScrollTrigger.refresh();
    };

    let resizeRaf = 0;
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            window.cancelAnimationFrame(resizeRaf);
            resizeRaf = window.requestAnimationFrame(() => {
              lenis.resize();
              ScrollTrigger.refresh();
            });
          })
        : null;
    ro?.observe(document.body);

    window.addEventListener("load", onLoad);
    window.addEventListener("popstate", onPopState);

    return () => {
      window.cancelAnimationFrame(resizeRaf);
      ro?.disconnect();
      window.removeEventListener("load", onLoad);
      window.removeEventListener("popstate", onPopState);
      lenis.off("scroll", onScroll);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollTo = useCallback(
    (target: number | HTMLElement | string, immediate = false) => {
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const useInstant = immediate || prefersReduced;

      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, {
          immediate: useInstant,
          duration: useInstant ? 0 : 1.15,
        });
        return;
      }
      if (typeof target === "number") {
        window.scrollTo({
          top: target,
          behavior: useInstant ? "instant" : "smooth",
        });
      } else {
        const el =
          typeof target === "string"
            ? document.querySelector<HTMLElement>(target)
            : target;
        el?.scrollIntoView({ behavior: useInstant ? "instant" : "smooth" });
      }
    },
    []
  );

  return (
    <LenisContext.Provider value={{ scrollTo }}>
      {children}
    </LenisContext.Provider>
  );
}
