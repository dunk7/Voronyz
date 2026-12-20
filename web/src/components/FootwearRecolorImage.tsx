"use client";

import { useEffect, useRef, useState } from "react";
import {
  recolorSrcToObjectUrl,
  recolorTargetForColor,
} from "@/lib/footwearRecolor";

type Props = {
  src: string;
  alt: string;
  color?: string | null;
  className?: string;
  /** match SoftImage/fill behavior when parent is `relative` */
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
  draggable?: boolean;
};

const globalCache = new Map<string, string>();

/**
 * Displays a studio/360 master, optionally recolored to the selected body color.
 * Holds the previous decoded frame until the new color has fully loaded (no flash).
 */
export default function FootwearRecolorImage({
  src,
  alt,
  color,
  className = "",
  fill = false,
  priority = false,
  draggable = false,
}: Props) {
  const needsRecolor = Boolean(recolorTargetForColor(color));
  const [displaySrc, setDisplaySrc] = useState(src);
  const [fadeSrc, setFadeSrc] = useState<string | null>(null);
  const genRef = useRef(0);

  useEffect(() => {
    if (!needsRecolor || !color) {
      setFadeSrc(null);
      setDisplaySrc(src);
      return;
    }
    const gen = ++genRef.current;
    let cancelled = false;
    (async () => {
      try {
        const url = await recolorSrcToObjectUrl(src, color, globalCache);
        if (cancelled || genRef.current !== gen) return;
        // Decode off-DOM before swapping so the previous color stays visible.
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = url;
        });
        if (cancelled || genRef.current !== gen) return;
        setFadeSrc(null);
        setDisplaySrc(url);
      } catch {
        if (!cancelled && genRef.current === gen) {
          setFadeSrc(null);
          setDisplaySrc(src);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [src, color, needsRecolor]);

  // Reset instantly when returning to black / original.
  useEffect(() => {
    if (!needsRecolor) {
      setFadeSrc(null);
      setDisplaySrc(src);
    }
  }, [src, needsRecolor]);

  const imgClass = fill
    ? `absolute inset-0 h-full w-full ${className}`
    : className;

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={displaySrc}
        alt={alt}
        draggable={draggable}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        className={imgClass}
      />
      {fadeSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fadeSrc}
          alt=""
          aria-hidden
          draggable={false}
          className={`${imgClass} pointer-events-none opacity-0`}
        />
      ) : null}
    </>
  );
}
