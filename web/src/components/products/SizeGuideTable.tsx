import Link from "next/link";
import {
  SIZE_GUIDE_COLUMNS,
  SIZE_GUIDE_FOOTER,
  SIZE_GUIDE_MESSAGE_PATH,
  SIZE_GUIDE_ROWS,
} from "@/lib/sizeGuide";

type SizeGuideTableProps = {
  /** Optional product-specific note rendered under the footer. */
  productNote?: string | null;
  className?: string;
};

export default function SizeGuideTable({
  productNote,
  className = "",
}: SizeGuideTableProps) {
  return (
    <div className={`grid gap-4 ${className}`.trim()}>
      <div className="overflow-x-auto ring-1 ring-black/10 rounded-[2px] bg-white">
        {/*
          Use literal light zebra colors (not bg-neutral-50). Site-dark remaps
          --color-neutral-50 to near-black, which made even rows unreadable.
        */}
        <table className="w-full min-w-[36rem] border-collapse text-left text-sm text-[#111111]">
          <caption className="sr-only">Voronyz footwear size guide</caption>
          <thead>
            <tr className="border-b border-black/10 bg-black text-white">
              {SIZE_GUIDE_COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-3 py-3 text-[11px] font-medium uppercase tracking-[0.12em] whitespace-nowrap"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SIZE_GUIDE_ROWS.map((row) => (
              <tr
                key={row.usMen}
                className="border-b border-black/5 last:border-b-0 odd:bg-white even:bg-[#f4f4f5]"
              >
                <th
                  scope="row"
                  className="px-3 py-2.5 font-medium text-[#111111] whitespace-nowrap"
                >
                  {row.usMen}
                </th>
                <td className="px-3 py-2.5 tabular-nums whitespace-nowrap text-[#111111]">{row.usWomen}</td>
                <td className="px-3 py-2.5 tabular-nums whitespace-nowrap text-[#111111]">{row.uk}</td>
                <td className="px-3 py-2.5 tabular-nums whitespace-nowrap text-[#111111]">{row.eu}</td>
                <td className="px-3 py-2.5 tabular-nums whitespace-nowrap text-[#111111]">{row.footLengthCm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-neutral-600 leading-relaxed">
        Measure your foot heel to toe and match the cm column. Between sizes?{" "}
        <Link
          href={SIZE_GUIDE_MESSAGE_PATH}
          className="text-neutral-950 underline underline-offset-2 hover:text-neutral-700"
        >
          Send us a message
        </Link>
        .
      </p>
      {/* Keep plain footer string available for tests / copy parity. */}
      <span className="sr-only">{SIZE_GUIDE_FOOTER}</span>

      {productNote ? (
        <p className="text-sm text-neutral-800 leading-relaxed">{productNote}</p>
      ) : null}
    </div>
  );
}
