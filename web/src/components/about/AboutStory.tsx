import Image from "next/image";
import { V3_SLIDES_STREET_SHOT } from "@/lib/homeLifestyle";

type AboutStoryProps = {
  priority?: boolean;
};

export default function AboutStory({ priority = false }: AboutStoryProps) {
  return (
    <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16 max-w-6xl mx-auto">
      <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-full ring-1 ring-neutral-200 shadow-lg lg:mx-0 lg:max-w-lg">
        <Image
          src={V3_SLIDES_STREET_SHOT.src}
          alt={V3_SLIDES_STREET_SHOT.alt}
          fill
          className="object-cover object-center"
          priority={priority}
          sizes="(max-width: 1024px) 100vw, 32rem"
        />
      </div>

      <div className="prose prose-lg text-neutral-700 leading-relaxed space-y-5">
        <p>
          Voronyz is a next-generation 3D-printed footwear brand. We engineer
          precision Voronoi lattice shoes, Recovery Air Slides, Sport Clogs,
          Dragonflies, Alien Runners, and Apocalypse Boots for unmatched comfort,
          durability, and futuristic design.
        </p>
        <p>
          Foamed TPU, lattice construction, and production finishing turn advanced
          manufacturing into footwear built for everyday life — light, cushioned,
          recyclable where it counts, and designed around the foot.
        </p>
        <p>
          Follow along on{" "}
          <a
            href="https://instagram.com/voronyz"
            target="_blank"
            rel="noopener noreferrer"
            className="text-black hover:underline font-medium"
          >
            Instagram @voronyz
          </a>{" "}
          for new designs and what we&apos;re building next.
        </p>
      </div>
    </div>
  );
}
