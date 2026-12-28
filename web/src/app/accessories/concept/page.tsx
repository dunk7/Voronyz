import type { Metadata } from "next";
import Link from "next/link";
import ExtruderGallery from "@/components/engineering/ExtruderGallery";
import SoftImage from "@/components/ui/SoftImage";
import { EXTRUDER_GEAR_MARK } from "@/components/engineering/ExtruderGallery";
import { absoluteUrl } from "@/lib/seo";

const TITLE = "Voronyz — Hardware Concept";
const DESCRIPTION =
  "A quiet look at in-house hardware still taking shape. Fragments only.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/accessories/concept" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/accessories/concept",
    siteName: "Voronyz",
    type: "website",
    images: [
      {
        url: absoluteUrl("/images/extruder-real.jpg"),
        alt: "Voronyz flat 2D gear mark — Engineering graphic",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [absoluteUrl("/images/extruder-real.jpg")],
  },
};

export default function EngineeringConceptPage() {
  return (
    <div className="extruder-concept-page min-h-[80vh]">
      <div className="container py-12 sm:py-16 lg:py-20">
        <div className="mb-8 sm:mb-10">
          <Link
            href="/accessories"
            className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45 transition hover:text-white/75"
          >
            Back to Engineering
          </Link>
        </div>

        <header className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
          <div className="extruder-concept-mark relative mx-auto mb-8 h-24 w-24 sm:h-28 sm:w-28">
            <SoftImage
              src={EXTRUDER_GEAR_MARK.src}
              alt={EXTRUDER_GEAR_MARK.alt}
              fill
              className="object-contain object-center"
              sizes="7rem"
              showLogoPlaceholder={false}
            />
          </div>
          <h1
            id="extruder-concept-heading"
            className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          >
            Classified hardware
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/55 sm:text-[15px]">
            Fragments from a system still in the dark. No full reveal — yet.
          </p>
        </header>

        <div className="mx-auto max-w-3xl">
          <ExtruderGallery headingId="extruder-concept-heading" />
        </div>
      </div>
    </div>
  );
}
