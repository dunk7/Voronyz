/**
 * Understated fit & comfort proof under footwear Add to Cart.
 * Nike / Zellerfeld tone — typography only, no badge icons.
 */
export default function FitConfidenceStrip({
  className = "",
}: {
  className?: string;
}) {
  const lines = [
    "Soft, flexible multi-density TPU — never hard plastic",
    "Printed to order in the US",
    "Easy size exchanges",
  ] as const;

  return (
    <ul
      className={`space-y-1.5 border-t border-black/5 pt-3 ${className}`}
      aria-label="Fit and comfort"
    >
      {lines.map((line) => (
        <li
          key={line}
          className="text-[11px] leading-snug tracking-wide text-neutral-500 sm:text-xs"
        >
          {line}
        </li>
      ))}
    </ul>
  );
}
