export type GalleryPhotoLayout = "featured" | "wide" | "tall" | "square";

export type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  /** Optional short caption shown under the photo */
  caption?: string;
  /** Editorial grid hint — mix of larger featured tiles and supporting shots. */
  layout?: GalleryPhotoLayout;
};

/**
 * Photo gallery catalog.
 * Real Voronyz product and brand photography already on disk — shown on /gallery unless hidden in admin.
 */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: "lifestyle-v3-slides-street",
    src: "/lifestyle/v3-slides-street.jpg",
    alt: "Person wearing black 3D-printed Voronyz Recovery Air Slides on a city sidewalk beside a green sports car",
    caption: "Recovery Air Slides on the street",
    layout: "featured",
  },
  {
    id: "voronyz-01",
    src: "/gallery/voronyz-01.jpg",
    alt: "Person in grey Voronyz lattice slides standing beside a green sports car at dusk",
    caption: "Evening wear",
    layout: "tall",
  },
  {
    id: "lifestyle-dragonfly-street",
    src: "/lifestyle/dragonfly-street.jpg",
    alt: "Model crouching in grey Voronyz Dragonfly 3D-printed sneakers on an asphalt path",
    caption: "Dragonfly",
    layout: "tall",
  },
  {
    id: "voronyz-02",
    src: "/gallery/voronyz-02.jpg",
    alt: "Person on a boat holding up a pair of grey 3D-printed Voronyz lattice slides",
    caption: "On the water",
    layout: "square",
  },
  {
    id: "celtic-mist-use-shoes",
    src: "/products/celtic-mist/use-shoes.jpg",
    alt: "Celtic Mist Emerald Rain sprayed onto matte black Voronyz Dragonflies on a gym bench",
    caption: "Celtic Mist + Dragonflies",
    layout: "wide",
  },
  {
    id: "celtic-mist-bottles-trio",
    src: "/products/celtic-mist/bottles-trio.jpg",
    alt: "Celtic Mist freshening spray trio on Voronyz Collaborative — Amber Sunshower, Emerald Rain, Amethyst Starlight",
    caption: "Celtic Mist trio",
    layout: "wide",
  },
  {
    id: "apparel-shirt-lifestyle",
    src: "/products/apparel/shirt-lifestyle.jpg",
    alt: "Driver wearing a black Voronyz tee and sunglasses in a black sports car by the coast",
    caption: "Voronyz apparel",
    layout: "wide",
  },
  {
    id: "v3-studio-hero",
    src: "/products/v3-slides/studio-hero.jpg",
    alt: "Black Voronyz V3 Slide, one-piece 3D-printed lattice footwear, studio three-quarter view",
    layout: "square",
  },
  {
    id: "v3-studio-pair",
    src: "/products/v3-slides/studio-pair.jpg",
    alt: "Pair of black Voronyz Recovery Air Slides with one-piece 3D-printed lattice uppers",
    layout: "wide",
  },
  {
    id: "v3-side-render",
    src: "/products/v3-slides/side-render-of-both.jpg",
    alt: "Side view of a pair of white Voronyz Recovery Air Slides showing the open lattice construction",
    layout: "square",
  },
  {
    id: "v3-lattice-detail",
    src: "/products/v3-slides/studio-detail-lattice.jpg",
    alt: "Close-up of the Voronyz V3 lattice strap and circular print details",
    layout: "square",
  },
  {
    id: "v3-inshot-pair",
    src: "/products/v3-slides/InShot_20260212_195535113.jpg",
    alt: "Top-down photo of a pair of black 3D-printed Voronyz Recovery Air Slides",
    layout: "square",
  },
  {
    id: "v3-inshot-side",
    src: "/products/v3-slides/InShot_20260212_195217163.jpg",
    alt: "Side profile of a black 3D-printed Voronyz V3 Slide on a white surface",
    layout: "square",
  },
  {
    id: "voronyz-03",
    src: "/gallery/voronyz-03.jpg",
    alt: "Pair of white Voronyz slip-ons on a black textured surface, top and side view",
    layout: "square",
  },
  {
    id: "slip-ons-listing",
    src: "/products/slip-ons/listing-cover.jpg",
    alt: "Black Voronyz lattice slip-on in side profile on a warm studio background",
    layout: "square",
  },
  {
    id: "slip-ons-inshot",
    src: "/products/slip-ons/InShot_20260405_202911983.jpg",
    alt: "Three-quarter view of a black 3D-printed Voronyz lattice slip-on",
    layout: "square",
  },
  {
    id: "dragonfly-studio",
    src: "/products/dragonfly/InShot_20260212_153516456.jpg",
    alt: "Black Voronyz Dragonfly 3D-printed sneaker with lattice upper and laces",
    layout: "square",
  },
];

export function galleryPhotoLayout(
  photo: Pick<GalleryPhoto, "layout">,
): GalleryPhotoLayout {
  return photo.layout ?? "square";
}
