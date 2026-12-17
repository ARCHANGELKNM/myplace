import { getImageStream, StorageError, storageConfigured } from "@/lib/storage.js";

/**
 * GET /api/images/[...path] — streams an image through the app.
 *
 * Access model:
 * - Storage is private (Vercel Blob token server-side only; local ./uploads in dev).
 * - This route is public because property listing pages are public, so visitors
 *   can load photos without logging in — but only through the app.
 * - To require login for specific images later, add a getDbUser()/ownership
 *   check here (and keep those uploads in a separate private folder).
 *
 * Security: only paths under the `property-images/` folder are served, with
 * traversal/absolute-path tricks blocked, correct Content-Type, nosniff, and
 * long-lived immutable caching (filenames are random UUIDs).
 */
export async function GET(request, { params }) {
  const { path } = await params;
  const pathname = Array.isArray(path) ? path.join("/") : String(path ?? "");

  if (!storageConfigured()) {
    return new Response("Storage not configured", { status: 500 });
  }

  // Allow only our uploaded folder; reject traversal, absolute paths, and
  // any attempt to read arbitrary blobs.
  const safe =
    pathname.startsWith("property-images/") &&
    !pathname.includes("..") &&
    !pathname.includes("//") &&
    !pathname.includes("\\");
  if (!safe) return new Response("Not found", { status: 404 });

  try {
    const { stream, contentType } = await getImageStream(pathname);
    const headers = new Headers();
    headers.set("Content-Type", contentType);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Content-Disposition", "inline");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("X-Robots-Tag", "noindex");
    return new Response(stream, { headers });
  } catch (err) {
    if (err instanceof StorageError && err.code === "NOT_FOUND") {
      return new Response("Not found", { status: 404 });
    }
    return new Response("Storage error", { status: 500 });
  }
}