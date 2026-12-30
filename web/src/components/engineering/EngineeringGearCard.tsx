"use client";

import SoftImage from "@/components/ui/SoftImage";

const GEAR_MARK = {
  src: "/images/extruder-real.jpg",
  alt: "",
} as const;

type Props = {
  className?: string;
};

/**
 * Decorative 2D gear mark beside Filament on the homepage Engineering section.
 * Not interactive — no link, click handler, or hover affordance.
 */
export default function EngineeringGearCard({ className = "" }: Props) {
  return (
    <div
      className={`block select-none pointer-events-none ${className}`.trim()}
      aria-hidden="true"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[2px] bg-white ring-1 ring-black/5 shadow-[0_10px_28px_rgba(18,18,20,0.05)]">
        <span className="absolute inset-[12%] sm:inset-[14%]">
          <span className="relative block h-full w-full">
            <SoftImage
              src={GEAR_MARK.src}
              alt={GEAR_MARK.alt}
              fill
              className="object-contain object-center"
              sizes="(max-width: 768px) 42vw, 18rem"
              showLogoPlaceholder={false}
            />
          </span>
        </span>
      </div>
    </div>
  );
}
