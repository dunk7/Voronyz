"use client";

import Script from "next/script";

/**
 * Trybe Universal Pixel for custom stores.
 * Only loads when NEXT_PUBLIC_TRYBE_PIXEL_CODE, STORE_ID, and PIXEL_DOMAIN are set.
 */
export default function TrybePixel() {
  const pixelCode = process.env.NEXT_PUBLIC_TRYBE_PIXEL_CODE?.trim();
  const storeId = process.env.NEXT_PUBLIC_TRYBE_STORE_ID?.trim();
  const pixelDomain = process.env.NEXT_PUBLIC_TRYBE_PIXEL_DOMAIN?.trim()?.replace(
    /\/$/,
    ""
  );

  if (!pixelCode || !storeId || !pixelDomain) {
    return null;
  }

  const boot = `
(function(w,d,p,s,u,pl,at){
  w._trybe=w._trybe||{pixelCode:p,storeId:s,platform:pl,autoTracking:at};
  var script=d.createElement('script');
  script.src=u+'/pixel.js';
  script.async=true;
  script.setAttribute('data-pixel-code',p);
  script.setAttribute('data-store-id',s);
  script.setAttribute('data-platform',pl);
  script.setAttribute('data-auto-tracking',at);
  d.head.appendChild(script);
})(window,document,${JSON.stringify(pixelCode)},${JSON.stringify(storeId)},${JSON.stringify(pixelDomain)},'custom','false');
`;

  return (
    <Script id="trybe-pixel-boot" strategy="afterInteractive">
      {boot}
    </Script>
  );
}
