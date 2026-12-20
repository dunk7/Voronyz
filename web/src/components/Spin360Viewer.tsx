"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  type Spin360Config,
  spin360FrameSrc,
  spin360WrapIndex,
} from "@/lib/spin360";
import {
  type GalleryNavDirection,
  spin360EdgeSwipeDirection,
  spin360FlickAwayDirection,
  spin360PointerZone,
} from "@/lib/spin360Gestures";
import { trackViewer360Drag } from "@/lib/analyticsClient";
import {
  recolorSrcToObjectUrl,
  recolorTargetForColor,
} from "@/lib/footwearRecolor";

type Props = {
  config: Spin360Config;
  alt?: string;
  className?: string;
  /** Pixels of horizontal drag per frame. Lower = more sensitive. */
  pixelsPerFrame?: number;
  /** Product slug for analytics (defaults to v3-slides). */
  productSlug?: string;
  /** Gallery can go to the previous slide (enables edge / flick escape). */
  canNavigatePrev?: boolean;
  /** Gallery can go to the next slide (enables edge / flick escape). */
  canNavigateNext?: boolean;
  /** Leave the 360 slide for another gallery photo. */
  onGalleryNavigate?: (direction: GalleryNavDirection) => void;
  /**
   * Body color hex/name for live recolor of black 360 masters.
   * Black / unset leaves original graded frames untouched.
   */
  recolorColor?: string | null;
};

/**
 * Lightweight drag-to-spin image-sequence viewer (no 3D libs).
 * Horizontal drag / trackpad / arrows rotate; vertical page scroll stays free.
 *
 * Gallery escape (so users aren't trapped on this slide):
 * - Swipe from the left/right edge strips → prev/next photo
 * - Fast full-width flick → prev/next photo
 * - Parent should also expose on-screen arrows (especially on mobile)
 */
