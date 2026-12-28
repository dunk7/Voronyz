"use client";

import Link from "next/link";
import SoftImage from "@/components/ui/SoftImage";
import { EXTRUDER_GEAR_MARK } from "@/components/engineering/ExtruderGallery";

type Props = {
  href?: string;
  className?: string;
  /** Compact title under the mark. Keep mysterious. */
  title?: string;
};

/**
 * Clean minimal 2D gear entry card — opens the stealth hardware concept reveal.
 */
export default function EngineeringGearCard({
  href = "/accessories/concept",
  className = "",
  title = "Concept",
}: Props) {
  return (
    <Link
      href={href}
      prefetch
      className={`group block outline-none cursor-pointer transition-all duration-200 active:scale-[0.98] ${className}`.trim()}
      aria-label="Open hardware concept"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[2px] bg-white ring-1 ring-black/5 shadow-[0_10px_28px_rgba(18,18,20,0.05)] transition-all duration-300 group-hover:shadow-xl group-hover:ring-black/10">
        <span className="absolute inset-[12%] sm:inset-[14%]">
          <span className="relative block h-full w-full">
            <SoftImage
              src={EXTRUDER_GEAR_MARK.src}
              alt={EXTRUDER_GEAR_MARK.alt}
              fill
              className="object-contain object-center transition-transform duration-500 group-hover:scale-[1.04]"
              sizes="(max-width: 768px) 42vw, 18rem"
              showLogoPlaceholder={false}
            />
          </span>
        </span>
      </div>
      <div className="mt-4 px-0.5">
        <h3 className="text-[15px] font-bold text-[#111111] transition-colors group-hover:text-black line-clamp-2">
          {title}
        </h3>
      </div>
    </Link>
  );
}
