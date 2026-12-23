/**
 * Mobile PDP sticky Add to Cart visibility.
 * Show after the inline ATC has scrolled above the viewport; hide when
 * <footer> is in view. FAQ intersection must NOT hide the bar — FAQ gets
 * bottom padding / scroll-margin instead so rows stay readable above it.
 */
export function shouldShowMobileStickyAtc(options: {
  inlineAtcBottom: number;
  footerInView: boolean;
}): boolean {
  const inlineScrolledPast = options.inlineAtcBottom < 0;
  return inlineScrolledPast && !options.footerInView;
}