export default function Spin360Viewer({
  config,
  alt = "360 degree product view — drag to spin",
  className = "",
  pixelsPerFrame = 8,
  productSlug = "v3-slides",
  canNavigatePrev = false,
  canNavigateNext = false,
  onGalleryNavigate,
  recolorColor = null,
}: Props) {
  const frameCount = Math.max(1, config.frameCount);
  const rootRef = useRef<HTMLDivElement>(null);
  const recolorCacheRef = useRef<Map<string, string>>(new Map());
  const needsRecolor = Boolean(recolorTargetForColor(recolorColor));

  const [frame, setFrame] = useState(0);
  const [displaySrc, setDisplaySrc] = useState(() => spin360FrameSrc(config, 0));
  const [hintVisible, setHintVisible] = useState(true);

  const frameRef = useRef(0);
  const loadedRef = useRef<Set<number>>(new Set([0]));
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const lastXRef = useRef(0);
  const lastYRef = useRef(0);
  const lastTRef = useRef(0);
  const accumRef = useRef(0);
  const velocityRef = useRef(0);
  const axisLockRef = useRef<"x" | "y" | null>(null);
  const draggingRef = useRef(false);
  const modeRef = useRef<"spin" | "edge-nav">("spin");
  const framesSpunRef = useRef(0);
  const navigatedRef = useRef(false);
  const inertiaRafRef = useRef<number | null>(null);
  const interactedRef = useRef(false);

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current != null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  }, []);

  const markInteracted = useCallback(() => {
    if (interactedRef.current) return;
    interactedRef.current = true;
    setHintVisible(false);
    trackViewer360Drag(productSlug);
  }, [productSlug]);

  const commitFrame = useCallback(
    (next: number) => {
      const wrapped = spin360WrapIndex(next, frameCount);
      frameRef.current = wrapped;
      setFrame(wrapped);
    },
    [frameCount],
  );

  const nudgeByPixels = useCallback(
    (dx: number) => {
      if (!Number.isFinite(dx) || dx === 0) return;
      // Drag right → earlier frames (object turns with the hand).
      accumRef.current += -dx;
      const steps = Math.trunc(accumRef.current / pixelsPerFrame);
      if (steps === 0) return;
      accumRef.current -= steps * pixelsPerFrame;
      framesSpunRef.current += Math.abs(steps);
      commitFrame(frameRef.current + steps);
    },
    [commitFrame, pixelsPerFrame],
  );

  const leaveGallery = useCallback(
    (direction: GalleryNavDirection) => {
      if (navigatedRef.current || !onGalleryNavigate) return;
      navigatedRef.current = true;
      draggingRef.current = false;
      pointerIdRef.current = null;
      axisLockRef.current = null;
      stopInertia();
      onGalleryNavigate(direction);
    },
    [onGalleryNavigate, stopInertia],
  );

  const startInertia = useCallback(() => {
    stopInertia();
    let v = velocityRef.current;
    if (Math.abs(v) < 0.05) return;

    const tick = () => {
      v *= 0.92;
      if (Math.abs(v) < 0.04) {
        velocityRef.current = 0;
        inertiaRafRef.current = null;
        return;
      }
      nudgeByPixels(v * 16);
      velocityRef.current = v;
      inertiaRafRef.current = requestAnimationFrame(tick);
    };
    inertiaRafRef.current = requestAnimationFrame(tick);
  }, [nudgeByPixels, stopInertia]);

  const resolveFrameUrl = useCallback(
    async (index: number) => {
      const base = spin360FrameSrc(config, index);
      if (!needsRecolor || !recolorColor) return base;
      return recolorSrcToObjectUrl(base, recolorColor, recolorCacheRef.current);
    },
    [config, needsRecolor, recolorColor],
  );

  // Progressive preload once selected/mounted: frame 0, neighbors, then the rest.
  useEffect(() => {
    let cancelled = false;
    loadedRef.current = new Set([0]);
    frameRef.current = 0;
    setFrame(0);

    const loadIndex = (index: number) =>
      new Promise<void>((resolve) => {
        const i = spin360WrapIndex(index, frameCount);
        if (loadedRef.current.has(i)) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (!cancelled) loadedRef.current.add(i);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = spin360FrameSrc(config, i);
      });

    (async () => {
      // Show frame 0 (recolored if needed) ASAP — hold previous display until ready.
      try {
        const first = await resolveFrameUrl(0);
        if (cancelled) return;
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = first;
        });
        if (!cancelled) setDisplaySrc(first);
      } catch {
        if (!cancelled) setDisplaySrc(spin360FrameSrc(config, 0));
      }

      await loadIndex(0);
      if (cancelled) return;

      const near = [1, frameCount - 1, 2, frameCount - 2, 3, frameCount - 3];
      for (const offset of near) {
        if (cancelled) return;
        await loadIndex(offset);
        if (needsRecolor && recolorColor) {
          try {
            await resolveFrameUrl(offset);
          } catch {
            /* ignore */
          }
        }
      }

      for (let i = 0; i < frameCount; i++) {
        if (cancelled) return;
        if (loadedRef.current.has(i)) {
          if (needsRecolor && recolorColor) {
            try {
              await resolveFrameUrl(i);
            } catch {
              /* ignore */
            }
          }
          continue;
        }
        await loadIndex(i);
        if (needsRecolor && recolorColor) {
          try {
            await resolveFrameUrl(i);
          } catch {
            /* ignore */
          }
        }
        // Yield so drag stays responsive while the rest stream in.
        await new Promise((r) => setTimeout(r, 0));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [config, frameCount, needsRecolor, recolorColor, resolveFrameUrl]);

  // Hold the last decoded frame until the requested frame is ready — avoids blank flashes.
  useEffect(() => {
    let cancelled = false;
    const url = spin360FrameSrc(config, frame);

    const apply = async () => {
      if (!loadedRef.current.has(frame)) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            loadedRef.current.add(frame);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        });
      }
      if (cancelled) return;
      try {
        const next = await resolveFrameUrl(frame);
        if (cancelled || frameRef.current !== frame) return;
        // Decode before swap so the previous color/frame stays on screen.
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = next;
        });
        if (!cancelled && frameRef.current === frame) setDisplaySrc(next);
      } catch {
        if (!cancelled && frameRef.current === frame) setDisplaySrc(url);
      }
    };

    void apply();
    return () => {
      cancelled = true;
    };
  }, [config, frame, resolveFrameUrl]);

  useEffect(() => () => stopInertia(), [stopInertia]);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      stopInertia();
      pointerIdRef.current = e.pointerId;
      draggingRef.current = true;
      navigatedRef.current = false;
      axisLockRef.current = null;
      framesSpunRef.current = 0;
      startXRef.current = e.clientX;
      lastXRef.current = e.clientX;
      lastYRef.current = e.clientY;
      lastTRef.current = performance.now();
      velocityRef.current = 0;
      accumRef.current = 0;

      const rect = e.currentTarget.getBoundingClientRect();
      const zone = spin360PointerZone(e.clientX, rect.left, rect.width);
      const edgeNavEnabled = Boolean(onGalleryNavigate) && (canNavigatePrev || canNavigateNext);
      modeRef.current =
        edgeNavEnabled && zone !== "center" ? "edge-nav" : "spin";

      // Do not capture yet. Vertical page scroll must stay free until a
      // horizontal spin/gallery intent is confirmed.
    },
    [canNavigateNext, canNavigatePrev, onGalleryNavigate, stopInertia],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || pointerIdRef.current !== e.pointerId) return;
      if (navigatedRef.current) return;

      const dx = e.clientX - lastXRef.current;
      const dy = e.clientY - lastYRef.current;
      const totalDx = e.clientX - startXRef.current;

      if (axisLockRef.current === null) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        // Ties and vertical-dominant moves belong to page scroll.
        axisLockRef.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (axisLockRef.current === "y") {
          // Vertical intent — release immediately so the page can scroll.
          // Never preventDefault / stopPropagation on this path.
          draggingRef.current = false;
          pointerIdRef.current = null;
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            /* already released */
          }
          return;
        }
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* capture unsupported */
        }
        if (modeRef.current === "spin") markInteracted();
      }

      if (axisLockRef.current !== "x") return;

      e.preventDefault();
      e.stopPropagation();

      const now = performance.now();
      const dt = Math.max(1, now - lastTRef.current);
      velocityRef.current = dx / dt; // px per ms
      lastXRef.current = e.clientX;
      lastYRef.current = e.clientY;
      lastTRef.current = now;

      if (modeRef.current === "edge-nav") {
        const dir = spin360EdgeSwipeDirection(totalDx, {
          canNavigatePrev,
          canNavigateNext,
        });
        if (dir) {
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            /* already released */
          }
          leaveGallery(dir);
        }
        return;
      }

      nudgeByPixels(dx);
    },
    [
      canNavigateNext,
      canNavigatePrev,
      leaveGallery,
      markInteracted,
      nudgeByPixels,
    ],
  );

  const endPointer = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (pointerIdRef.current !== e.pointerId) return;
      const wasHorizontal = axisLockRef.current === "x";
      const totalDx = e.clientX - startXRef.current;
      const mode = modeRef.current;
      const spun = framesSpunRef.current;
      const releaseVelocity = velocityRef.current;

      draggingRef.current = false;
      pointerIdRef.current = null;
      axisLockRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }

      if (navigatedRef.current) return;

      if (mode === "edge-nav" && wasHorizontal) {
        e.stopPropagation();
        const dir = spin360EdgeSwipeDirection(totalDx, {
          canNavigatePrev,
          canNavigateNext,
        });
        if (dir) leaveGallery(dir);
        return;
      }

      if (wasHorizontal) {
        e.stopPropagation();

        // Center-area flick away: only when the user barely spun (clear photo change intent).
        if (
          onGalleryNavigate &&
          spun < 3 &&
          (canNavigatePrev || canNavigateNext)
        ) {
          const flick = spin360FlickAwayDirection(totalDx, releaseVelocity, {
            canNavigatePrev,
            canNavigateNext,
          });
          if (flick) {
            leaveGallery(flick);
            return;
          }
        }

        // Convert px/ms → px per ~16ms frame for inertia steps.
        velocityRef.current *= 16;
        startInertia();
      }
    },
    [
      canNavigateNext,
      canNavigatePrev,
      leaveGallery,
      onGalleryNavigate,
      startInertia,
    ],
  );

  // Native wheel listener: vertical deltas always pass through to page scroll.
  // Only clearly horizontal trackpad / shift+wheel may preventDefault.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      // Vertical (or vertical-dominant) wheel must never be trapped.
      if (!e.shiftKey && absY >= absX) return;
      if (absX < 1 && !(e.shiftKey && absY > 0)) return;

      const dx = e.shiftKey && absX < absY ? e.deltaY : e.deltaX;
      e.preventDefault();
      e.stopPropagation();
      stopInertia();
      markInteracted();
      nudgeByPixels(dx);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [markInteracted, nudgeByPixels, stopInertia]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        // Alt/Meta+arrow leaves the 360 slide for gallery navigation.
        if ((e.altKey || e.metaKey) && onGalleryNavigate) {
          e.preventDefault();
          e.stopPropagation();
          const dir: GalleryNavDirection =
            e.key === "ArrowLeft" ? "prev" : "next";
          if (dir === "prev" && canNavigatePrev) leaveGallery("prev");
          if (dir === "next" && canNavigateNext) leaveGallery("next");
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        stopInertia();
        markInteracted();
        commitFrame(frameRef.current + (e.key === "ArrowLeft" ? -1 : 1));
      } else if (e.key === "Home") {
        e.preventDefault();
        stopInertia();
        commitFrame(0);
      }
    },
    [
      canNavigateNext,
      canNavigatePrev,
      commitFrame,
      leaveGallery,
      markInteracted,
      onGalleryNavigate,
      stopInertia,
    ],
  );

  return (
    <div
      ref={rootRef}
      role="img"
      tabIndex={0}
      aria-label={alt}
      aria-roledescription="360 degree image viewer"
      className={`relative h-full w-full touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:ring-inset ${className}`}
      style={{ touchAction: "pan-y pinch-zoom" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onKeyDown={onKeyDown}
    >
      {/* Fixed square intrinsic size avoids layout shift while frames swap. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={displaySrc}
        alt=""
        width={1000}
        height={1000}
        draggable={false}
        decoding="async"
        fetchPriority="auto"
        className="pointer-events-none absolute inset-0 h-full w-full object-contain object-center"
      />

      {hintVisible && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center transition-opacity duration-500"
          aria-hidden
        >
          <div className="inline-flex max-w-[min(100%,20rem)] flex-col items-center gap-1 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm sm:flex-row sm:gap-2">
            <span className="inline-flex items-center gap-2">
              <svg
                className="h-4 w-4 shrink-0 opacity-95"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 12H3" />
                <path d="M5 10l-2 2 2 2" />
                <path d="M17 12h4" />
                <path d="M19 10l2 2-2 2" />
                <path d="M8.5 7.5a6.5 6.5 0 0111.2 3" />
                <path d="M15.5 16.5a6.5 6.5 0 01-11.2-3" />
              </svg>
              <span>Drag to spin</span>
              <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.12em]">
                360°
              </span>
            </span>
            {(canNavigatePrev || canNavigateNext) && onGalleryNavigate ? (
              <span className="text-[10px] font-normal tracking-normal text-white/80">
                Edges or arrows for more photos
              </span>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
