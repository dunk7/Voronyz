"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import Link from "next/link";
import {
  SHOWROOM_APPAREL_RAIL,
  showroomApparelHref,
  showroomApparelRailById,
} from "@/lib/showroom";
import { formatCentsAsCurrency } from "@/lib/money";
import { footwearColorLabel } from "@/lib/footwearColors";
import CarouselChevron from "@/components/icons/CarouselChevron";

type Props = {
  active: boolean;
};

/** Spring / damped motion toward a fractional active index. */
const SPRING = 0.14;
const DAMPING = 0.78;
const SETTLE_EPS = 0.0012;
const VELOCITY_SNAP = 0.55;

function tagPrice(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function isMobileViewport() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 639px)").matches;
}

/** SNUG-style coverflow from fractional offset `o` from the active index. */
function styleFromOffset(o: number, mobile: boolean) {
  const angle = mobile ? 22 : 26;
  const slot = mobile ? 108 : 148;
  const rotateY = clamp(o, -2.2, 2.2) * -angle;
  const abs = Math.abs(o);
  const translateX = o * slot;
  const translateZ = -abs * 90;
  const scale =
    abs < 0.001
      ? 1.18
      : Math.max(0.72, 0.94 - 0.08 * Math.max(0, abs - 1));
  const opacity = Math.max(0.55, 1 - 0.12 * abs);
  const zIndex = Math.round(100 - abs * 12);
  return { rotateY, scale, translateX, translateZ, opacity, zIndex };
}

