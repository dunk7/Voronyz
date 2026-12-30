"use client";

import SoftImage from "@/components/ui/SoftImage";

type Props = {
  className?: string;
};

/**
 * Subtle background gear accent for the homepage Engineering section.
 * Pure decoration — not a product tile, not interactive, not clickable.
 */
export default function EngineeringGearCard({ className = "" }: Props) {
  return (
    <div
      className={`engineering-gear-accent pointer-events-none select-none ${className}`.trim()}
      aria-hidden="true"
    >
      <span className="engineering-gear-accent__spin">
        <SoftImage
          src="/images/extruder-real.jpg"
          alt=""
          fill
          className="object-contain object-center"
          sizes="(max-width: 768px) 28vw, 9rem"
          showLogoPlaceholder={false}
        />
      </span>
    </div>
  );
}
