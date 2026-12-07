import { NextResponse } from "next/server";
import { currentEditor, sameOrigin } from "@/lib/studio/auth";
import { installationToken, StudioError, uploadMedia } from "@/lib/studio/github";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!await currentEditor()) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!sameOrigin(request)) return NextResponse.json({ error: "origin_invalid" }, { status: 403 });
  try {
    if (Number(request.headers.get("content-length") || 0) > 5_500_000) throw new StudioError("image_invalid", 413);
    const form = await request.formData(); const file = form.get("image");
    if (!(file instanceof File)) throw new StudioError("image_invalid");
    const result = await uploadMedia(await installationToken(), Buffer.from(await file.arrayBuffer()), file.type);
    return NextResponse.json(result, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof StudioError ? error.code : "media_upload_failed" }, { status: error instanceof StudioError ? error.status : 500 });
  }
}
