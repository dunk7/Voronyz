export type GalleryPhotoLayout = "featured" | "wide" | "tall" | "square";

export type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  /** Optional short caption shown under the photo */
  caption?: string;
  /** Editorial grid hint — mix of larger featured tiles and supporting shots. */
  layout?: GalleryPhotoLayout;
  /**
   * How the image fills its tile.
   * - contain (default): full product visible on pure white — never crop mist bottle / apparel.
   * - cover: full-bleed lifestyle/hero only when the whole frame is intentional.
   */
  fit?: "contain" | "cover";
};

/**
 * Photo gallery catalog — cohesive $50M white-studio renders matching live
 * voronyz.com products (textured Dragonflies, Apocalypse Boots, lattice-heel
 * Alien Runners, Recovery Air Slides, Sport Clogs, Atelier Hoodie, Heavyweight Tee).
 *
 * Never include slick-surface Dragonflies, raw lifestyle phone shots, or weak InShot crops.
 */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  // —— Dragonflies (textured lattice) + mist bottle hero ——
  {
    id: "celtic-mist-spray-dragonflies",
    src: "/images/celtic-mist-spray.webp",
    alt: "Celtic Mist Emerald Rain mist sprayed onto textured lattice Voronyz Dragonflies with duffel bag in studio",
    caption: "Dragonflies × Celtic Mist",
    layout: "featured",
    fit: "contain",
  },
  {
    id: "dragonflies-side-lateral",
    src: "/images/showroom/dragonflies/black/side_lateral.webp",
    alt: "Black Voronyz Dragonflies 3D-printed sneaker with textured lattice upper, lateral studio view",
    caption: "Dragonflies",
    layout: "tall",
  },
  {
    id: "dragonflies-front-34",
    src: "/images/showroom/dragonflies/black/front_34.webp",
    alt: "Black Voronyz Dragonflies three-quarter studio render showing lattice mesh upper",
    layout: "tall",
  },
  {
    id: "dragonflies-heel",
    src: "/images/showroom/dragonflies/black/heel.webp",
    alt: "Heel view of black Voronyz Dragonflies with lattice mesh and VORONYZ heel stamp",
    layout: "square",
  },
  {
    id: "dragonflies-top",
    src: "/images/showroom/dragonflies/black/top.webp",
    alt: "Top-down studio render of black Voronyz Dragonflies lattice upper and laces",
    layout: "square",
  },

  // —— Recovery Air Slides (sharp white-studio set, consistent framing) ——
  {
    id: "slides-studio-pair",
    src: "/products/v3-slides/studio-pair.jpg",
    alt: "Pair of black Voronyz Recovery Air Slides with 3D-printed lattice uppers on white studio",
    caption: "Recovery Air Slides",
    layout: "wide",
  },
  {
    id: "slides-side",
    src: "/images/showroom/slides/black/side.webp",
    alt: "Black Voronyz Recovery Air Slides pure side-profile studio render on white",
    layout: "square",
  },
  {
    id: "slides-studio-hero",
    src: "/products/v3-slides/studio-hero.jpg",
    alt: "Black Voronyz Recovery Air Slides three-quarter studio render with lattice texture",
    layout: "square",
  },
  {
    id: "slides-top-threequarter",
    src: "/images/showroom/slides/black/top-threequarter.webp",
    alt: "Black Voronyz Recovery Air Slides top three-quarter studio angle on white",
    layout: "square",
  },
  {
    id: "slides-front",
    src: "/images/showroom/slides/black/front.webp",
    alt: "Front studio view of black Voronyz Recovery Air Slides lattice strap",
    layout: "square",
  },

  // —— Apocalypse Boots (black-studio plates — cover fills the white grid tile) ——
  {
    id: "apocalypse-hero",
    src: "/images/showroom/apocalypse-boots/black/side_lateral-v730.webp",
    alt: "Black Voronyz Apocalypse Boots side-profile studio render with multi-zone lattice texture",
    caption: "Apocalypse Boots",
    layout: "wide",
    fit: "cover",
  },
  {
    id: "apocalypse-front-34",
    src: "/images/showroom/apocalypse-boots/black/front_34-v730.webp",
    alt: "Black Voronyz Apocalypse Boots three-quarter studio render",
    layout: "square",
    fit: "cover",
  },
  {
    id: "apocalypse-side-lateral",
    src: "/images/showroom/apocalypse-boots/black/side_lateral-v730.webp",
    alt: "Side view of black Voronyz Apocalypse Boots — toe right",
    layout: "square",
    fit: "cover",
  },

  // —— Alien Runners (lattice-heel clog runners — not Sport Clogs) ——
  {
    id: "alien-runners-hero",
    src: "/images/showroom/alien-runners/black/side_lateral-v730.webp",
    alt: "Black Voronyz Alien Runners side-profile studio render with lattice heel panel",
    caption: "Alien Runners",
    layout: "wide",
    fit: "cover",
  },
  {
    id: "alien-runners-green",
    src: "/images/showroom/alien-runners/green/side_lateral-v730.webp",
    alt: "Alien Green Voronyz Alien Runners studio render with lattice heel",
    layout: "square",
    fit: "cover",
  },

  // —— Sport Clogs (clean v659 studio mesh set) ——
  {
    id: "sport-clogs-hero",
    src: "/images/showroom/slip-ons/black/hero-v659.webp",
    alt: "Black Voronyz Sport Clogs dead-straight side-lateral studio render on white",
    caption: "Sport Clogs",
    layout: "square",
  },
  {
    id: "sport-clogs-front-34",
    src: "/images/showroom/slip-ons/black/angle-05-v659.webp",
    alt: "Black Voronyz Sport Clogs three-quarter studio render on pure white",
    layout: "square",
  },
  {
    id: "sport-clogs-angled-lateral",
    src: "/images/showroom/slip-ons/black/angle-03-v659.webp",
    alt: "Black Voronyz Sport Clogs angled lateral studio angle on white backdrop",
    layout: "square",
  },

  // —— T-Rexes (3D-printed TPU clog/mule) ——
  {
    id: "t-rexes-hero",
    src: "/images/showroom/t-rexes/black/side_medial-v730.webp",
    alt: "Black Voronyz T-Rexes clog/mule studio render — medial side with holes, toe right",
    caption: "T-Rexes",
    layout: "wide",
    fit: "cover",
  },

  // —— Loafers (Bringing Comfort to the Office — side_lateral thumbs) ——
  {
    id: "loafers-hero",
    src: "/images/showroom/loafers/black/side_lateral-v002.webp",
    alt: "Black Voronyz Loafers side-profile studio render — professional TPU dress loafer, toe right",
    caption: "Loafers",
    layout: "wide",
    fit: "cover",
  },
  {
    id: "loafers-green",
    src: "/images/showroom/loafers/green/side_lateral-v002.webp",
    alt: "Alien Green Voronyz Loafers side-profile studio render — Bringing Comfort to the Office",
    layout: "square",
    fit: "cover",
  },
  {
    id: "loafers-sole",
    src: "/images/showroom/loafers/black/sole-v002.webp",
    alt: "Black Voronyz Loafers sole view — debossed four-dot VORONYZ logo on the shank",
    layout: "square",
    fit: "cover",
  },

  // —— Apparel: Atelier Hoodie + Heavyweight Tee ——
  {
    id: "hoodie-atelier-front",
    src: "/products/apparel/hoodie-atelier-black-front-logo.jpg",
    alt: "Black Voronyz Atelier Hoodie front studio render with geometric chest mark",
    caption: "Atelier Hoodie",
    layout: "tall",
  },
  {
    id: "hoodie-atelier-back",
    src: "/products/apparel/hoodie-atelier-black-back-voronyz.jpg",
    alt: "Black Voronyz Atelier Hoodie back studio render with VORONYZ stencil wordmark",
    layout: "tall",
  },
  {
    id: "tee-heavyweight-front",
    src: "/products/apparel/shirt-front-v3.jpg",
    alt: "Black Voronyz Heavyweight Tee front studio render with geometric chest mark",
    caption: "Heavyweight Tee",
    layout: "square",
  },
  {
    id: "tee-heavyweight-back",
    src: "/products/apparel/shirt-back-black-voronyz.jpg",
    alt: "Black Voronyz Heavyweight Tee back studio render with VORONYZ stencil wordmark",
    layout: "square",
  },
];

export function galleryPhotoLayout(
  photo: Pick<GalleryPhoto, "layout">,
): GalleryPhotoLayout {
  return photo.layout ?? "square";
}

export function galleryPhotoFit(
  photo: Pick<GalleryPhoto, "fit">,
): "contain" | "cover" {
  return photo.fit ?? "contain";
}
