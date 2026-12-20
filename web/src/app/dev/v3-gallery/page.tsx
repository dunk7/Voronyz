import { notFound } from "next/navigation";
import DevV3GalleryClient from "./DevV3GalleryClient";

/**
 * Local harness for gallery + 360 navigation (no catalog DB required).
 * 404 in production so it never ships as a public URL.
 */
export default function DevV3GalleryPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevV3GalleryClient />;
}
