/** sessionStorage key — survives navigation + reload for the rest of the tab session. */
export const WINTER_PROMO_BANNER_DISMISSED_KEY = "voronyz-winter-promo-dismissed";

/**
 * Inline boot script: apply session dismiss before first paint so a reload after
 * × does not flash the banner (CLS stays 0). Non-dismissed visitors are unchanged.
 */
export function winterPromoBannerBootScript(): string {
  return `(function(){try{if(sessionStorage.getItem(${JSON.stringify(WINTER_PROMO_BANNER_DISMISSED_KEY)})==="1"){document.documentElement.dataset.winterBannerDismissed="1";}}catch(e){}})();`;
}
