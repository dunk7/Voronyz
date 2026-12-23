"use client";
import Image from "next/image";
import SoftImage from "@/components/ui/SoftImage";
import Spin360Viewer from "@/components/Spin360Viewer";
import FootwearRecolorImage from "@/components/FootwearRecolorImage";
import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  useLayoutEffect,
} from "react";
import {
  apparelCoverObjectPositionClass,
  apparelGalleryViewLabel,
} from "@/lib/apparel";
import type { FootwearImageRecolor } from "@/lib/footwearRanking";
import { SLIP_ONS_WHITE_AD_IMAGE } from "@/lib/footwear";
import type { Spin360Config } from "@/lib/spin360";
import CarouselChevron from "@/components/icons/CarouselChevron";

type Media = {
  type: "image" | "video" | "spin360";
  src: string;
  alt?: string;
  poster?: string;
  /** Required when type is "spin360" — swap path/count for a sharper set later. */
  spin360?: Spin360Config;
};

export default function V3Gallery({
  media,
  className = "",
  /** Square fills more of the viewport like retail PDPs; landscape is the legacy 4:3 frame. */
  aspect = "square",
  /**
   * Cover crops to fill the frame (apparel / default).
   * Contain shows the full photo — footwear listings use this so tightly
   * framed shots (e.g. the first Recovery Air Slides image) aren't clipped on the sides.
   * Contain slides also get a modest inner inset so the photo corners clear the
   * rounded frame without looking zoomed out. Padding lives on the inner box —
   * percentage padding on the 300%-wide track would triple the inset.
   * Videos ignore contain/inset so they keep a constant full-frame crop.
   */
  fit = "cover",
  /**
   * Recolor black footwear studio stills. Real per-color product photos
   * skip this via PdpGalleryBuyBox (`kind: "none"`).
   */
  imageRecolor,
  /**
   * Recolor for the 360° viewer (and its thumbnail). Kept separate so real
   * color stills can skip recolor while the spin masters still update.
   */
  spinRecolor,
  /** Soft charcoal halo + cool pedestal when White sits on a white stage. */
  whiteStudioContrast = false,
  /**
   * Apparel tee/hoodie PDPs — above-the-fold studio frame, left thumbs,
   * and a visible FRONT | BACK toggle on mobile + desktop.
   */
  apparelStudio = false,
}: {
  media: Media[];
  className?: string;
  aspect?: "square" | "landscape";
  fit?: "cover" | "contain";
  imageRecolor?: FootwearImageRecolor;
  spinRecolor?: FootwearImageRecolor;
  whiteStudioContrast?: boolean;
  apparelStudio?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [fadeKey, setFadeKey] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const active = useMemo(
    () => media[activeIndex] ?? media[0],
    [media, activeIndex]
  );

  const apparelViews = useMemo(() => {
    if (!apparelStudio) return { front: -1, back: -1 };
    let front = -1;
    let back = -1;
    media.forEach((m, i) => {
      if (m.type !== "image") return;
      const label = apparelGalleryViewLabel(m.src);
      if (label === "Front" && front < 0) front = i;
      if (label === "Back" && back < 0) back = i;
    });
    // Fallback: first image = Front, second = Back when labels are missing.
    if (front < 0) {
      const firstImg = media.findIndex((m) => m.type === "image");
      front = firstImg;
    }
    if (back < 0) {
      const secondImg = media.findIndex(
        (m, i) => m.type === "image" && i !== front,
      );
      back = secondImg;
    }
    return { front, back };
  }, [apparelStudio, media]);

  const activeApparelView = useMemo(() => {
    if (!apparelStudio) return null;
    const src = active?.type === "image" ? active.src : "";
    if (!src) {
      if (activeIndex === apparelViews.back) return "Back";
      return "Front";
    }
    const label = apparelGalleryViewLabel(src);
    return label === "Back" ? "Back" : "Front";
  }, [apparelStudio, active, activeIndex, apparelViews.back]);

  // Touch state — all refs, zero re-renders during drag
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const touchDeltaX = useRef(0);
  const isDragging = useRef(false);
  const isHorizontalSwipe = useRef<boolean | null>(null);
  const cachedWidth = useRef(0);
  const animatingRef = useRef(false);
  const pendingIndex = useRef<number | null>(null);
  const safetyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const prevIndex = activeIndex > 0 ? activeIndex - 1 : null;
  const nextIndex = activeIndex < media.length - 1 ? activeIndex + 1 : null;

  // Reset track + dot inline styles after activeIndex commits (runs before paint)
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) {
      track.style.transition = "none";
      track.style.transform = "translate3d(-33.3333%, 0, 0)";
    }
    // Clear inline overrides so React classes take over
    dotRefs.current.forEach((dot) => {
      if (dot) {
        dot.style.width = "";
        dot.style.backgroundColor = "";
        dot.style.boxShadow = "";
        dot.style.transition = "";
      }
    });
  }, [activeIndex]);

  // Commit a pending swipe transition
  const commitTransition = useCallback(() => {
    animatingRef.current = false;
    if (safetyTimer.current) {
      clearTimeout(safetyTimer.current);
      safetyTimer.current = null;
    }
    if (pendingIndex.current !== null) {
      setActiveIndex(pendingIndex.current);
      pendingIndex.current = null;
    }
  }, []);

  // Navigate (arrows, thumbnails, dots — non-swipe)
  const goTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(media.length - 1, index));
      if (clamped !== activeIndex) {
        setActiveIndex(clamped);
        setFadeKey((k) => k + 1);
      }
      animatingRef.current = false;
      pendingIndex.current = null;
      if (safetyTimer.current) clearTimeout(safetyTimer.current);
    },
    [media.length, activeIndex]
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  // Video autoplay
  useEffect(() => {
    if (active?.type === "video" && videoRef.current) {
      const video = videoRef.current;
      const handleLoadedData = () => {
        if (video.paused) video.play().catch(() => {});
      };
      if (video.readyState >= 2) {
        if (video.paused) video.play().catch(() => {});
      } else {
        video.addEventListener("loadeddata", handleLoadedData, { once: true });
      }
      return () => video.removeEventListener("loadeddata", handleLoadedData);
    } else if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
  }, [activeIndex, active]);

  /* ── Touch handlers ─────────────────────────────────────── */

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      // 360 viewer owns horizontal gestures while active (spin + edge/flick escape).
      // Gallery arrows / dots / thumbs remain the tap-based escape hatches.
      if (active?.type === "spin360") return;

      if (animatingRef.current) commitTransition();

      const track = trackRef.current;
      if (track) track.style.transition = "none";

      // Disable dot transitions so they follow the finger
      dotRefs.current.forEach((dot) => {
        if (dot) dot.style.transition = "none";
      });

      cachedWidth.current = containerRef.current?.offsetWidth || 0;
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
      touchDeltaX.current = 0;
      isDragging.current = true;
      isHorizontalSwipe.current = null;
    },
    [active?.type, commitTransition]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (active?.type === "spin360") return;
      if (!isDragging.current) return;

      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;
      const deltaX = currentX - touchStartX.current;
      const deltaY = currentY - touchStartY.current;

      // Lock direction on first significant movement
      if (isHorizontalSwipe.current === null) {
        if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
          isHorizontalSwipe.current = Math.abs(deltaX) > Math.abs(deltaY);
        }
      }

      if (isHorizontalSwipe.current === false) {
        isDragging.current = false;
        return;
      }

      if (isHorizontalSwipe.current) e.preventDefault();

      touchDeltaX.current = deltaX;

      // Rubber-band at edges
      let dx = deltaX;
      if (
        (activeIndex === 0 && deltaX > 0) ||
        (activeIndex === media.length - 1 && deltaX < 0)
      ) {
        dx = deltaX * 0.2;
      }

      // Direct DOM update — no React re-render
      const track = trackRef.current;
      const w = cachedWidth.current;
      if (track) {
        track.style.transform = `translate3d(${-w + dx}px, 0, 0)`;
      }

      // Interpolate circular dots only — skip labeled 360° chips.
      const progress = Math.min(Math.abs(dx) / w, 1);
      const direction = dx < 0 ? 1 : dx > 0 ? -1 : 0;
      const targetIdx = activeIndex + direction;
      const dots = dotRefs.current;
      const isChip = (i: number) => media[i]?.type === "spin360";

      const shadowOn = `0 1px 2px 0 rgba(0,0,0,${0.05 * (1 - progress)})`;
      const shadowIn = `0 1px 2px 0 rgba(0,0,0,${0.05 * progress})`;

      const curDot = dots[activeIndex];
      if (curDot && !isChip(activeIndex)) {
        curDot.style.width = `${24 - 16 * progress}px`;
        curDot.style.backgroundColor = `rgba(255,255,255,${1 - 0.5 * progress})`;
        curDot.style.boxShadow = shadowOn;
      }
      if (
        direction !== 0 &&
        targetIdx >= 0 &&
        targetIdx < media.length &&
        dots[targetIdx] &&
        !isChip(targetIdx)
      ) {
        dots[targetIdx]!.style.width = `${8 + 16 * progress}px`;
        dots[targetIdx]!.style.backgroundColor = `rgba(255,255,255,${0.5 + 0.5 * progress})`;
        dots[targetIdx]!.style.boxShadow = shadowIn;
      }
    },
    [active?.type, activeIndex, media]
  );

  const handleTouchEnd = useCallback(() => {
    if (active?.type === "spin360") return;
    if (!isDragging.current && isHorizontalSwipe.current !== true) return;
    isDragging.current = false;

    const track = trackRef.current;
    if (!track) return;

    const delta = touchDeltaX.current;
    const w = cachedWidth.current;
    touchDeltaX.current = 0;
    isHorizontalSwipe.current = null;

    // No movement — skip animation
    if (delta === 0) {
      track.style.transition = "none";
      track.style.transform = `translate3d(${-w}px, 0, 0)`;
      return;
    }

    // Animate to target position
    const easing = "cubic-bezier(0.25, 1, 0.5, 1)";
    track.style.transition = `transform 320ms ${easing}`;
    animatingRef.current = true;

    // Enable dot transitions to match the slide animation
    const dots = dotRefs.current;
    dots.forEach((dot) => {
      if (dot) dot.style.transition = `all 320ms ${easing}`;
    });

    const threshold = 50;

    const shadowActive = "0 1px 2px 0 rgba(0,0,0,0.05)";
    const shadowNone = "0 1px 2px 0 rgba(0,0,0,0)";
    const isChip = (i: number) => media[i]?.type === "spin360";
    const setDotInactive = (i: number) => {
      if (!dots[i] || isChip(i)) return;
      dots[i]!.style.width = "8px";
      dots[i]!.style.backgroundColor = "rgba(255,255,255,0.5)";
      dots[i]!.style.boxShadow = shadowNone;
    };
    const setDotActive = (i: number) => {
      if (!dots[i] || isChip(i)) return;
      dots[i]!.style.width = "24px";
      dots[i]!.style.backgroundColor = "rgba(255,255,255,1)";
      dots[i]!.style.boxShadow = shadowActive;
    };

    if (delta < -threshold && activeIndex < media.length - 1) {
      track.style.transform = `translate3d(${-2 * w}px, 0, 0)`;
      pendingIndex.current = activeIndex + 1;
      setDotInactive(activeIndex);
      setDotActive(activeIndex + 1);
    } else if (delta > threshold && activeIndex > 0) {
      track.style.transform = `translate3d(0px, 0, 0)`;
      pendingIndex.current = activeIndex - 1;
      setDotInactive(activeIndex);
      setDotActive(activeIndex - 1);
    } else {
      track.style.transform = `translate3d(${-w}px, 0, 0)`;
      pendingIndex.current = null;
      setDotActive(activeIndex);
      const bounceTarget = delta < 0 ? activeIndex + 1 : activeIndex - 1;
      if (bounceTarget >= 0 && bounceTarget < media.length) {
        setDotInactive(bounceTarget);
      }
    }

    // Safety fallback if transitionend doesn't fire
    safetyTimer.current = setTimeout(commitTransition, 400);
  }, [active?.type, activeIndex, media, commitTransition]);

  const handleTransitionEnd = useCallback(
    (e: React.TransitionEvent) => {
      if (e.propertyName !== "transform") return;
      commitTransition();
    },
    [commitTransition]
  );

  /* ── Render helpers ─────────────────────────────────────── */

  const imageFitClass = (src: string) =>
    fit === "contain"
      ? "object-contain object-center"
      : `object-cover ${apparelCoverObjectPositionClass(src)}`;
  // Pixel inset (not %) so it matches the frame radius and is not tripled by the 300% track.
  // Apparel studio frame is height-capped — light inset + bottom clearance for Front/Back overlay.
  const containInnerPad = apparelStudio
    ? "p-2 sm:p-3 pb-14 sm:pb-14"
    : "p-4 sm:p-5 lg:p-6";
  const innerPadFor = (m: Media | undefined) =>
    fit === "contain" && (m?.type === "image" || m?.type === "spin360")
      ? containInnerPad
      : "";

  const resolveRecolorToken = useCallback((spec?: FootwearImageRecolor) => {
    if (!spec || spec.kind === "none") return null;
    if (spec.kind === "recolor" || spec.kind === "lighten") return spec.color;
    if (spec.kind === "whiten") return "white";
    return null;
  }, []);

  const recolorHex = useMemo(
    () => resolveRecolorToken(imageRecolor),
    [imageRecolor, resolveRecolorToken],
  );
  const spinRecolorHex = useMemo(
    () => resolveRecolorToken(spinRecolor) ?? recolorHex,
    [spinRecolor, recolorHex, resolveRecolorToken],
  );

  const renderMedia = (m: Media, index: number, isActive: boolean) => {
    if (m.type === "spin360" && m.spin360) {
      // Only mount the interactive viewer on the active slide to keep preload scoped.
      if (!isActive) {
        return spinRecolorHex ? (
          <FootwearRecolorImage
            src={m.src}
            alt={m.alt || "360 degree product view"}
            color={spinRecolorHex}
            fill
            className="object-contain object-center pointer-events-none"
            draggable={false}
          />
        ) : (
          <SoftImage
            src={m.src}
            alt={m.alt || "360 degree product view"}
            fill
            className="object-contain object-center pointer-events-none"
            loading="lazy"
            sizes="(max-width: 1024px) 100vw, 75vw"
            draggable={false}
          />
        );
      }
      return (
        <Spin360Viewer
          config={m.spin360}
          alt={m.alt || "360 degree product view — drag to spin"}
          // Frames preload only while this slide is selected (lazy until then).
          productSlug="v3-slides"
          recolorColor={spinRecolorHex}
          // Escape hatch: edge swipe / flick / Alt+arrows leave 360 for other photos.
          canNavigatePrev={activeIndex > 0}
          canNavigateNext={activeIndex < media.length - 1}
          onGalleryNavigate={(direction) => {
            if (direction === "prev") goPrev();
            else goNext();
          }}
        />
      );
    }
    if (m.type === "image") {
      // Real white product photo — never recolor it.
      const skipRecolor = m.src === SLIP_ONS_WHITE_AD_IMAGE;
      const whiteClass = whiteStudioContrast ? " v3-gallery-white-silhouette" : "";
      if (!skipRecolor && recolorHex) {
        return (
          <FootwearRecolorImage
            key={`${m.src}-${recolorHex}`}
            src={m.src}
            alt={m.alt || "Product image"}
            color={recolorHex}
            fill
            className={`${imageFitClass(m.src)} pointer-events-none${whiteClass}`}
            priority={index <= 1}
            draggable={false}
          />
        );
      }
      return (
        <SoftImage
          key={m.src}
          src={m.src}
          alt={m.alt || "Product image"}
          fill
          className={`${imageFitClass(m.src)} pointer-events-none${whiteClass}`}
          priority={index <= 1}
          loading={index <= 2 ? "eager" : "lazy"}
          decoding={index <= 2 ? "sync" : "async"}
          sizes="(max-width: 1024px) 100vw, 75vw"
          draggable={false}
        />
      );
    }
    return (
      <video
        ref={isActive ? videoRef : undefined}
        src={m.src}
        poster={m.poster}
        className="h-full w-full object-cover object-center pointer-events-none bg-neutral-50"
        preload="auto"
        playsInline
        muted
        loop
        autoPlay
      />
    );
  };

  const showFrontBackToggle =
    apparelStudio && apparelViews.front >= 0 && apparelViews.back >= 0;

  const stageClass = apparelStudio
    ? `pdp-gallery__stage relative w-full overflow-hidden group select-none bg-white${
        whiteStudioContrast ? " v3-gallery-white-stage" : ""
      }`
    : `relative w-full overflow-hidden rounded-[2px] ring-1 ring-black/5 group select-none ${
        fit === "contain"
          ? whiteStudioContrast
            ? "v3-gallery-white-stage bg-white"
            : "bg-white"
          : "bg-white"
      } ${aspect === "landscape" ? "aspect-[4/3]" : "aspect-square"}`;

  const renderNavButtons = (opts?: { mobileRow?: boolean }) => {
    if (media.length <= 1) return null;
    const mobileRow = Boolean(opts?.mobileRow);
    const visibility = (atEnd: boolean) =>
      atEnd
        ? "opacity-0 pointer-events-none"
        : active?.type === "spin360"
          ? "opacity-95"
          : mobileRow
            ? "opacity-95"
            : "opacity-80 sm:opacity-0 sm:group-hover:opacity-100";
    return (
      <>
        <button
          type="button"
          onClick={goPrev}
          className={`pdp-gallery__nav pdp-gallery__nav--prev ${
            mobileRow ? "" : "absolute left-2 sm:left-3"
          } z-30 flex items-center justify-center w-10 h-10 rounded-[2px] border border-[#e5e5e5] bg-white text-neutral-900 shadow-none transition-all duration-150 hover:bg-[#0b0b0d] hover:border-[#0b0b0d] hover:text-white active:scale-95 ${visibility(
            activeIndex === 0,
          )}`}
          aria-label="Previous image"
        >
          <CarouselChevron direction="prev" />
        </button>
        <button
          type="button"
          onClick={goNext}
          className={`pdp-gallery__nav pdp-gallery__nav--next ${
            mobileRow ? "" : "absolute right-2 sm:right-3"
          } z-30 flex items-center justify-center w-10 h-10 rounded-[2px] border border-[#e5e5e5] bg-white text-neutral-900 shadow-none transition-all duration-150 hover:bg-[#0b0b0d] hover:border-[#0b0b0d] hover:text-white active:scale-95 ${visibility(
            activeIndex === media.length - 1,
          )}`}
          aria-label="Next image"
        >
          <CarouselChevron direction="next" />
        </button>
      </>
    );
  };

  const galleryShell = (
      <>
      {/* Fade-in for non-swipe navigation (arrows / thumbnails) */}
      <style jsx>{`
        @keyframes gallery-fade-in {
          from {
            opacity: 0.7;
          }
          to {
            opacity: 1;
          }
        }
        .gallery-enter {
          animation: gallery-fade-in 150ms ease-out both;
        }
      `}</style>

      {/* Viewport — apparel uses height-capped studio frame; else square retail PDPs.
          Mobile: arrows live in a row BELOW the stage so they never cover the shoe toe. */}
      <div className="pdp-gallery__viewport relative w-full">
      <div
        ref={containerRef}
        className={stageClass}
        data-footwear-white-stage={fit === "contain" ? "" : undefined}
        style={{ touchAction: "pan-y pinch-zoom" }}
        onTouchStart={active?.type === "spin360" ? undefined : handleTouchStart}
        onTouchMove={active?.type === "spin360" ? undefined : handleTouchMove}
        onTouchEnd={active?.type === "spin360" ? undefined : handleTouchEnd}
      >
        {/* Slide track — single GPU-composited layer */}
        <div
          ref={trackRef}
          className="absolute top-0 left-0 flex h-full"
          style={{
            width: "300%",
            transform: "translate3d(-33.3333%, 0, 0)",
            willChange: "transform",
          }}
          onTransitionEnd={handleTransitionEnd}
        >
          {/* Previous slide */}
          <div
            className="relative h-full flex-shrink-0"
            style={{ width: "33.3333%" }}
          >
            <div className={`relative h-full w-full box-border ${innerPadFor(prevIndex !== null ? media[prevIndex] : undefined)}`}>
              {prevIndex !== null && renderMedia(media[prevIndex], prevIndex, false)}
            </div>
          </div>

          {/* Active slide */}
          <div
            key={fadeKey}
            className="relative h-full flex-shrink-0 gallery-enter"
            style={{ width: "33.3333%" }}
          >
            <div className={`relative h-full w-full box-border ${innerPadFor(active)}`}>
              {renderMedia(active, activeIndex, true)}
            </div>
          </div>

          {/* Next slide */}
          <div
            className="relative h-full flex-shrink-0"
            style={{ width: "33.3333%" }}
          >
            <div className={`relative h-full w-full box-border ${innerPadFor(nextIndex !== null ? media[nextIndex] : undefined)}`}>
              {nextIndex !== null && renderMedia(media[nextIndex], nextIndex, false)}
            </div>
          </div>
        </div>

        {/* Desktop overlay arrows (hidden on mobile — see nav row below stage). */}
        <div className="pdp-gallery__nav-overlay hidden sm:contents">
          {renderNavButtons()}
        </div>

        {/* Image counter / 360 badge */}
        {media.length > 1 && (
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-30 flex items-center gap-1.5">
            {active?.type === "spin360" ? (
              <div className="bg-black/55 backdrop-blur-md text-white text-[10px] font-semibold tracking-[0.14em] px-2 py-1 rounded-[2px]">
                360°
              </div>
            ) : null}
            <div className="bg-black/50 backdrop-blur-md text-white text-xs font-medium px-2.5 py-1 rounded-[2px] tabular-nums">
              {activeIndex + 1} / {media.length}
            </div>
          </div>
        )}

        {/* Mobile dot indicators — skip on apparel (FRONT|BACK toggle replaces them) */}
        {media.length > 1 && !apparelStudio && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex sm:hidden items-center gap-1.5">
            {media.map((m, i) =>
              m.type === "spin360" ? (
                <button
                  key={i}
                  ref={(el) => { dotRefs.current[i] = el; }}
                  onClick={() => goTo(i)}
                  className={`rounded-full transition-all duration-300 px-1.5 h-5 text-[9px] font-semibold tracking-[0.12em] ${
                    i === activeIndex
                      ? "bg-white text-neutral-900 shadow-sm"
                      : "bg-white/50 text-neutral-900/80"
                  }`}
                  aria-label="Show 360 degree view"
                >
                  360°
                </button>
              ) : (
                <button
                  key={i}
                  ref={(el) => { dotRefs.current[i] = el; }}
                  onClick={() => goTo(i)}
                  className={`rounded-full transition-all duration-300 ${
                    i === activeIndex
                      ? "w-6 h-2 bg-white shadow-sm"
                      : "w-2 h-2 bg-white/50"
                  }`}
                  aria-label={`Go to image ${i + 1}`}
                />
              ),
            )}
          </div>
        )}

        {showFrontBackToggle ? (
          <div
            className="pdp-gallery__view-toggle"
            role="group"
            aria-label="Front or back view"
          >
            <button
              type="button"
              aria-pressed={activeApparelView === "Front"}
              onClick={() => goTo(apparelViews.front)}
            >
              Front
            </button>
            <button
              type="button"
              aria-pressed={activeApparelView === "Back"}
              onClick={() => goTo(apparelViews.back)}
            >
              Back
            </button>
          </div>
        ) : null}
      </div>

      {/* Mobile: arrows below the shoe frame so Next never covers the toe. */}
      {media.length > 1 ? (
        <div className="pdp-gallery__nav-row relative mt-2 flex sm:hidden items-center justify-between px-0.5">
          {renderNavButtons({ mobileRow: true })}
        </div>
      ) : null}
      </div>

      {/* Thumbnail strip — horizontal desktop row (apparel uses left strip outside) */}
      {media.length > 1 && !apparelStudio ? (
        <div className="mt-3 hidden min-h-[5.5rem] sm:flex flex-row overflow-x-auto gap-2.5 px-0.5 py-2 scrollbar-thin scrollbar-thumb-neutral-300 scrollbar-track-transparent">
          {media.map((m, i) => {
            const apparelView =
              m.type === "image" && /\/products\/apparel\//.test(m.src)
                ? apparelGalleryViewLabel(m.src)
                : null;
            const thumbFitContain = fit === "contain" || m.type === "spin360";
            return (
              <button
                key={`thumb-${m.type}-${m.src}`}
                onClick={() => goTo(i)}
                className={`group/thumb relative aspect-square w-20 min-h-20 overflow-hidden ring-1 transition-all duration-200 flex-shrink-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2 ${
                  fit === "contain" ? "rounded-[2px] bg-white" : "rounded-[2px]"
                } ${
                  i === activeIndex
                    ? "ring-2 ring-black shadow-sm"
                    : "ring-black/10 hover:ring-black/30"
                }`}
                aria-label={
                  m.type === "spin360"
                    ? "Show 360 degree view"
                    : apparelView
                      ? `Show ${apparelView} view`
                      : `Show media ${i + 1}`
                }
              >
                {m.type === "image" || m.type === "spin360" ? (
                  <>
                    {m.type === "image" &&
                    m.src !== SLIP_ONS_WHITE_AD_IMAGE &&
                    recolorHex ? (
                      <FootwearRecolorImage
                        src={m.src}
                        alt={m.alt || "Thumb"}
                        color={recolorHex}
                        fill
                        className={`${
                          thumbFitContain
                            ? "object-contain object-center bg-white"
                            : `object-cover ${apparelCoverObjectPositionClass(m.src)}`
                        } transition-transform duration-200 group-hover/thumb:scale-105`}
                        draggable={false}
                      />
                    ) : m.type === "spin360" && spinRecolorHex ? (
                      <FootwearRecolorImage
                        src={m.src}
                        alt={m.alt || "Thumb"}
                        color={spinRecolorHex}
                        fill
                        className="object-contain object-center bg-white transition-transform duration-200 group-hover/thumb:scale-105"
                        draggable={false}
                      />
                    ) : (
                      <Image
                        src={m.src}
                        alt={m.alt || "Thumb"}
                        fill
                        className={`${
                          thumbFitContain
                            ? "object-contain object-center bg-white"
                            : `object-cover ${apparelCoverObjectPositionClass(m.src)}`
                        } transition-transform duration-200 group-hover/thumb:scale-105`}
                        loading={i < 4 ? "eager" : "lazy"}
                        decoding={i < 4 ? "sync" : "async"}
                        sizes="80px"
                        draggable={false}
                      />
                    )}
                    {m.type === "spin360" ? (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex justify-center bg-gradient-to-t from-black/55 to-transparent pb-1.5 pt-4">
                        <span className="rounded bg-white/95 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.14em] text-neutral-900">
                          360°
                        </span>
                      </div>
                    ) : apparelView ? (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex justify-center bg-gradient-to-t from-black/45 to-transparent pb-1.5 pt-4">
                        <span className="rounded-[2px] bg-white/95 px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.12em] uppercase text-neutral-900">
                          {apparelView}
                        </span>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="relative h-full w-full">
                    {m.poster ? (
                      <Image
                        src={m.poster}
                        alt="Video poster"
                        fill
                        className="object-cover object-center"
                        loading="lazy"
                        sizes="80px"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-neutral-100 text-xs text-neutral-500">
                        Video
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/70 backdrop-blur-sm">
                        <svg
                          className="h-3.5 w-3.5 text-white ml-0.5"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      ) : null}
      </>
  );

  if (apparelStudio) {
    return (
      <div className={`pdp-gallery w-full ${className}`}>
        <div className="pdp-gallery__frame">
          {/* Thumbs column first in DOM for left strip; CSS grid places them left. */}
          {media.length > 1 ? (
            <div className="pdp-gallery__thumbs order-first" aria-label="Product views">
              {media.map((m, i) => {
                const apparelView =
                  m.type === "image" ? apparelGalleryViewLabel(m.src) : null;
                return (
                  <button
                    key={`side-thumb-${m.type}-${m.src}`}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-pressed={i === activeIndex}
                    className={`pdp-gallery__thumb group/thumb${
                      i === activeIndex ? " is-active" : ""
                    }`}
                    aria-label={
                      apparelView
                        ? `Show ${apparelView} view`
                        : `Show media ${i + 1}`
                    }
                  >
                    {m.type === "image" || m.type === "spin360" ? (
                      <Image
                        src={m.src}
                        alt={m.alt || "Thumb"}
                        fill
                        className="object-contain object-center bg-white"
                        loading={i < 4 ? "eager" : "lazy"}
                        decoding={i < 4 ? "sync" : "async"}
                        sizes="68px"
                        draggable={false}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-neutral-100 text-[10px] uppercase tracking-wider text-neutral-500">
                        Video
                      </div>
                    )}
                    {apparelView ? (
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] bg-white/90 py-0.5 text-center text-[8px] font-bold uppercase tracking-[0.12em] text-neutral-900">
                        {apparelView}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="hidden sm:block" aria-hidden />
          )}
          <div className="min-w-0">
            {/* Re-render stage only — thumbs already above for grid */}
            {galleryShell}
          </div>
        </div>
      </div>
    );
  }

  return <div className={`w-full ${className}`}>{galleryShell}</div>;
}
