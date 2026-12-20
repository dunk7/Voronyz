/**
 * Gesture helpers for coexisting 360 spin + gallery navigation.
 *
 * On the 360 slide the viewer owns horizontal drag for spinning. Without an
 * escape hatch, mobile users who swipe hero → 360 get stuck (gallery swipe is
 * disabled and there are no always-visible arrows). Edge strips + a shared
 * swipe-direction helper let the gallery advance while center drag still spins.
 */

/** Fraction of viewer width on each side that prefers gallery navigation. */
export const SPIN360_EDGE_RATIO = 0.18;

/** Horizontal px before an edge gesture commits to prev/next. */
export const SPIN360_EDGE_NAV_THRESHOLD_PX = 48;

export type Spin360PointerZone = "left-edge" | "right-edge" | "center";

export type GalleryNavDirection = "prev" | "next";

/** Which horizontal third of the viewer the pointer landed in. */
export function spin360PointerZone(
  clientX: number,
  boundsLeft: number,
  boundsWidth: number,
  edgeRatio: number = SPIN360_EDGE_RATIO,
): Spin360PointerZone {
  if (!(boundsWidth > 0) || !Number.isFinite(clientX)) return "center";
  const ratio = Math.min(0.45, Math.max(0.05, edgeRatio));
  const x = clientX - boundsLeft;
  if (x <= boundsWidth * ratio) return "left-edge";
  if (x >= boundsWidth * (1 - ratio)) return "right-edge";
  return "center";
}

/**
 * Map a completed horizontal edge swipe to gallery prev/next.
 * Returns null when the gesture is too short or blocked by canNavigate*.
 */
export function spin360EdgeSwipeDirection(
  deltaX: number,
  opts: {
    thresholdPx?: number;
    canNavigatePrev: boolean;
    canNavigateNext: boolean;
  },
): GalleryNavDirection | null {
  const threshold = opts.thresholdPx ?? SPIN360_EDGE_NAV_THRESHOLD_PX;
  if (!Number.isFinite(deltaX) || Math.abs(deltaX) < threshold) return null;
  if (deltaX < 0) return opts.canNavigateNext ? "next" : null;
  return opts.canNavigatePrev ? "prev" : null;
}

/**
 * Fast full-width flick (high velocity, decent distance) can also leave the
 * 360 slide — useful when the user starts in the center but clearly meant to
 * change photos rather than spin carefully.
 */
export function spin360FlickAwayDirection(
  deltaX: number,
  velocityPxPerMs: number,
  opts: {
    minDistancePx?: number;
    minSpeedPxPerMs?: number;
    canNavigatePrev: boolean;
    canNavigateNext: boolean;
  },
): GalleryNavDirection | null {
  const minDistance = opts.minDistancePx ?? 110;
  const minSpeed = opts.minSpeedPxPerMs ?? 0.65;
  if (!Number.isFinite(deltaX) || !Number.isFinite(velocityPxPerMs)) return null;
  if (Math.abs(deltaX) < minDistance) return null;
  if (Math.abs(velocityPxPerMs) < minSpeed) return null;
  // Velocity and distance should agree on direction.
  if (Math.sign(deltaX) !== Math.sign(velocityPxPerMs) && velocityPxPerMs !== 0) {
    return null;
  }
  if (deltaX < 0) return opts.canNavigateNext ? "next" : null;
  return opts.canNavigatePrev ? "prev" : null;
}