export default function ApparelRack({ active }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const visualRefs = useRef<Map<string, HTMLSpanElement>>(new Map());
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const initialIndex = Math.max(
    0,
    Math.min(
      Math.floor((SHOWROOM_APPAREL_RAIL.length - 1) / 2),
      SHOWROOM_APPAREL_RAIL.length - 1,
    ),
  );
  const indexRef = useRef(initialIndex);
  const velocityRef = useRef(0);
  const targetIndexRef = useRef(initialIndex);
  const draggingRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startIndex: number;
    lastX: number;
    lastT: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const rafRef = useRef(0);
  const loopingRef = useRef(false);
  const mobileRef = useRef(false);
  const focusIdRef = useRef(SHOWROOM_APPAREL_RAIL[initialIndex]?.id ?? "");

  const [focusId, setFocusId] = useState<string>(
    SHOWROOM_APPAREL_RAIL[initialIndex]?.id ??
      SHOWROOM_APPAREL_RAIL[0]?.id ??
      "",
  );

  const pieces = SHOWROOM_APPAREL_RAIL;
  const focused = showroomApparelRailById(focusId) ?? pieces[0] ?? null;
  const maxIndex = Math.max(0, pieces.length - 1);

  const setItemRef = useCallback((id: string, node: HTMLDivElement | null) => {
    if (node) itemRefs.current.set(id, node);
    else itemRefs.current.delete(id);
  }, []);

  const setVisualRef = useCallback((id: string, node: HTMLSpanElement | null) => {
    if (node) visualRefs.current.set(id, node);
    else visualRefs.current.delete(id);
  }, []);

  const applyAll = useCallback(
    (frac: number) => {
      const mobile = mobileRef.current;
      pieces.forEach((piece, i) => {
        const o = i - frac;
        const m = styleFromOffset(o, mobile);
        const visual = visualRefs.current.get(piece.id);
        const node = itemRefs.current.get(piece.id);
        if (visual) {
          visual.style.transform = `translate3d(${m.translateX}px,0,${m.translateZ}px) rotateY(${m.rotateY}deg) scale(${m.scale})`;
          visual.style.opacity = String(m.opacity);
        }
        if (node) {
          node.style.zIndex = String(m.zIndex);
        }
      });

      // Caption syncs to nearest center piece — no debounce lag.
      const nearest = clamp(Math.round(frac), 0, maxIndex);
      const nearestId = pieces[nearest]?.id ?? "";
      if (nearestId && nearestId !== focusIdRef.current) {
        focusIdRef.current = nearestId;
        setFocusId(nearestId);
      }
    },
    [maxIndex, pieces],
  );

  const tick = useCallback(() => {
    loopingRef.current = true;

    if (!draggingRef.current) {
      const target = targetIndexRef.current;
      const cur = indexRef.current;
      const force = (target - cur) * SPRING;
      velocityRef.current = (velocityRef.current + force) * DAMPING;
      indexRef.current = cur + velocityRef.current;

      if (
        Math.abs(target - indexRef.current) < SETTLE_EPS &&
        Math.abs(velocityRef.current) < SETTLE_EPS
      ) {
        indexRef.current = target;
        velocityRef.current = 0;
      }
    }

    indexRef.current = clamp(indexRef.current, 0, maxIndex);
    applyAll(indexRef.current);

    const settling =
      Math.abs(targetIndexRef.current - indexRef.current) > SETTLE_EPS ||
      Math.abs(velocityRef.current) > SETTLE_EPS ||
      draggingRef.current;

    if (settling) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      loopingRef.current = false;
      rafRef.current = 0;
    }
  }, [applyAll, maxIndex]);

  const kickLoop = useCallback(() => {
    if (loopingRef.current) return;
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const snapTo = useCallback(
    (index: number, withVelocity = false) => {
      const next = clamp(Math.round(index), 0, maxIndex);
      targetIndexRef.current = next;
      if (!withVelocity) {
        // Keep current velocity for natural settle; only clear when hard-jumping.
      }
      kickLoop();
    },
    [kickLoop, maxIndex],
  );

  useEffect(() => {
    if (!active) return;
    mobileRef.current = isMobileViewport();
    const idx = clamp(
      Math.floor((pieces.length - 1) / 2),
      0,
      Math.max(0, pieces.length - 1),
    );
    const id = pieces[idx]?.id;
    if (!id) return;
    focusIdRef.current = id;
    setFocusId(id);
    indexRef.current = idx;
    targetIndexRef.current = idx;
    velocityRef.current = 0;
    // Apply immediately + next frame so first paint isn't an untransformed stack.
    applyAll(idx);
    requestAnimationFrame(() => applyAll(idx));
  }, [active, applyAll, pieces]);

  useEffect(() => {
    if (!active) return;
    const onResize = () => {
      mobileRef.current = isMobileViewport();
      applyAll(indexRef.current);
      kickLoop();
    };
    window.addEventListener("resize", onResize);
    kickLoop();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      loopingRef.current = false;
      window.removeEventListener("resize", onResize);
    };
  }, [active, applyAll, kickLoop]);

  const scrollByDir = useCallback(
    (dir: -1 | 1) => {
      snapTo(targetIndexRef.current + dir);
    },
    [snapTo],
  );

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollByDir(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollByDir(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, scrollByDir]);

  const onWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      if (Math.abs(e.deltaY) < 2 && Math.abs(e.deltaX) < 2) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      // Nudge fractional index; spring snaps after brief settle.
      indexRef.current = clamp(indexRef.current + delta * 0.0045, 0, maxIndex);
      targetIndexRef.current = clamp(
        Math.round(indexRef.current + Math.sign(delta) * 0.15),
        0,
        maxIndex,
      );
      velocityRef.current = delta * 0.0008;
      kickLoop();
    },
    [kickLoop, maxIndex],
  );

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest(".thrifting-nav, .thrifting-cta, .thrifting-shop")) return;
    draggingRef.current = true;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startIndex: indexRef.current,
      lastX: e.clientX,
      lastT: performance.now(),
      moved: false,
    };
    velocityRef.current = 0;
    try {
      stageRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 6) drag.moved = true;
    if (!drag.moved) return;

    const width = stageRef.current?.clientWidth || 360;
    const slot = Math.max(width * 0.22, 96);
    const next = clamp(drag.startIndex - dx / slot, 0, maxIndex);
    indexRef.current = next;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastT);
    const vx = (e.clientX - drag.lastX) / dt;
    velocityRef.current = -vx * (slot / 16);
    drag.lastX = e.clientX;
    drag.lastT = now;
    applyAll(next);
    kickLoop();
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (stageRef.current?.hasPointerCapture?.(e.pointerId)) {
      stageRef.current.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      const projected = indexRef.current + velocityRef.current * VELOCITY_SNAP;
      snapTo(projected, true);
    }
    dragRef.current = null;
    kickLoop();
  };

  function onPieceClick(e: ReactMouseEvent<HTMLAnchorElement>, index: number) {
    if (suppressClickRef.current || dragRef.current?.moved) {
      e.preventDefault();
      return;
    }
    const id = pieces[index]?.id;
    if (id && id !== focusIdRef.current) {
      e.preventDefault();
      snapTo(index);
    }
  }

  if (!active || pieces.length === 0) return null;

  return (
    <div className="thrifting">
      <header className="thrifting-header">
        <p className="thrifting-kicker">
          <span>New Collection</span>
          <span className="thrifting-kicker__sep" aria-hidden>
            |
          </span>
          <span>Apparel</span>
        </p>
      </header>

      <div className="thrifting-stage" data-apparel-white-stage="" ref={stageRef}>
        <button
          type="button"
          className="thrifting-nav thrifting-nav--prev"
          aria-label="Previous apparel"
          onClick={() => scrollByDir(-1)}
        >
          <CarouselChevron direction="prev" />
        </button>
        <button
          type="button"
          className="thrifting-nav thrifting-nav--next"
          aria-label="Next apparel"
          onClick={() => scrollByDir(1)}
        >
          <CarouselChevron direction="next" />
        </button>

        <div
          className="thrifting-scroll"
          onWheel={onWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="thrifting-track">
            <div
              className="thrifting-pieces"
              role="list"
              aria-label="Apparel collection"
            >
              {pieces.map((piece, index) => {
                const light =
                  piece.color === "white" ||
                  piece.color === "grey" ||
                  piece.color === "gray";
                const whiteTee =
                  piece.color === "white" &&
                  !piece.productSlug.includes("hoodie") &&
                  !/hoodie|sweater|fleece/i.test(piece.name);
                const href = showroomApparelHref(piece);
                const hoodie =
                  piece.productSlug.includes("hoodie") ||
                  /hoodie|sweater|fleece/i.test(piece.name);

                return (
                  <div
                    key={piece.id}
                    ref={(node) => setItemRef(piece.id, node)}
                    role="listitem"
                    className={[
                      "thrifting-piece",
                      hoodie ? "thrifting-piece--hoodie" : "thrifting-piece--tee",
                      whiteTee ? "thrifting-piece--white-tee" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <Link
                      href={href}
                      className="thrifting-piece__hit"
                      onClick={(e) => onPieceClick(e, index)}
                      aria-label={`Shop ${piece.name} ${footwearColorLabel(piece.color)}, ${tagPrice(piece.priceCents)}`}
                    >
                      <span
                        className="thrifting-piece__visual"
                        ref={(node) => setVisualRef(piece.id, node)}
                      >
                        <span
                          className={`thrifting-garment${light ? " thrifting-garment--light" : ""}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={piece.frontImage}
                            alt=""
                            width={480}
                            height={640}
                            draggable={false}
                            loading="eager"
                            decoding="sync"
                            fetchPriority="high"
                          />
                          <span className="thrifting-floor-shadow" aria-hidden />
                          <span className="thrifting-contact-shadow" aria-hidden />
                        </span>
                      </span>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="thrifting-caption">
        {focused ? (
          <>
            <p className="thrifting-caption__name">
              {focused.name}
              {" — "}
              {footwearColorLabel(focused.color)}
              <span className="thrifting-caption__price">
                {" "}
                {tagPrice(focused.priceCents)}
              </span>
            </p>
            <Link href="/apparel" className="thrifting-cta">
              View All Apparel
            </Link>
          </>
        ) : null}
      </div>

      <div className="thrifting-bar">
        <p className="thrifting-tagline">
          Heavyweight cotton &amp; fleece. Cut oversized. Built to last.
        </p>
        <Link href="/apparel" className="thrifting-shop">
          Shop the Collection →
        </Link>
      </div>
    </div>
  );
}
