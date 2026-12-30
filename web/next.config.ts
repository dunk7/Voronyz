import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Paid STL zips stay out of the Netlify function bundle (177MB+ of LFS
  // packages). Production downloads stream from Netlify Blobs (`stl-packages`);
  // local/dev still reads `private/stl` from disk when real zip bytes are present.
  //
  // Showroom transparent cutouts live under public/ and are served by the CDN —
  // never trace them into the serverless handler (44MB+ would OOM cold starts).
  outputFileTracingExcludes: {
    "*": [
      "./private/stl/**/*",
      "./public/images/showroom/**/*",
      "./public/360/**/*",
      "./public/products/**/*",
      "./public/downloads/**/*",
    ],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [75, 85],
  },
  turbopack: {
    root: __dirname,
  },
  async redirects() {
    // Do not add Title-case → lowercase redirects for discount shortlinks.
    // On Netlify/Next those match case-insensitively, so /aryan → /aryan loops forever.
    // Case is already normalized in app/[code] via getInfluencerLinkBySlug().
    return [
      { source: "/uploads", destination: "/upload", permanent: true },
      { source: "/uploads/:path*", destination: "/upload", permanent: true },
      { source: "/apparel/sweats", destination: "/apparel", permanent: true },
      { source: "/apparel/pants", destination: "/apparel", permanent: true },
      { source: "/apparel/shorts", destination: "/apparel", permanent: true },
      { source: "/apparel/joggers", destination: "/apparel", permanent: true },
      { source: "/apparel/outerwear", destination: "/apparel", permanent: true },
      { source: "/apparel/scarves", destination: "/apparel", permanent: true },
      // Removed pants, sweats, joggers, shorts, shell jacket, and scarf listings.
      {
        source: "/products/voronyz-technical-pants",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-lounge-sweats",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-shorts",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-joggers",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-shell-jacket",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-scarf",
        destination: "/apparel",
        permanent: true,
      },
      // Removed Accessories listings (UV hat, bottles, stickers, cool shades, …).
      {
        source: "/products/voronyz-uv-hat",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-water-bottle",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-lock-squirt-bottle",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-keychain",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-rc-car-stickers",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-jewelry-collab",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-drone-parts",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-lace-locks",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-stickers",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/products/voronyz-cool-shades",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/apparel/accessories",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/apparel/hats",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/apparel/bottles",
        destination: "/apparel",
        permanent: true,
      },
      // Removed Collaborative Keychain (pony bead animals) listing.
      {
        source: "/products/keychain",
        destination: "/health",
        permanent: true,
      },
      {
        source: "/products/violette-ponybead-animals",
        destination: "/health",
        permanent: true,
      },
      // Áine & Fern → Celtic Mist (Emerald Rain is the peppermint successor).
      {
        source: "/products/aine-fern-peppermint-freshening-mist",
        destination: "/products/emerald-rain-freshening-mist",
        permanent: true,
      },
      // Removed Nice Shirt — keep the Heavyweight Tee as the shirts listing.
      {
        source: "/products/voronyz-nice-shirt",
        destination: "/products/voronyz-oversized-tee",
        permanent: true,
      },
      // Legacy showroom URL — homepage is the footwear + apparel experience.
      {
        source: "/showroom",
        destination: "/",
        permanent: true,
      },
      {
        source: "/products/dragonflies",
        destination: "/products/dragonfly",
        permanent: true,
      },
      {
        source: "/products/recovery-air-slides",
        destination: "/products/v3-slides",
        permanent: true,
      },
      // Legacy / guessed URL — Engineering hub lives at /accessories.
      {
        source: "/engineering",
        destination: "/accessories",
        permanent: true,
      },
      {
        source: "/stl",
        destination: "/products/super-high-tech-stl",
        permanent: true,
      },
      // Blueprints destination — tuck $1 files away from finished footwear.
      {
        source: "/digital-files",
        destination: "/blueprints",
        permanent: true,
      },
      {
        source: "/blueprints/stl",
        destination: "/products/super-high-tech-stl",
        permanent: true,
      },
      // Removed Socks listing.
      {
        source: "/products/voronyz-performance-socks",
        destination: "/apparel",
        permanent: true,
      },
      {
        source: "/apparel/socks",
        destination: "/apparel",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
