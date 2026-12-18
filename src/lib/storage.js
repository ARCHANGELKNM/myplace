import { del, get, put } from "@vercel/blob";
import { createReadStream } from "node:fs";
import { access, mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const LOCAL_DIR = resolve(process.cwd(), "uploads");
const isProd = process.env.NODE_ENV === "production";

const IMAGE_FOLDER = "property-images";

/**
 * Storage backend:
 * - BLOB_READ_WRITE_TOKEN set  -> Vercel Blob (PRIVATE), used in prod and locally if configured.
 * - No token + non-production  -> local ./uploads folder (dev convenience only).
 * - No token + production      -> not configured (refuse; serverless disk isn't persistent anyway).
 */
export const storageMode = BLOB_TOKEN ? "vercel-blob" : isProd ? "none" : "local-disk";

export class StorageError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export function storageConfigured() {
  return storageMode !== "none";
}

async function assertLocalPath(pathname) {
  const full = resolve(LOCAL_DIR, pathname);
  if (full !== LOCAL_DIR && !full.startsWith(LOCAL_DIR + "/")) {
    throw new StorageError("INVALID_PATH", "Invalid path");
  }
  return full;
}

export async function putImage(pathname, file, contentType) {
  if (BLOB_TOKEN) {
    const blob = await put(pathname, file, {
      access: "private",
      contentType,
      token: BLOB_TOKEN,
    });
    return { pathname: blob.pathname };
  }
  if (isProd) throw new StorageError("NOT_CONFIGURED", "File storage is not configured");
  const full = await assertLocalPath(pathname);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, Buffer.from(await file.arrayBuffer()));
  return { pathname };
}

function contentTypeFor(pathname) {
  if (pathname.endsWith(".png")) return "image/png";
  if (pathname.endsWith(".webp")) return "image/webp";
  if (pathname.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

export async function getImageStream(pathname) {
  if (BLOB_TOKEN) {
    const { stream, headers } = await get(pathname, {
      access: "private",
      token: BLOB_TOKEN,
    });
    return { stream, contentType: headers.get("content-type") ?? "application/octet-stream" };
  }
  if (isProd) throw new StorageError("NOT_CONFIGURED", "File storage is not configured");
  const full = await assertLocalPath(pathname);
  try {
    await access(full);
  } catch {
    throw new StorageError("NOT_FOUND", "Not found");
  }
  return { stream: createReadStream(full), contentType: contentTypeFor(pathname) };
}

/**
 * Best-effort delete of an image by its stored reference (app-proxied URL,
 * absolute URL to /api/images/..., or a raw property-images/ pathname).
 * Returns false for anything that is not managed by this app (e.g. seeded
 * third-party Unsplash URLs) or that no longer exists.
 */
export function imagePathFromRef(ref) {
  if (typeof ref !== "string" || !ref) return null;
  const relativePrefix = "/api/images/";
  if (ref.startsWith(relativePrefix)) {
    const rest = ref.slice(relativePrefix.length);
    return rest.startsWith(`${IMAGE_FOLDER}/`) ? rest : null;
  }
  let pathname;
  try {
    pathname = new URL(ref).pathname;
  } catch {
    return ref.startsWith(`${IMAGE_FOLDER}/`) ? ref : null;
  }
  const prefix = "/api/images/";
  if (!pathname.startsWith(prefix)) return null;
  const rest = pathname.slice(prefix.length);
  return rest.startsWith(`${IMAGE_FOLDER}/`) ? rest : null;
}

export async function deleteImage(ref) {
  const pathname = imagePathFromRef(ref);
  if (!pathname) return false;
  if (BLOB_TOKEN) {
    try {
      await del(pathname, { token: BLOB_TOKEN });
      return true;
    } catch {
      return false;
    }
  }
  if (isProd) return false;
  try {
    await unlink(await assertLocalPath(pathname));
    return true;
  } catch {
    return false;
  }
}
