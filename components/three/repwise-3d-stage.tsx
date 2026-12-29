"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useTheme } from "@/components/layout/theme-provider";

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

interface Repwise3DStageProps {
  mode: "scroll" | "orbit";
  onAvailabilityChange?: (available: boolean) => void;
}

export function Repwise3DStage({
  mode,
  onAvailabilityChange,
}: Repwise3DStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const themeRef = useRef(theme);
  const modeRef = useRef(mode);
  const onAvailabilityRef = useRef(onAvailabilityChange);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    onAvailabilityRef.current = onAvailabilityChange;
  }, [onAvailabilityChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduceMotion = e.matches;
    };
    motionQuery.addEventListener("change", onMotionChange);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
      onAvailabilityRef.current?.(true);
    } catch {
      motionQuery.removeEventListener("change", onMotionChange);
      onAvailabilityRef.current?.(false);
      return;
    }

    const getSize = () => ({
      width: Math.max(1, container.clientWidth || window.innerWidth),
      height: Math.max(1, container.clientHeight || window.innerHeight),
    });

    const initSize = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initSize.width, initSize.height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBg =
      themeRef.current === "dark"
        ? new THREE.Color("#090b0e")
        : new THREE.Color("#f3f5f7");
    scene.background = initialBg.clone();
    const fog = new THREE.FogExp2(initialBg.getHex(), 0.045);
    scene.fog = fog;

    const startPos = new THREE.Vector3(0.15, 2.2, 9.2);
    const startTarget = new THREE.Vector3(0.0, 1.55, -1.6);
    const endPos = new THREE.Vector3(-1.45, 3.15, 5.5);
    const endTarget = new THREE.Vector3(0.15, 1.4, -1.8);

    const camera = new THREE.PerspectiveCamera(
      38,
      initSize.width / initSize.height,
      0.1,
      70
    );
    camera.position.copy(startPos);
    camera.lookAt(startTarget);

    // OrbitControls for optional Free 3D Orbit inside the hero
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.copy(startTarget);
    controls.enabled = modeRef.current === "orbit";

    // Minimal Architectural Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x262c34, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf6ffe4, 1.85);
    keyLight.position.set(-5, 9, 8);
    scene.add(keyLight);

    const voltRimLight = new THREE.PointLight(0xb8f227, 4.2, 20, 1.6);
    voltRimLight.position.set(-2.8, 3.8, 0.5);
    scene.add(voltRimLight);

    // Shared PBR Materials
    const matteObsidian = new THREE.MeshStandardMaterial({
      color: 0x171a20,
      roughness: 0.36,
      metalness: 0.62,
    });
    const brushedSteel = new THREE.MeshStandardMaterial({
      color: 0xc8d0da,
      roughness: 0.24,
      metalness: 0.88,
    });
    const voltAnodized = new THREE.MeshStandardMaterial({
      color: 0xb8f227,
      emissive: 0x629a0e,
      emissiveIntensity: 0.38,
      roughness: 0.28,
      metalness: 0.42,
    });
    const architecturalSlate = new THREE.MeshStandardMaterial({
      color: 0x222731,
      roughness: 0.44,
      metalness: 0.46,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === "dark" ? 0x0c0f14 : 0xe9edf2,
      roughness: 0.78,
      metalness: 0.14,
    });

    // Studio Floor & Subtle Precision Grid
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    scene.add(floor);

    const grid = new THREE.GridHelper(36, 30, 0x9aa4b2, 0xd4dbe3);
    grid.position.y = 0.006;
    const gridMats = Array.isArray(grid.material)
      ? grid.material
      : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.24;
    });
    scene.add(grid);

    // =========================================================================
    // CLEAN HERO SCULPTURE: Calibrated Olympic Barbell + Subtle Floor Accents
    // =========================================================================
    const heroGroup = new THREE.Group();
    heroGroup.position.set(0, 1.55, -1.8);
    scene.add(heroGroup);

    const barShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 4.6, 24),
      brushedSteel
    );
    barShaft.rotation.z = Math.PI / 2;
    heroGroup.add(barShaft);

    [-1.48, -1.72, 1.48, 1.72].forEach((xPos, idx) => {
      const isOuter = idx === 1 || idx === 3;
      const radius = isOuter ? 0.56 : 0.74;
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 0.13, 40),
        matteObsidian
      );
      plate.rotation.z = Math.PI / 2;
      plate.position.x = xPos;
      heroGroup.add(plate);

      const trimRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.78, 0.022, 14, 48),
        voltAnodized
      );
      trimRing.rotation.y = Math.PI / 2;
      trimRing.position.x = xPos + (xPos > 0 ? 0.068 : -0.068);
      heroGroup.add(trimRing);
    });

    // Minimal low-profile studio floor accents (uncluttered perimeter framing)
    function createHexDumbbell(scale = 1) {
      const db = new THREE.Group();
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.54, 16),
        brushedSteel
      );
      handle.rotation.z = Math.PI / 2;
      db.add(handle);

      [-0.34, 0.34].forEach((x) => {
        const hexHead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.22, 6),
          matteObsidian
        );
        hexHead.rotation.z = Math.PI / 2;
        hexHead.position.x = x;
        db.add(hexHead);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.235, 6),
          voltAnodized
        );
        cap.rotation.z = Math.PI / 2;
        cap.position.x = x;
        db.add(cap);
      });
      db.scale.setScalar(scale);
      return db;
    }

    const dbLeft = createHexDumbbell(0.95);
    dbLeft.position.set(-3.1, 0.35, -0.4);
    dbLeft.rotation.set(0.15, 0.65, -0.08);
    scene.add(dbLeft);

    const kettlebell = new THREE.Group();
    const kbBell = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 28, 22),
      matteObsidian
    );
    const kbBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.07, 24),
      architecturalSlate
    );
    kbBase.position.y = -0.32;
    const kbHandle = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.048, 16, 32, Math.PI * 1.15),
      brushedSteel
    );
    kbHandle.position.y = 0.31;
    kbHandle.rotation.z = -Math.PI * 0.075;
    const kbBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.355, 0.018, 12, 44),
      voltAnodized
    );
    kbBand.rotation.x = Math.PI / 2;
    kettlebell.add(kbBell, kbBase, kbHandle, kbBand);
    kettlebell.position.set(3.25, 0.42, -0.5);
    kettlebell.rotation.y = -0.5;
    scene.add(kettlebell);

    // Subtle Ambient Studio Motes
    const particleCount = 65;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      positions[i * 3] = (r1 - 0.5) * 16;
      positions[i * 3 + 1] = 0.6 + r2 * 4.6;
      positions[i * 3 + 2] = 3 - r3 * 10;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );
    const particleMat = new THREE.PointsMaterial({
      color: 0xb8f227,
      size: 0.045,
      transparent: true,
      opacity: 0.42,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const curPos = startPos.clone();
    const curTarget = startTarget.clone();
    const goalPos = new THREE.Vector3();
    const goalTarget = new THREE.Vector3();
    const finalPos = new THREE.Vector3();
    const tempOffset = new THREE.Vector3();
    const spherical = new THREE.Spherical();
    const targetBgColor = new THREE.Color();
    const targetFloorColor = new THREE.Color();

    let curFov = 38;
    let pointerX = 0;
    let pointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;

    function onPointerMove(e: PointerEvent) {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    }

    function onResize() {
      const { width, height } = getSize();
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let prevMode = modeRef.current;
    let isFirstFrame = true;

    function animate() {
      rafId = window.requestAnimationFrame(animate);

      // Pause GPU rendering when the entire hero scroll track leaves the viewport
      const trackEl =
        container?.closest<HTMLElement>("[data-hero-scroll-track]") ??
        container;
      const trackRect = trackEl?.getBoundingClientRect();
      if (trackRect && trackRect.bottom < -120) {
        clock.getDelta();
        return;
      }

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Normalized scroll progress across the extended hero runway [0..1]
      const trackHeight = Math.max(
        1,
        trackEl?.offsetHeight || window.innerHeight
      );
      const heroProgress = clamp(window.scrollY / trackHeight, 0, 1);
      const smoothP = heroProgress * heroProgress * (3 - 2 * heroProgress);

      const isDark = themeRef.current === "dark";
      targetBgColor.set(isDark ? "#090b0e" : "#f3f5f7");
      targetFloorColor.set(isDark ? "#0d1016" : "#e8ecf1");
      const bgLerp = isFirstFrame ? 1 : 1 - Math.exp(-dt * 5.5);

      (scene.background as THREE.Color).lerp(targetBgColor, bgLerp);
      fog.color.copy(scene.background as THREE.Color);
      fog.density = lerp(fog.density, isDark ? 0.045 : 0.042, bgLerp);
      floorMat.color.lerp(targetFloorColor, bgLerp);
      hemiLight.intensity = lerp(
        hemiLight.intensity,
        isDark ? 0.72 : 1.35,
        bgLerp
      );
      keyLight.intensity = lerp(keyLight.intensity, isDark ? 1.6 : 2.15, bgLerp);
      voltRimLight.intensity = lerp(
        voltRimLight.intensity,
        isDark ? 5.2 : 2.2,
        bgLerp
      );
      gridMats.forEach((m) => {
        m.opacity = lerp(m.opacity, isDark ? 0.14 : 0.28, bgLerp);
      });

      // Gentle living studio hover + scroll-linked sculptural drift
      if (!reduceMotion) {
        heroGroup.position.y =
          1.55 + Math.sin(elapsed * 0.85) * 0.07 + smoothP * 0.22;
        heroGroup.rotation.y =
          Math.sin(elapsed * 0.35) * 0.1 + smoothP * 0.48;
        dbLeft.position.x = -3.1 - smoothP * 0.45;
        dbLeft.rotation.y = 0.65 + Math.cos(elapsed * 0.45) * 0.12 + smoothP * 0.4;
        kettlebell.position.x = 3.25 + smoothP * 0.45;
        kettlebell.rotation.y = -0.5 + Math.sin(elapsed * 0.4) * 0.14 - smoothP * 0.35;
        particles.rotation.y = elapsed * 0.02 + smoothP * 0.25;
      }

      if (modeRef.current !== prevMode) {
        prevMode = modeRef.current;
        controls.enabled = modeRef.current === "orbit";
        if (modeRef.current === "orbit") {
          controls.target.copy(curTarget);
          controls.update();
        } else {
          curPos.copy(camera.position);
          curTarget.copy(controls.target);
        }
      }

      if (modeRef.current === "orbit") {
        controls.update();
      } else {
        if (reduceMotion) {
          goalPos.copy(startPos);
          goalTarget.copy(startTarget);
        } else {
          goalPos.lerpVectors(startPos, endPos, smoothP);
          goalTarget.lerpVectors(startTarget, endTarget, smoothP);
        }
        const goalFov = reduceMotion ? 38 : lerp(38, 45, smoothP);

        const damp =
          reduceMotion || isFirstFrame ? 1 : 1 - Math.exp(-dt * 6.5);
        curPos.lerp(goalPos, damp);
        curTarget.lerp(goalTarget, damp);
        curFov = lerp(curFov, goalFov, damp);

        // Mouse-synced 3D camera micro-orbit
        const pDamp = 1 - Math.exp(-dt * 4.8);
        smoothPointerX = lerp(smoothPointerX, reduceMotion ? 0 : pointerX, pDamp);
        smoothPointerY = lerp(smoothPointerY, reduceMotion ? 0 : pointerY, pDamp);

        tempOffset.copy(curPos).sub(curTarget);
        spherical.setFromVector3(tempOffset);
        spherical.theta -= smoothPointerX * 0.14;
        spherical.phi = clamp(
          spherical.phi - smoothPointerY * 0.055,
          0.35,
          Math.PI * 0.48
        );
        tempOffset.setFromSpherical(spherical);
        finalPos.copy(curTarget).add(tempOffset);

        camera.position.copy(finalPos);
        camera.lookAt(curTarget);
        if (Math.abs(camera.fov - curFov) > 0.02) {
          camera.fov = curFov;
          camera.updateProjectionMatrix();
        }
      }

      isFirstFrame = false;
      renderer.render(scene, camera);
    }

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      motionQuery.removeEventListener("change", onMotionChange);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      controls.dispose();

      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.LineSegments
        ) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden={mode !== "orbit"}
      className={
        mode === "orbit"
          ? "absolute inset-0 z-30 cursor-grab active:cursor-grabbing"
          : "absolute inset-0 z-0 pointer-events-none"
      }
    />
  );
}
