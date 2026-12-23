import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DiscountUrgencyBanner from "@/components/discount/DiscountUrgencyBanner";
import WinterPairPopup from "@/components/season/WinterPairPopup";
import InitialSplash from "@/components/ui/InitialSplash";
import ScrollToTopOnLoad from "@/components/ScrollToTopOnLoad";
import SiteTheme from "@/components/SiteTheme";
import TrybeCapture from "@/components/trybe/TrybeCapture";
import TrybePixel from "@/components/trybe/TrybePixel";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import JsonLd from "@/components/seo/JsonLd";
import { getSiteDarkMode } from "@/lib/siteTheme";
import { siteThemeBootScript } from "@/lib/siteThemeValue";
import {
  BRAND_DESCRIPTION,
  BRAND_KEYWORDS,
  BRAND_NAME,
  BRAND_TAGLINE,
  DEFAULT_OG_IMAGE_PATH,
  googleSiteVerification,
  organizationWebsiteJsonLd,
} from "@/lib/seo";
import { getApprovedReviewStatsSafe } from "@/lib/reviews";

/** Black + white-logo splash for iOS home-screen shortcuts (avoids the default white card + icon). */
const appleStartupImages = [
  {
    url: "/splash/apple-splash-640-1136.png",
    media:
      "(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-750-1334.png",
    media:
      "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-828-1792.png",
    media:
      "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1125-2436.png",
    media:
      "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1170-2532.png",
    media:
      "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1179-2556.png",
    media:
      "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1284-2778.png",
    media:
      "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1290-2796.png",
    media:
      "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1206-2622.png",
    media:
      "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1320-2868.png",
    media:
      "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
];

/**
 * Allow marketing pages (/, /apparel, /products, …) to use ISR instead of
 * forcing a fresh serverless invoke + DB round-trip on every request.
 * Admin / API routes that need live data still set `force-dynamic` themselves.
 */
export const revalidate = 60;

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.URL || // Netlify
  process.env.DEPLOY_PRIME_URL || // Netlify previews
  "https://voronyz.com";

const googleVerification = googleSiteVerification();

/** Self-hosted fonts — avoids Netlify build flakes when Google Fonts is unreachable. */
const geistSans = localFont({
  src: [
    { path: "../fonts/geist-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/geist-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = localFont({
  src: [
    { path: "../fonts/geist-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/geist-mono-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-geist-mono",
  display: "swap",
});

/** Site-wide stencil: Space Grotesk — exact face on "3D-PRINTED FOOTWEAR" (all pages). */
const spaceGrotesk = localFont({
  src: [
    { path: "../fonts/space-grotesk-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/space-grotesk-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/space-grotesk-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/space-grotesk-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-space",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#000000",
};

export const metadata: Metadata = {
  title: {
    default: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
    template: `%s`,
  },
  description: BRAND_DESCRIPTION,
  keywords: [...BRAND_KEYWORDS],
  metadataBase: new URL(siteUrl),
  // Do not set a root canonical here — child routes inherit it and would
  // incorrectly claim the homepage URL. Each page sets its own canonical.
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: BRAND_NAME,
    startupImage: appleStartupImages,
  },
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon-32x32.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
    description: BRAND_DESCRIPTION,
    url: "/",
    siteName: BRAND_NAME,
    images: [
      {
        url: DEFAULT_OG_IMAGE_PATH,
        width: 2000,
        height: 2000,
        alt: "Voronyz Recovery Air Slides — 3D-printed lattice footwear",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
    description: BRAND_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE_PATH],
  },
  // Set GOOGLE_SITE_VERIFICATION (or NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION) in Netlify
  // to the Search Console HTML-tag content token — not the full meta tag.
  ...(googleVerification
    ? { verification: { google: googleVerification } }
    : {}),
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Both helpers are time-boxed — never let a cold DB crash Netlify SSR.
  const [darkMode, reviewStats] = await Promise.all([
    getSiteDarkMode().catch(() => false),
    getApprovedReviewStatsSafe().catch(() => null),
  ]);

  return (
    <html
      lang="en"
      style={{ background: "#000000", colorScheme: "dark" }}
      suppressHydrationWarning
    >
      <body
        className={`${spaceGrotesk.className} ${spaceGrotesk.variable} ${geistSans.variable} ${geistMono.variable} antialiased`}
        style={{ background: "#000000" }}
        suppressHydrationWarning
      >
        <script
          dangerouslySetInnerHTML={{ __html: siteThemeBootScript(darkMode) }}
        />
        {/*
          Inline critical splash CSS so the first paint is full-bleed black
          even before globals.css / Tailwind is available.
        */}
        <style
          dangerouslySetInnerHTML={{
            __html: `html,body{background:#000!important;background-color:#000!important;color-scheme:dark}#voronyz-splash{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:#000;width:100%;height:100%;min-height:100dvh}#voronyz-splash img{width:72px!important;height:72px!important;max-width:72px!important;background:transparent!important}`,
          }}
        />
        <noscript>
          <style
            dangerouslySetInnerHTML={{
              __html: `#voronyz-splash{display:none!important}`,
            }}
          />
        </noscript>
        <JsonLd data={organizationWebsiteJsonLd(reviewStats)} />
        <SiteTheme dark={darkMode} />
        <TrybePixel />
        <Suspense fallback={null}>
          <TrybeCapture />
        </Suspense>
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
        <InitialSplash />
        <DiscountUrgencyBanner />
        <WinterPairPopup />
        <Suspense fallback={null}>
          <Header />
        </Suspense>
        <ScrollToTopOnLoad />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
