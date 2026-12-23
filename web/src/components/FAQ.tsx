"use client";
import { useEffect, useRef, useState } from "react";

export type FAQItem = {
  q: string;
  a: string;
};

export default function FAQ({ items, className = "" }: { items: FAQItem[]; className?: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const userToggledRef = useRef(false);

  useEffect(() => {
    if (!userToggledRef.current || openIndex == null) return;
    const node = itemRefs.current[openIndex];
    if (!node) return;
    // Keep the expanded row clear of the fixed header and mobile sticky ATC.
    const frame = window.requestAnimationFrame(() => {
      node.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [openIndex]);

  return (
    <div className={`bg-white divide-y divide-black/10 rounded-[2px] ring-1 ring-black/5 ${className}`}>
      {items.map((item, i) => {
        const open = openIndex === i;
        return (
          <div
            key={i}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            className="scroll-mt-24 scroll-mb-24"
          >
            <button
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              onClick={() => {
                userToggledRef.current = true;
                setOpenIndex(open ? null : i);
              }}
              aria-expanded={open}
            >
              <span className="text-sm font-medium text-neutral-900">{item.q}</span>
              <span className={`w-6 h-6 rounded-[2px] bg-black text-white flex items-center justify-center text-sm font-bold transition-transform ${open ? "rotate-45" : ""}`}>+</span>
            </button>
            <div className={`overflow-hidden px-5 transition-[max-height] duration-300 ${open ? "max-h-96 pb-5" : "max-h-0"}`}>
              <p className="text-sm leading-6 text-neutral-700">{item.a}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
