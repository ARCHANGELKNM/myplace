import { putImage, storageConfigured } from "@/lib/storage.js";
import { getDbUser } from "@/lib/dbUser.js";
import { errorResponse, handle, json } from "@/lib/http.js";

/** Hard cap per image; keeps uploads predictable and cheap. */
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const IMAGE_FOLDER = "property-images";

/**
 * Magic-byte signatures for the image types we accept.
 * The client-declared file.type is untrusted, so we sniff the actual bytes.
 */
const SIGNATURES = [
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: "image/gif", ext: "gif", test: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 },
  {
    mime: "image/webp",
    ext: "webp",
    // "RIFF"...."WEBP"
    test: (b) =>
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
];

function detectImageType(bytes) {
  return SIGNATURES.find((s) => s.test(bytes)) ?? null;
}

/**
 * POST /api/upload — multipart form with a `file` field.
 * Authenticated landlords/admins only. Stores a private object (Vercel Blob
 * or the local ./uploads fallback) and returns a relative app-proxy URL
 * (/api/images/...) so the raw storage URL is never exposed and new uploads
 * are not tied to one hostname. All image bytes are served through the app.
 */
export const POST = handle(async (request) => {
  const user = await getDbUser();
  if (!user) return errorResponse(401, "Authentication required");
  if (user.role !== "landlord" && user.role !== "admin") {
    return errorResponse(403, "Landlord role required");
  }
  if (!storageConfigured()) {
    return errorResponse(500, "File storage is not configured");
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file.arrayBuffer !== "function") {
    return errorResponse(400, "Missing file field ('file')");
  }
  if (file.size === 0) return errorResponse(400, "File is empty");
  if (file.size > MAX_BYTES) {
    return errorResponse(413, `Image must be ${MAX_BYTES / (1024 * 1024)}MB or smaller`);
  }

  // Sniff the real format from the leading bytes.
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const type = detectImageType(head);
  if (!type) return errorResponse(400, "Unsupported image type (use JPEG, PNG, GIF or WebP)");

  const pathname = `${IMAGE_FOLDER}/${crypto.randomUUID()}.${type.ext}`;
  const { pathname: savedPathname } = await putImage(pathname, file, type.mime);

  // Return an app-proxy URL, NOT the private blob URL. Images are served
  // through /api/images/[...path], which streams from private storage. Use a
  // relative URL so new uploads are not tied to one hostname.
  const url = `/api/images/${savedPathname}`;
  return json({ pathname: savedPathname, url }, 201);
});
