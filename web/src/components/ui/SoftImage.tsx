"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/ui/LogoLoader";

type SoftImageProps = Omit<ImageProps, "onLoad" | "onLoadingComplete"> & {
  /** Show logo mark while the image is decoding */
  showLogoPlaceholder?: boolean;
  /** Dark (default) or light logo on the placeholder */
  placeholderTone?: "dark" | "light";
};

function srcToKey(src: ImageProps["src"]): string {
  return typeof src === "string" ? src : JSON.stringify(src);
}

/**
 * Instant-feel image: soft Voronyz mark while decoding (no opaque block),
 * then a fast fade-in once the image is ready. Does not delay fetch.
 *
 * Resets load state whenever `src` changes so reused instances
 * (e.g. gallery slides / product grids) never show the previous image.
 * Also detects already-cached images (onLoad may not fire).
 */
export default function SoftImage({
  className = "",
  showLogoPlaceholder = false,
  placeholderTone = "dark",
  alt,
  src,
  ...props
}: SoftImageProps) {
  const srcKey = srcToKey(src);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loaded = loadedSrc === srcKey;
  const manageFade = showLogoPlaceholder;
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;
    if (el.complete && el.naturalWidth > 0) {
      setLoadedSrc(srcKey);
    }
  }, [srcKey]);

  return (
    <>
      {manageFade && !loaded && (
        <div
          className="absolute inset-0 z-[1] flex items-center justify-center pointer-events-none bg-transparent"
          aria-hidden="true"
        >
          <LogoMark
            size={36}
            tone={placeholderTone}
            className="opacity-20 bg-transparent"
          />
        </div>
      )}
      <Image
        key={srcKey}
        {...props}
        ref={imgRef}
        src={src}
        alt={alt}
        onLoad={() => setLoadedSrc(srcKey)}
        /* Prefer sync decode so black cutouts never flash a grey empty stage. */
        decoding={props.decoding ?? "sync"}
        className={
          manageFade
            ? `transition-opacity duration-300 ease-out ${
                loaded ? "opacity-100" : "opacity-0"
              } ${className}`
            : className
        }
      />
    </>
  );
}
