import SoftImage from "@/components/ui/SoftImage";

const PRINTER_SRC = "/images/futuristic-3d-printer.jpg";

/**
 * Flagship studio still under All Footwear — minimalist futuristic 3D printer.
 * Full 16:9, object-contain so nothing crops, zero text overlays.
 */
export default function AllFootwearStudioRender() {
  return (
    <section
      className="footwear-studio-render bg-[#F6F5F1] px-4 py-10 sm:px-8 sm:py-14"
      aria-label="Futuristic 3D printer studio"
    >
      <div className="mx-auto w-full max-w-5xl">
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#F6F5F1] ring-1 ring-black/[0.04] sm:rounded-3xl">
          <SoftImage
            src={PRINTER_SRC}
            alt="Minimalist futuristic 3D printer printing lattice footwear"
            fill
            className="object-contain object-center"
            sizes="(max-width: 1024px) 100vw, 64rem"
            priority={false}
          />
        </div>
      </div>
    </section>
  );
}
