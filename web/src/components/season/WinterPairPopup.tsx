"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { isWinterPairSeason, writeWinterPairOptIn } from "@/lib/winterPair";

/** Resets on a full reload, so a refresh can show the popup again. */
let shownThisLoad = false;

/** Desktop delay before the seasonal modal — keep LCP on real hero imagery. */
const DESKTOP_MODAL_DELAY_MS = 7000;
/** Earliest engage (scroll/click) may open the modal — still after first paint/LCP. */
const DESKTOP_ENGAGE_MIN_MS = 2500;

function hiddenPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith("/orders") ||
    pathname.startsWith("/message") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/account")
  );
}

export default function WinterPairPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isWinterPairSeason() || hiddenPath(pathname)) return;

    // Cart discount auto-applies identically on desktop and mobile — opt in
    // immediately so /cart math never waits on the modal Continue tap.
    writeWinterPairOptIn();

    // Mobile never shows the seasonal modal (keeps the header clean).
    const mq = window.matchMedia("(max-width: 767.98px)");
    if (mq.matches) return;
    if (shownThisLoad) return;

    let opened = false;
    let timer: number | null = null;
    const startedAt = Date.now();

    const teardown = () => {
      if (timer != null) window.clearTimeout(timer);
      timer = null;
      window.removeEventListener("scroll", onEngage);
      window.removeEventListener("pointerdown", onEngage);
      window.removeEventListener("keydown", onEngage);
    };

    const openModal = () => {
      if (opened || shownThisLoad) return;
      // Re-check at fire time in case the viewport shrunk to mobile.
      if (window.matchMedia("(max-width: 767.98px)").matches) return;
      opened = true;
      shownThisLoad = true;
      setOpen(true);
      teardown();
    };

    const onEngage = () => {
      if (Date.now() - startedAt < DESKTOP_ENGAGE_MIN_MS) return;
      openModal();
    };

    // Delay modal so footwear/apparel heroes remain LCP; also open after the
    // engage floor if the shopper scrolls or interacts.
    timer = window.setTimeout(openModal, DESKTOP_MODAL_DELAY_MS);
    window.addEventListener("scroll", onEngage, { passive: true });
    window.addEventListener("pointerdown", onEngage);
    window.addEventListener("keydown", onEngage);

    return teardown;
  }, [pathname]);

  // Never keep the seasonal modal open under the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767.98px)");
    const sync = () => {
      if (mq.matches) setOpen(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    const scrollY = window.scrollY;
    const body = document.body;
    const html = document.documentElement;
    const scrollbarGap = Math.max(0, window.innerWidth - html.clientWidth);
    const prev = {
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyWidth: body.style.width,
      bodyPaddingRight: body.style.paddingRight,
      htmlOverflow: html.style.overflow,
    };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    // Preserve layout width when the scrollbar disappears (desktop CLS).
    if (scrollbarGap > 0) {
      body.style.paddingRight = `${scrollbarGap}px`;
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      body.style.position = prev.bodyPosition;
      body.style.top = prev.bodyTop;
      body.style.width = prev.bodyWidth;
      body.style.paddingRight = prev.bodyPaddingRight;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  function dismiss() {
    setOpen(false);
  }

  function claim() {
    writeWinterPairOptIn();
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden overscroll-none bg-[#061018]/75 p-5"
      role="presentation"
      onClick={dismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="winter-pair-title"
        className="relative w-full max-w-[420px] overflow-hidden rounded-[28px] border border-white/20 bg-[#0b1a24] text-white shadow-[0_0_80px_rgba(140,200,255,0.18)]"
        onClick={(event) => event.stopPropagation()}
      >
        <WinterScene />
        <div className="relative px-6 pb-6 pt-1 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-sky-100/55">
            Seasonal
          </p>
          <h2
            id="winter-pair-title"
            className="mt-2 flex items-center justify-center gap-2 text-[48px] font-semibold leading-none text-[#c8e7ff]"
          >
            <GhostMark />
            Winter
          </h2>
          <p className="mx-auto mt-3 max-w-[16rem] text-[15px] font-medium leading-snug text-white">
            Half off the second item.
          </p>
          <button
            type="button"
            onClick={claim}
            className="mt-5 w-full rounded-[2px] bg-white px-5 py-3 text-sm font-semibold uppercase tracking-[0.14em] text-[#0b1a24] transition hover:bg-sky-50"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}

function GhostMark() {
  return (
    <Image
      src="/season/winter-ghost.png"
      alt=""
      width={88}
      height={88}
      className="h-16 w-16 shrink-0 object-contain"
    />
  );
}

function WinterScene() {
  return (
    <div className="relative h-48 bg-[#07141c] sm:h-56" aria-hidden>
      <Image
        src="/season/winter-jump-snow.jpg"
        alt=""
        fill
        sizes="420px"
        className="object-cover object-center"
        // Deferred modal — never compete with page LCP heroes.
        loading="lazy"
      />
    </div>
  );
}
