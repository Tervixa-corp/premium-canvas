import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import worker from "./worker.js";

/**
 * Runs the original Canvas Cloudflare worker (demo gallery, /api/config,
 * /api/generate, Drive delivery, published sites) inside Next.js route handlers.
 * The worker stays the single source of truth for that logic.
 */

const PUBLIC_DIR = path.join(process.cwd(), "public");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".geojson": "application/geo+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".glb": "model/gltf-binary",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

async function assetFetch(request: Request): Promise<Response> {
  const url = new URL(request.url);
  let pathname: string;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (pathname.includes("\0") || pathname.split("/").includes("..")) {
    return new Response("Not found", { status: 404 });
  }
  let file = path.join(PUBLIC_DIR, pathname);
  if (!file.startsWith(PUBLIC_DIR)) return new Response("Not found", { status: 404 });
  try {
    let info = await stat(file);
    if (info.isDirectory()) {
      if (!pathname.endsWith("/")) {
        return new Response(null, { status: 308, headers: { Location: pathname + "/" + url.search } });
      }
      file = path.join(file, "index.html");
      info = await stat(file);
    }
    const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
    const body = await readFile(file);
    const headers = new Headers({ "Content-Type": type, "Accept-Ranges": "bytes" });
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") || "");
    if (range && (range[1] || range[2])) {
      const size = info.size;
      let start = range[1] ? Number(range[1]) : size - Number(range[2]);
      let end = range[1] && range[2] ? Number(range[2]) : size - 1;
      start = Math.max(0, start);
      end = Math.min(size - 1, end);
      if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(new Uint8Array(body.subarray(start, end + 1)), { status: 206, headers });
    }
    headers.set("Content-Length", String(info.size));
    if (request.method === "HEAD") return new Response(null, { status: 200, headers });
    return new Response(new Uint8Array(body), { status: 200, headers });
  } catch {
    return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  }
}

type KvStub = { get: () => Promise<null> };
const kv: KvStub = { get: async () => null };

function ensureCache() {
  const g = globalThis as unknown as { caches?: unknown };
  if (!g.caches) {
    g.caches = { default: { match: async () => undefined, put: async () => undefined } };
  }
}

/** Rebuild the public URL from proxy headers so redirects point at the host the visitor used. */
function publicRequest(request: Request): Request {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = (request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")).split(",")[0].trim();
  const first = host ? host.split(",")[0].trim() : "";
  if (first && /^[a-z0-9.-]+(:\d+)?$/i.test(first)) {
    url.host = first;
    url.protocol = proto === "https" ? "https:" : "http:";
  }
  return new Request(url, request);
}

export async function handleWorker(incoming: Request): Promise<Response> {
  const request = publicRequest(incoming);
  ensureCache();
  const env = {
    SUPABASE_URL: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "https://sulaibnjkdipikqvgixe.supabase.co",
    SUPABASE_PUBLISHABLE_KEY:
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      "sb_publishable_8_oYJRVQLXhV1eUm6zl83A_F7K9nDkR",
    CANVAS_WORKER_SECRET: process.env.CANVAS_WORKER_SECRET || "",
    CANVAS_PLATFORM: "1",
    ASSETS: { fetch: assetFetch },
    CANVAS_STATUS: kv,
  };
  const context = { waitUntil: (p: Promise<unknown>) => void p.catch(() => undefined) };
  return worker.fetch(request, env, context);
}
