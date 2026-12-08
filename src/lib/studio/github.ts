import "server-only";
import { createSign, randomUUID } from "node:crypto";
import { articleFromBlob, parseArticle, serializeArticle, validArticlePath, validateArticle, type StudioArticle } from "./article";
import { articleVersionError, imageExtension, validImageBytes } from "./policies";
import type { SyncStage } from "./sync-diagnostics";
import { parseGithubAppKey } from "./jwt-key";
export { imageExtension } from "./policies";

const owner = "Justin-mbaso";
const repo = "picon-energies";
const api = `https://api.github.com/repos/${owner}/${repo}`;
export const contentBranch = () => process.env.PICON_CONTENT_BRANCH || "feature/picon-insights-cms";
export const githubConfigured = () => Boolean(process.env.GITHUB_APP_ID && process.env.GITHUB_APP_INSTALLATION_ID && process.env.GITHUB_APP_PRIVATE_KEY);

export class StudioError extends Error {
  constructor(public code: string, public status = 400) { super(code); }
}
function jwt(markStage?: (stage: SyncStage) => void) {
  const key = process.env.GITHUB_APP_PRIVATE_KEY;
  if (!key || !process.env.GITHUB_APP_ID) throw new StudioError("github_not_configured", 503);
  markStage?.("private_key_parse");
  const privateKey = parseGithubAppKey(key);
  markStage?.("jwt_sign");
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ iat: now - 60, exp: now + 540, iss: process.env.GITHUB_APP_ID })).toString("base64url");
  const input = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256"); signer.update(input); signer.end();
  return `${input}.${signer.sign(privateKey).toString("base64url")}`;
}
export async function installationToken(markStage?: (stage: SyncStage) => void) {
  if (!githubConfigured()) throw new StudioError("github_not_configured", 503);
  const appJwt = jwt(markStage);
  markStage?.("installation_token");
  const response = await fetch(`https://api.github.com/app/installations/${process.env.GITHUB_APP_INSTALLATION_ID}/access_tokens`, {
    method: "POST", headers: { Authorization: `Bearer ${appJwt}`, Accept: "application/vnd.github+json", "User-Agent": "Picon-Content-Studio", "X-GitHub-Api-Version": "2022-11-28" },
    body: JSON.stringify({ repositories: [repo], permissions: { contents: "write" } }), cache: "no-store",
  });
  if (!response.ok) throw new StudioError("github_auth_failed", 502);
  const data = await response.json() as { token?: string };
  if (!data.token) throw new StudioError("github_auth_failed", 502);
  return data.token;
}
async function github<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path.startsWith("https://") ? path : `${api}${path}`, {
    ...init, headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "Picon-Content-Studio", "X-GitHub-Api-Version": "2022-11-28", ...init.headers }, cache: "no-store",
  });
  if (response.status === 404) throw new StudioError("not_found", 404);
  if (!response.ok) throw new StudioError(response.status === 409 || response.status === 422 ? "github_conflict" : "github_request_failed", response.status === 409 || response.status === 422 ? 409 : 502);
  return response.json() as Promise<T>;
}
type Content = { name: string; path: string; sha: string; type: string; content?: string; encoding?: string };
async function directory(token: string, path: string): Promise<Content[]> {
  try { const data = await github<Content[]>(token, `/contents/${path}?ref=${encodeURIComponent(contentBranch())}`); return Array.isArray(data) ? data : []; }
  catch (error) { if (error instanceof StudioError && error.status === 404) return []; throw error; }
}
export async function listContent(token: string, markStage?: (stage: SyncStage) => void) {
  markStage?.("branch_ref");
  const commitSha = await branchHead(token);
  markStage?.("commit");
  const commit = await github<{ tree: { sha: string } }>(token, `/git/commits/${commitSha}`);
  markStage?.("tree");
  const snapshot = await github<{ truncated: boolean; tree: { path: string; sha: string; type: string }[] }>(token, `/git/trees/${commit.tree.sha}?recursive=1`);
  if (snapshot.truncated) throw new StudioError("github_tree_truncated", 502);
  const files = snapshot.tree.filter((item) => item.type === "blob");
  const readBlob = async (sha: string) => {
    const blob = await github<{ content: string; encoding: string }>(token, `/git/blobs/${sha}`);
    if (blob.encoding !== "base64") throw new StudioError("article_unavailable", 502);
    return Buffer.from(blob.content, "base64").toString();
  };
  const articleFiles = files.filter((file) => /^content\/insights\/.+\.mdx?$/.test(file.path));
  const categoryFiles = files.filter((file) => /^content\/insight-categories\/[^/]+\.json$/.test(file.path));
  markStage?.("article_blobs");
  const articles = (await Promise.all(articleFiles.map(async (file) => articleFromBlob(file.path, await readBlob(file.sha), file.sha)))).filter((article) => article !== null);
  markStage?.("category_blobs");
  const categories = await Promise.all(categoryFiles.map(async (file) => JSON.parse(await readBlob(file.sha)) as { slug: string; name: string }));
  markStage?.("response_assembly");
  const media = files.filter((file) => /^public\/uploads\/insights\/[^/]+\.(png|jpe?g|webp|gif)$/i.test(file.path)).map((file) => `/${file.path.replace(/^public\//, "")}`);
  return { articles, categories, media, branch: contentBranch(), commitSha, synchronizedAt: new Date().toISOString() };
}
export async function getArticle(token: string, path: string, commitSha: string) {
  if (!validArticlePath(path)) throw new StudioError("article_invalid");
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const file = await github<Content>(token, `/contents/${encodedPath}?ref=${commitSha}`);
  if (!file.content) throw new StudioError("article_unavailable", 502);
  const slug = path.split("/").pop()!.replace(/\.mdx?$/, "");
  return { article: parseArticle(Buffer.from(file.content, "base64").toString(), slug), sha: file.sha, path };
}
export async function branchHead(token: string) {
  const branch = contentBranch();
  const ref = await github<{ object: { sha: string } }>(token, `/git/ref/heads/${branch.split("/").map(encodeURIComponent).join("/")}`);
  return ref.object.sha;
}
export async function articleCommitSha(token: string, path: string, branchSha: string) {
  const params = new URLSearchParams({ sha: branchSha, path, per_page: "1" });
  const commits = await github<{ sha: string }[]>(token, `/commits?${params}`);
  return commits[0]?.sha || null;
}
export async function commitDetails(token: string, sha: string) {
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new StudioError("commit_invalid");
  return github<{ sha: string; commit: { message: string }; author: { login: string } | null; files?: { filename: string; status: string }[] }>(token, `/commits/${sha}`);
}
export type PendingImage = { id: string; bytes: Buffer; type: string };

