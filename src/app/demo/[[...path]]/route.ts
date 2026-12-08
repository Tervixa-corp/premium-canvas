import { handleWorker } from "@/server/adapter";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  return handleWorker(request);
}
export async function HEAD(request: Request) {
  return handleWorker(request);
}
export async function POST(request: Request) {
  return handleWorker(request);
}
