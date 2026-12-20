/**
 * Lifestyle / model photography for brand surfaces (About, etc.).
 * Redhead boat frame lives on About — not on the homepage.
 */
export type LifestyleShot = {
  id: string;
  src: string;
  alt: string;
  /** Product this shot primarily features */
  productSlug?: string;
  aspect: "portrait" | "tall-portrait" | "landscape" | "circle";
};

export const V3_SLIDES_STREET_SHOT: LifestyleShot = {
  id: "v3-slides-redhead-boat",
  src: "/gallery/voronyz-02.jpg",
  alt: "Kid on a boat holding Voronyz Recovery Air Slides — 3D-printed one-piece lattice footwear",
  productSlug: "v3-slides",
  // Circle crop keeps the held slides in frame and cuts the LV tote on the left.
  aspect: "circle",
};

export const HOME_LIFESTYLE_SHOTS: LifestyleShot[] = [V3_SLIDES_STREET_SHOT];

export function lifestyleForProduct(slug: string): LifestyleShot[] {
  const key = slug.trim().toLowerCase();
  return HOME_LIFESTYLE_SHOTS.filter((shot) => shot.productSlug === key);
}