export async function saveArticle(token: string, article: StudioArticle, previousSlug: string | null, expectedSha: string | null, images: PendingImage[], categories: string[], knownSlugs: string[], sourcePath: string | null, expectedBranchSha: string) {
  if (!article || typeof article.slug !== "string" || typeof article.title !== "string" || typeof article.excerpt !== "string" || typeof article.body !== "string" || typeof article.category !== "string" || !Array.isArray(article.tags)) throw new StudioError("article_invalid");
  validateArticle({ ...article, coverImage: typeof article.coverImage === "string" && article.coverImage.startsWith("upload:") ? "/uploads/insights/pending.png" : article.coverImage }, categories);
  const branch = contentBranch();
  if (branch === "master" && process.env.PICON_ALLOW_PRODUCTION_PUBLISHING !== "true") throw new StudioError("production_publishing_disabled", 403);
  const refPath = `/git/ref/heads/${branch.split("/").map(encodeURIComponent).join("/")}`;
  const ref = await github<{ object: { sha: string } }>(token, refPath);
  if (ref.object.sha !== expectedBranchSha) throw new StudioError("github_conflict", 409);
  const parent = await github<{ tree: { sha: string } }>(token, `/git/commits/${ref.object.sha}`);
  if (sourcePath && !validArticlePath(sourcePath)) throw new StudioError("article_invalid");
  if (sourcePath?.endsWith(".mdx")) throw new StudioError("mdx_edit_not_supported", 400);
  const currentPath = sourcePath || `content/insights/${article.slug}.md`;
  if (previousSlug && previousSlug !== article.slug) throw new StudioError("slug_change_not_supported", 400);
  if (Boolean(previousSlug) !== Boolean(sourcePath)) throw new StudioError("article_invalid");
  const existing = await directory(token, "content/insights");
  if (!previousSlug && (knownSlugs.includes(article.slug) || existing.some((file) => file.name === `${article.slug}.mdx`))) throw new StudioError("slug_exists", 409);
  let currentSha: string | undefined;
  if (previousSlug) {
    try { currentSha = (await github<Content>(token, `/contents/${currentPath.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`)).sha; }
    catch (error) { if (!(error instanceof StudioError) || error.status !== 404) throw error; }
  }
  const versionError = articleVersionError(currentSha, previousSlug, expectedSha);
  if (versionError) throw new StudioError(versionError, 409);
  const media = await directory(token, "public/uploads/insights");
  const entries: { path: string; mode: "100644"; type: "blob"; sha: string }[] = [];
  for (const image of images) {
    const extension = imageExtension(image.type);
    if (!extension || !validImageBytes(image.bytes, image.type) || !/^[a-zA-Z0-9-]{1,80}$/.test(image.id)) throw new StudioError("image_invalid", 400);
    const name = `${randomUUID()}.${extension}`;
    const path = `public/uploads/insights/${name}`;
    if (media.some((file) => file.path === path)) throw new StudioError("image_conflict", 409);
    const blob = await github<{ sha: string }>(token, "/git/blobs", { method: "POST", body: JSON.stringify({ content: image.bytes.toString("base64"), encoding: "base64" }) });
    entries.push({ path, mode: "100644", type: "blob", sha: blob.sha });
    const placeholder = `upload:${image.id}`;
    article.body = article.body.replaceAll(placeholder, `/uploads/insights/${name}`);
    if (article.coverImage === placeholder) article.coverImage = `/uploads/insights/${name}`;
  }
  if (/upload:[a-zA-Z0-9-]+/.test(article.body) || article.coverImage?.startsWith("upload:")) throw new StudioError("image_missing", 400);
  validateArticle(article, categories);
  const fileBlob = await github<{ sha: string }>(token, "/git/blobs", { method: "POST", body: JSON.stringify({ content: serializeArticle(article), encoding: "utf-8" }) });
  entries.push({ path: currentPath, mode: "100644", type: "blob", sha: fileBlob.sha });
  const tree = await github<{ sha: string }>(token, "/git/trees", { method: "POST", body: JSON.stringify({ base_tree: parent.tree.sha, tree: entries }) });
  const commit = await github<{ sha: string }>(token, "/git/commits", { method: "POST", body: JSON.stringify({ message: `${article.status === "Published" ? "Publish" : "Save"} Insight: ${article.title}`, tree: tree.sha, parents: [ref.object.sha] }) });
  const latest = await github<{ object: { sha: string } }>(token, refPath);
  if (latest.object.sha !== ref.object.sha) throw new StudioError("github_conflict", 409);
  await github(token, `/git/refs/heads/${branch.split("/").map(encodeURIComponent).join("/")}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }) });
  return { commitSha: commit.sha, articleSha: fileBlob.sha, article, path: currentPath };
}

export async function uploadMedia(token: string, bytes: Buffer, type: string) {
  const extension = imageExtension(type);
  if (!extension || !validImageBytes(bytes, type)) throw new StudioError("image_invalid");
  const branch = contentBranch();
  if (branch === "master" && process.env.PICON_ALLOW_PRODUCTION_PUBLISHING !== "true") throw new StudioError("production_publishing_disabled", 403);
  const refPath = `/git/ref/heads/${branch.split("/").map(encodeURIComponent).join("/")}`;
  const ref = await github<{ object: { sha: string } }>(token, refPath);
  const parent = await github<{ tree: { sha: string } }>(token, `/git/commits/${ref.object.sha}`);
  const path = `public/uploads/insights/${randomUUID()}.${extension}`;
  const blob = await github<{ sha: string }>(token, "/git/blobs", { method: "POST", body: JSON.stringify({ content: bytes.toString("base64"), encoding: "base64" }) });
  const tree = await github<{ sha: string }>(token, "/git/trees", { method: "POST", body: JSON.stringify({ base_tree: parent.tree.sha, tree: [{ path, mode: "100644", type: "blob", sha: blob.sha }] }) });
  const commit = await github<{ sha: string }>(token, "/git/commits", { method: "POST", body: JSON.stringify({ message: "Upload Insights media", tree: tree.sha, parents: [ref.object.sha] }) });
  const latest = await github<{ object: { sha: string } }>(token, refPath);
  if (latest.object.sha !== ref.object.sha) throw new StudioError("github_conflict", 409);
  await github(token, `/git/refs/heads/${branch.split("/").map(encodeURIComponent).join("/")}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }) });
  return { path: `/${path.replace(/^public\//, "")}`, commitSha: commit.sha };
}
