"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ALIEN_NEON_GREEN_LABEL,
  ALIEN_NEON_GREEN_SWATCH,
} from "@/lib/footwearColors";

/**
 * Flagship homepage hero — one large Recovery Air Slides studio render
 * (real Voronoi foam texture) on technical obsidian. Optional colorway dots
 * swap Black / Alien Green / White. Brand wordmark stays in the navbar.
 */

type SlideColor = "black" | "green" | "white";

const SLIDES: Record<
  SlideColor,
  { src: string; alt: string; label: string; swatch: string }
> = {
  black: {
    src: "/images/hero/slides/black-front-34.webp",
    alt: "Voronyz Recovery Air Slides in Black — one-piece 3D-printed TPU with Voronoi foam lattice",
    label: "Black",
    swatch: "#1a1a1a",
  },
  green: {
    src: "/images/hero/slides/green-front-34.webp",
    alt: `Voronyz Recovery Air Slides in ${ALIEN_NEON_GREEN_LABEL} — one-piece 3D-printed TPU with Voronoi foam lattice`,
    label: ALIEN_NEON_GREEN_LABEL,
    swatch: ALIEN_NEON_GREEN_SWATCH,
  },
  white: {
    src: "/images/hero/slides/white-front-34.webp",
    alt: "Voronyz Recovery Air Slides in White — one-piece 3D-printed TPU with Voronoi foam lattice",
    label: "White",
    swatch: "#f3f3f3",
  },
};

const COLOR_ORDER: SlideColor[] = ["black", "green", "white"];

export default function HomeEditorialHero() {
  const [color, setColor] = useState<SlideColor>("black");
  const slide = SLIDES[color];

  return (
    <section
      className="home-editorial-hero tech-obsidian"
      aria-label="3D-printed footwear"
    >
      <div className="tech-grid" aria-hidden />
      <div className="home-editorial-hero__glow" aria-hidden />

      <div className="home-editorial-hero__visual">
        <div className="home-editorial-hero__stage">
          <div className="home-editorial-hero__shadow" aria-hidden />
          <Image
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            width={1688}
            height={976}
            priority
            fetchPriority="high"
            quality={85}
            sizes="(max-width: 640px) 94vw, (max-width: 1024px) 78vw, 920px"
            className="home-editorial-hero__product"
          />
        </div>

        <div
          className="home-editorial-hero__swatches"
          role="group"
          aria-label="Recovery Air Slides color"
        >
          {COLOR_ORDER.map((id) => {
            const option = SLIDES[id];
            const selected = id === color;
            return (
              <button
                key={id}
                type="button"
                className={`home-editorial-hero__swatch${
                  selected ? " home-editorial-hero__swatch--active" : ""
                }`}
                aria-label={option.label}
                aria-pressed={selected}
                onClick={() => setColor(id)}
              >
                <span
                  className="home-editorial-hero__swatch-dot"
                  style={{ backgroundColor: option.swatch }}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="home-editorial-hero__inner">
        <p className="home-editorial-hero__eyebrow">
          <span aria-hidden>— </span>Step Into the Future
        </p>
        <h1 className="home-editorial-hero__title">3D-printed footwear</h1>
        <p className="home-editorial-hero__sub">
          Footwear built for unmatched comfort, durability, and fit.
        </p>
        <Link href="/products" className="home-editorial-hero__cta">
          Shop Footwear
        </Link>
      </div>
    </section>
  );
}
