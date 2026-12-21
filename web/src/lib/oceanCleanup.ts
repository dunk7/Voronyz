/**
 * Ocean Cleanup destination helpers.
 * Donations go directly to American Friends of The Ocean Cleanup —
 * Voronyz never collects, holds, or processes charitable funds.
 */

export const OCEAN_CLEANUP_DONATE_URL =
  "https://fund.theoceancleanup.com/donate-usd";

export const OCEAN_CLEANUP_SITE_HOST = "theoceancleanup.com";

export const OCEAN_CLEANUP_FUND_HOST = "fund.theoceancleanup.com";

export const OCEAN_CLEANUP_ORG_NAME =
  "American Friends of The Ocean Cleanup";

/** Local preview of The Ocean Cleanup System 03 (official mission visual). */
export const OCEAN_CLEANUP_PREVIEW_IMAGE =
  "/images/ocean-cleanup/system03.webp";

export const OCEAN_CLEANUP_CTA_LABEL =
  "Donate directly on theoceancleanup.com ↗";

/** Rough TeamSeas-style conversion: $1 ≈ 1 lb of ocean plastic funded. */
export const OCEAN_CLEANUP_DOLLARS_PER_POUND = 1;

export const OCEAN_CLEANUP_BLOB_STORE = "ocean-cleanup-leaderboard";
export const OCEAN_CLEANUP_BLOB_KEY = "entries";

export type OceanCleanupEntry = {
  id: string;
  name: string;
  amountUsd: number;
  pounds: number;
  createdAt: string;
};

export function poundsFromDonationUsd(amountUsd: number): number {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return 0;
  return Math.round(amountUsd / OCEAN_CLEANUP_DOLLARS_PER_POUND);
}

export function sanitizeLeaderboardName(raw: string): string {
  return raw
    .replace(/[^\p{L}\p{N}\s._@'-]/gu, "")
    .trim()
    .slice(0, 40);
}

export function parseDonationAmount(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.round(raw * 100) / 100;
  }
  if (typeof raw === "string") {
    const cleaned = raw.replace(/[$,\s]/g, "");
    const value = Number.parseFloat(cleaned);
    if (!Number.isFinite(value)) return null;
    return Math.round(value * 100) / 100;
  }
  return null;
}

export function rankOceanCleanupEntries(
  entries: OceanCleanupEntry[],
): OceanCleanupEntry[] {
  return [...entries].sort((a, b) => {
    if (b.pounds !== a.pounds) return b.pounds - a.pounds;
    if (b.amountUsd !== a.amountUsd) return b.amountUsd - a.amountUsd;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function totalPoundsFunded(entries: OceanCleanupEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.pounds, 0);
}
