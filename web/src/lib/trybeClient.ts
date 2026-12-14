/** Client-safe Trybe cookie / query helpers (no secrets). */

export const TRYBE_CLICK_COOKIE = "trybe_click";
export const TRYBE_CLICK_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function parseTrybeClickFromSearch(
  search: string | null | undefined
): string | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(
      search.startsWith("?") ? search.slice(1) : search
    );
    const value = params.get("trybe")?.trim();
    return value || null;
  } catch {
    return null;
  }
}

export function readBrowserCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const key = part.slice(0, eq);
    if (key !== name) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1));
    } catch {
      return part.slice(eq + 1);
    }
  }
  return null;
}

export function writeTrybeClickCookie(clickId: string): void {
  if (typeof document === "undefined") return;
  const value = clickId.trim();
  if (!value) return;
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${TRYBE_CLICK_COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${TRYBE_CLICK_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

/**
 * Prefer captured ?trybe= click id; fall back to pixel visitor cookie.
 * Store ID comes from NEXT_PUBLIC_TRYBE_STORE_ID when configured.
 */
export function readTrybeAttribution(storeId?: string | null): {
  trybeClick: string | null;
  trybeVid: string | null;
} {
  const trybeClick = readBrowserCookie(TRYBE_CLICK_COOKIE);
  const store = (storeId || process.env.NEXT_PUBLIC_TRYBE_STORE_ID || "").trim();
  const pixelVid =
    (store ? readBrowserCookie(`ugc_vid_${store}`) : null) ||
    readBrowserCookie("ugc_vid");
  const trybeVid = trybeClick || pixelVid || null;
  return { trybeClick, trybeVid };
}
