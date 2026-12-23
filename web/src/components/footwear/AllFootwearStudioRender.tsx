import SoftImage from "@/components/ui/SoftImage";

/** In-house stainless TPU pellet-to-filament extruder — pure white studio plate. */
const TPU_AIR_SRC = "/images/extruder-real.jpg";

/**
 * Flagship TPU AIR manufacturing still under All Footwear —
 * real stainless-steel pellet-to-filament extruder (workshop photo).
 * Pure white studio framing to match the shelf wall above.
 */
export default function AllFootwearStudioRender() {
  return (
    <section
      className="footwear-studio-render bg-[#FFFFFF] px-4 py-10 sm:px-8 sm:py-14"
      aria-labelledby="tpu-air-manufacturing-heading"
    >
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 text-center sm:mb-8">
          <h2
            id="tpu-air-manufacturing-heading"
            className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl"
          >
            TPU AIR, made in-house
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#374151] sm:text-[15px]">
            We manufacture our own foamed TPU AIR on a real stainless-steel
            pellet-to-filament extruder — material science we own end to end for the
            lattice footwear we print on demand.
          </p>
        </div>
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#FFFFFF] ring-1 ring-black/[0.04] sm:rounded-3xl">
          <SoftImage
            src={TPU_AIR_SRC}
            alt="Voronyz in-house stainless-steel TPU pellet-to-filament extruder in the workshop"
            fill
            className="object-contain object-center"
            sizes="(max-width: 1024px) 100vw, 64rem"
          />
        </div>
      </div>
    </section>
  );
}
