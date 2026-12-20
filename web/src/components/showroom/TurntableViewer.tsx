"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import FootwearRecolorImage from "@/components/FootwearRecolorImage";
import Spin360Viewer from "@/components/Spin360Viewer";
import type { Spin360Config } from "@/lib/spin360";

type Props = {
  angles: string[];
  alt: string;
  color?: string | null;
  supportsRecolor?: boolean;
  spin360?: Spin360Config;
  className?: string;
};

/**
 * Interactive product turntable:
 * - Recovery Air Slides → real 360 image sequence when available
 * - Others → drag across multi-angle studio / CAD frames + subtle parallax tilt
 */
export default function TurntableViewer({
  angles,
  alt,
  color,
  supportsRecolor = false,
  spin360,
  className = "",
}: Props) {
  const frames = angles.length > 0 ? angles : [];
  const [index, setIndex] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [hint, setHint] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const accumRef = useRef(0);
  const indexRef = useRef(0);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    setIndex(0);
    setTilt({ x: 0, y: 0 });
  }, [frames[0], spin360?.basePath]);

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    pointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
    accumRef.current = 0;
    rootRef.current?.setPointerCapture(e.pointerId);
    setHint(false);
  }, []);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (pointerIdRef.current !== e.pointerId) return;
      const dx = e.clientX - startXRef.current;
      startXRef.current = e.clientX;
      accumRef.current += dx;

      const rect = rootRef.current?.getBoundingClientRect();
      if (rect) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        setTilt({
          x: Math.max(-8, Math.min(8, -ny * 8)),
          y: Math.max(-10, Math.min(10, nx * 10)),
        });
      }

      if (frames.length <= 1) return;
      const step = 28;
      while (accumRef.current >= step) {
        accumRef.current -= step;
        const next = (indexRef.current + 1) % frames.length;
        indexRef.current = next;
        setIndex(next);
      }
      while (accumRef.current <= -step) {
        accumRef.current += step;
        const next = (indexRef.current - 1 + frames.length) % frames.length;
        indexRef.current = next;
        setIndex(next);
      }
    },
    [frames.length]
  );

  const onPointerUp = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    try {
      rootRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }, []);

  if (spin360) {
    return (
      <div className={`showroom-turntable ${className}`}>
        <Spin360Viewer
          config={spin360}
          alt={alt}
          productSlug="v3-slides"
          recolorColor={supportsRecolor ? color : null}
          className="h-full w-full"
        />
      </div>
    );
  }

  const src = frames[index] ?? frames[0];
  if (!src) return null;

  return (
    <div
      ref={rootRef}
      className={`showroom-turntable ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="img"
      aria-label={`${alt}. Drag to rotate.`}
    >
      <div
        className="relative h-full w-full"
        style={{
          transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: pointerIdRef.current == null ? "transform 0.45s ease" : undefined,
        }}
      >
        {supportsRecolor ? (
          <FootwearRecolorImage
            src={src}
            alt={alt}
            color={color}
            fill
            className="object-contain"
            draggable={false}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            className="showroom-product__img absolute inset-0 m-auto"
            draggable={false}
          />
        )}
      </div>
      {hint && frames.length > 1 ? (
        <span className="showroom-turntable__hint">Drag to spin</span>
      ) : null}
    </div>
  );
}
