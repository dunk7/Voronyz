"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import SizeGuideTable from "@/components/products/SizeGuideTable";
import { SIZE_GUIDE_PATH } from "@/lib/sizeGuide";

type SizeGuideDialogProps = {
  productNote?: string | null;
  className?: string;
};

export default function SizeGuideDialog({
  productNote,
  className = "",
}: SizeGuideDialogProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`text-xs font-medium text-neutral-700 underline underline-offset-2 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 ${className}`.trim()}
      >
        Size guide
      </button>

      {mounted && open
        ? createPortal(
            <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center p-0 sm:p-6">
              <button
                type="button"
                className="absolute inset-0 bg-black/55"
                aria-label="Close size guide"
                onClick={() => setOpen(false)}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="relative z-[81] flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[4px] sm:rounded-[2px] bg-white shadow-2xl ring-1 ring-black/10"
              >
                <div className="flex shrink-0 items-center justify-between gap-4 border-b border-black/10 px-5 py-4">
                  <div className="min-w-0">
                    <h2
                      id={titleId}
                      className="text-base font-semibold tracking-wide text-neutral-950"
                    >
                      Size guide
                    </h2>
                    <Link
                      href={SIZE_GUIDE_PATH}
                      className="text-xs text-neutral-500 underline underline-offset-2 hover:text-neutral-800"
                    >
                      Open full page
                    </Link>
                  </div>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex h-10 w-10 items-center justify-center rounded-[2px] text-neutral-700 ring-1 ring-black/10 transition hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                    aria-label="Close"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
                      <path
                        d="M6 6l12 12M18 6L6 18"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
                <div className="overflow-y-auto overscroll-contain px-5 py-5">
                  <SizeGuideTable productNote={productNote} />
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
