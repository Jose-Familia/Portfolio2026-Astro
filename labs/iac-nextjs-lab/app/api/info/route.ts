import { runtimeInfo } from "@/lib/runtime";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(runtimeInfo(), { headers: { "Cache-Control": "no-store" } });
}
