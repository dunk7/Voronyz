"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import FootwearRecolorImage from "@/components/FootwearRecolorImage";

type Props = {
  angles: string[];
  alt: string;
  color?: string | null;
  supportsRecolor?: boolean;
  className?: string;
};

/**
 * Interactive product turntable using transparent PNG cutouts.
 * Drag across multi-angle frames + subtle parallax tilt — no white studio boxes.
 */
export default function TurntableViewer({
  angles,
  alt,
  color,
  supportsRecolor = false,
  className = "",
}: Props) {
  const frames = angles.length > 0 ? angles : [];
  const framesKey = frames.join("|");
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

  // Reset immediately when the frame set changes (e.g. colorway swap).
  useEffect(() => {
    setIndex(0);
    indexRef.current = 0;
    setTilt({ x: 0, y: 0 });
  }, [framesKey]);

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
            className="showroom-product__img absolute inset-0 m-auto h-full w-full object-contain"
            draggable={false}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            className="showroom-product__img absolute inset-0 m-auto h-full w-full object-contain"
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
