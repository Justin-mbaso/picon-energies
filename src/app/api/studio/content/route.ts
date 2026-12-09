import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { currentEditor, sameOrigin } from "@/lib/studio/auth";
import { articleCommitSha, branchHead, imageExtension, installationToken, getArticle, listContent, saveArticle, StudioError, type PendingImage } from "@/lib/studio/github";
import { type StudioArticle } from "@/lib/studio/article";
import { syncFailureDiagnostic, type SyncStage } from "@/lib/studio/sync-diagnostics";
export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "no-store" };
function failure(error: unknown, diagnostic?: { requestId: string; stage: SyncStage; nodeCode?: string; keyFormat?: string }) {
  const code = error instanceof StudioError ? error.code : error instanceof Error && /^[a-z_]+$/.test(error.message) ? error.message : "studio_request_failed";
  const status = error instanceof StudioError ? error.status : ["article_invalid", "category_invalid", "publication_date_invalid", "image_invalid", "image_alt_required", "article_too_large"].includes(code) ? 400 : 500;
  return NextResponse.json({ error: code, ...(diagnostic && { diagnostic }) }, { status, headers: privateHeaders });
}
export async function GET(request: Request) {
  const requestId = randomUUID();
  let stage: SyncStage = "session";
  let authenticated = false;
  const markStage = (next: SyncStage) => { stage = next; };
  try {
    if (!await currentEditor()) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: privateHeaders });
    authenticated = true;
    const token = await installationToken(markStage); const path = new URL(request.url).searchParams.get("path");
    if (path) {
      markStage("branch_ref");
      const commitSha = await branchHead(token);
      const article = await getArticle(token, path, commitSha);
      const publishedCommitSha = article.article.status === "Published" ? await articleCommitSha(token, path, commitSha) : null;
      markStage("response_assembly");
      return NextResponse.json({ ...article, commitSha: publishedCommitSha }, { headers: privateHeaders });
    }
    const listing = await listContent(token, markStage);
    markStage("response_assembly");
    return NextResponse.json(listing, { headers: privateHeaders });
  } catch (error) {
    const diagnostic = syncFailureDiagnostic(error, stage, requestId);
    console.error("studio_content_sync_failed", diagnostic);
    return failure(error, authenticated ? { requestId, stage, ...(diagnostic.nodeCode && { nodeCode: diagnostic.nodeCode }), ...(diagnostic.keyFormat && { keyFormat: diagnostic.keyFormat }) } : undefined);
  }
}
export async function POST(request: Request) {
  if (!await currentEditor()) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: privateHeaders });
  if (!sameOrigin(request)) return NextResponse.json({ error: "origin_invalid" }, { status: 403, headers: privateHeaders });
  try {
    if (Number(request.headers.get("content-length") || 0) > 22_000_000) throw new StudioError("request_too_large", 413);
    const form = await request.formData();
    const article = JSON.parse(String(form.get("article") || "")) as StudioArticle;
    const previousSlug = form.get("previousSlug") ? String(form.get("previousSlug")) : null;
    const expectedSha = form.get("expectedSha") ? String(form.get("expectedSha")) : null;
    const sourcePath = form.get("sourcePath") ? String(form.get("sourcePath")) : null;
    const uploads: PendingImage[] = [];
    for (const [key, value] of form.entries()) {
      if (!key.startsWith("image:") || !(value instanceof File)) continue;
      if (!imageExtension(value.type) || value.size > 5_000_000 || value.size === 0) throw new StudioError("image_invalid");
      uploads.push({ id: key.slice(6), bytes: Buffer.from(await value.arrayBuffer()), type: value.type });
    }
    if (uploads.length > 4) throw new StudioError("too_many_images");
    const token = await installationToken(); const listing = await listContent(token);
    // Validate the final content after server-side upload placeholders are replaced.
    if (!article || typeof article !== "object" || !Array.isArray(article.tags)) throw new StudioError("article_invalid");
    const placeholders = new Set(uploads.map((image) => `upload:${image.id}`));
    if (typeof article.coverImage === "string" && article.coverImage.startsWith("upload:") && !placeholders.has(article.coverImage)) throw new StudioError("image_missing");
    const saved = await saveArticle(token, article, previousSlug, expectedSha, uploads, listing.categories.map((item) => item.slug), listing.articles.map((item) => item.slug), sourcePath, listing.commitSha);
    return NextResponse.json(saved, { status: 201, headers: privateHeaders });
  } catch (error) { return failure(error); }
}
