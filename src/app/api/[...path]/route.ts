import { handleWorker } from "@/server/adapter";

// /api/health is served by its own route (database check). Everything else
// (/api/config, /api/status, /api/generate, /api/drive/*) runs the Canvas worker.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 120;

export async function GET(request: Request) {
  return handleWorker(request);
}
export async function HEAD(request: Request) {
  return handleWorker(request);
}
export async function POST(request: Request) {
  return handleWorker(request);
}
