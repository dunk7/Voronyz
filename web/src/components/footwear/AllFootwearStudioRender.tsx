import SoftImage from "@/components/ui/SoftImage";

const TPU_AIR_SRC = "/images/extruder-real.jpg";

/**
 * Flagship TPU AIR manufacturing still under All Footwear —
 * real stainless-steel pellet-to-filament extruder (workshop photo).
 * Pure white studio framing to match the shelf wall above.
 */
export default function AllFootwearStudioRender() {
  return (
    <section
      className="footwear-studio-render relative isolate overflow-hidden px-4 py-10 sm:px-8 sm:py-14"
      style={{ background: "#ffffff" }}
      aria-labelledby="tpu-air-manufacturing-heading"
    >
      <div
        className="tech-grid tech-grid--arch pointer-events-none absolute inset-0 opacity-60"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, #000 0%, transparent 10%, transparent 90%, #000 100%), linear-gradient(to bottom, #000 0%, transparent 12%, transparent 88%, #000 100%)",
          maskImage:
            "linear-gradient(to right, #000 0%, transparent 10%, transparent 90%, #000 100%), linear-gradient(to bottom, #000 0%, transparent 12%, transparent 88%, #000 100%)",
        }}
        aria-hidden
      />
      <div className="relative z-[1] mx-auto w-full max-w-5xl">
        <div className="mb-6 text-center sm:mb-8">
          <h2
            id="tpu-air-manufacturing-heading"
            className="text-2xl font-semibold uppercase tracking-tight text-neutral-900 sm:text-3xl"
          >
            TPU AIR, made in-house
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm uppercase leading-relaxed tracking-wide text-neutral-600 sm:text-[15px]">
            We manufacture our own foamed TPU AIR on a real stainless-steel
            pellet-to-filament extruder — material science we own end to end for the
            lattice footwear we print on demand.
          </p>
        </div>
        <div className="relative aspect-video w-full overflow-hidden bg-white ring-1 ring-black/[0.04] sm:rounded-sm">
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
