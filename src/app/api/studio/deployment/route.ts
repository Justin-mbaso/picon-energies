import { NextResponse } from "next/server";
import { currentEditor } from "@/lib/studio/auth";
import { checkDeployment } from "@/lib/studio/deployment";
export const runtime = "nodejs";
export async function GET(request: Request) {
  if (!await currentEditor()) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const sha = new URL(request.url).searchParams.get("sha");
  if (!sha || !/^[0-9a-f]{40}$/.test(sha)) return NextResponse.json({ error: "commit_invalid" }, { status: 400 });
  return NextResponse.json(await checkDeployment(sha), { headers: { "Cache-Control": "no-store" } });
}
