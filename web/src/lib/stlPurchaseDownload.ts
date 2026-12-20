import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { getConfiguredBlobStore } from "@/lib/netlifyBlobStore";
import { stlShoeById, stlShoeByName } from "@/lib/stlFiles";

export const STL_PACKAGE_BLOB_STORE = "stl-packages";

export function getStlPackageBlobStore() {
  return getConfiguredBlobStore(STL_PACKAGE_BLOB_STORE);
}

export function getStlZipPath(
  shoeIdOrName: string | null | undefined
): { filePath: string; fileName: string; shoeId: string; blobKey: string } | null {
  const shoe = stlShoeById(shoeIdOrName) ?? stlShoeByName(shoeIdOrName);
  if (!shoe?.file) return null;
  const fileName = shoe.file.split("/").pop() || shoe.file;
  const blobKey = `packages/${fileName}`;
  const candidates = [
    path.join(process.cwd(), "private", "stl", shoe.file),
    path.join(process.cwd(), "web", "private", "stl", shoe.file),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.statSync(filePath).isFile()) {
        return { filePath, fileName, shoeId: shoe.id, blobKey };
      }
    } catch {
      // try the next candidate
    }
  }
  // File may live only in Netlify Blobs in production.
  return { filePath: "", fileName, shoeId: shoe.id, blobKey };
}

function nodeStreamToWeb(stream: Readable): ReadableStream<Uint8Array> {
  return Readable.toWeb(stream) as ReadableStream<Uint8Array>;
}

/**
 * Resolve a paid STL zip as a streaming body.
 *
 * Prefer local `private/stl` (dev + traced Netlify deploys). Fall back to the
 * `stl-packages` Netlify Blobs store when the zip is absent on disk — required
 * for 35–77 MB packages that exceed Netlify's buffered 6 MB response limit
 * when read via `readFileSync`, and to keep the serverless bundle small.
 */
export async function openStlZipStream(
  shoeIdOrName: string | null | undefined
): Promise<{
  body: ReadableStream<Uint8Array> | Buffer;
  fileName: string;
  shoeId: string;
  contentLength?: number;
  source: "disk" | "blobs";
} | null> {
  const zip = getStlZipPath(shoeIdOrName);
  if (!zip) return null;

  if (zip.filePath) {
    try {
      const stat = fs.statSync(zip.filePath);
      // Skip Git LFS pointer stubs (tiny text files) so Netlify deploys that
      // did not smudge LFS still fall through to Blobs instead of serving the pointer.
      if (stat.isFile() && stat.size > 1024) {
        const head = Buffer.alloc(64);
        const fd = fs.openSync(zip.filePath, "r");
        try {
          fs.readSync(fd, head, 0, 64, 0);
        } finally {
          fs.closeSync(fd);
        }
        const isLfsPointer = head.toString("utf8").startsWith("version https://git-lfs.github.com/");
        if (!isLfsPointer) {
          const stream = fs.createReadStream(zip.filePath);
          return {
            body: nodeStreamToWeb(stream),
            fileName: zip.fileName,
            shoeId: zip.shoeId,
            contentLength: stat.size,
            source: "disk",
          };
        }
      }
    } catch {
      // fall through to Blobs
    }
  }

  try {
    const store = getStlPackageBlobStore();
    const stream = await store.get(zip.blobKey, { type: "stream" });
    if (!stream) return null;
    const webStream =
      typeof (stream as { getReader?: unknown }).getReader === "function"
        ? (stream as ReadableStream<Uint8Array>)
        : nodeStreamToWeb(stream as unknown as Readable);
    return {
      body: webStream,
      fileName: zip.fileName,
      shoeId: zip.shoeId,
      source: "blobs",
    };
  } catch {
    return null;
  }
}
