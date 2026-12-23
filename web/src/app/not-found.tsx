import Link from "next/link";

export default function NotFound() {
  return (
    <div className="studio-white-page bg-[#FFFFFF]">
      <div className="container py-24 text-center">
        <div className="text-7xl font-black uppercase tracking-[0.14em] text-neutral-900 sm:text-8xl">
          404
        </div>
        <p className="mt-4 text-neutral-700">This page could not be found.</p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-[2px] bg-black px-8 py-3 text-sm font-semibold uppercase tracking-[0.16em] text-white hover:bg-neutral-800"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
