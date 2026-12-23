import ExtruderGallery from "@/components/engineering/ExtruderGallery";

/**
 * Flagship TPU AIR manufacturing gallery under All Footwear —
 * white-studio extruder frames with working click/swipe controls.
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
        <ExtruderGallery headingId="all-footwear-extruder-gallery" />
      </div>
    </section>
  );
}
