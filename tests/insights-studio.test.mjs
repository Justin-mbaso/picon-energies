import assert from "node:assert/strict";
import test from "node:test";
import { articleFromBlob, slugify, categoryReference, parseArticle, serializeArticle, validArticlePath, validateArticle } from "../src/lib/studio/article.ts";
import { commitOrigin, deploymentForCommit, deploymentSummary, deploymentTitle, recentDeployments } from "../src/lib/studio/deployment-status.ts";
import { articleVersionError, imageExtension, validImageBytes } from "../src/lib/studio/policies.ts";
import { allowedGithubId, makeSession, readSession } from "../src/lib/studio/session.ts";

const article = { slug: "solar-planning", title: "Solar planning", excerpt: "A guide to planning.", body: "## Start\n\nPlan **carefully**.", category: "solar-energy", author: "Picon Editorial Team", status: "Draft", featured: false, tags: ["solar"] };

test("editor generates safe slugs and preserves category references", () => {
  assert.equal(slugify("Solar & Storage: What's Next?"), "solar-storage-what-s-next");
  assert.equal(categoryReference("solar-energy"), "content/insight-categories/solar-energy.json");
});
test("draft creation and edit serialize to existing frontmatter and Markdown format", () => {
  validateArticle(article, ["solar-energy"]);
  const source = serializeArticle(article);
  assert.match(source, /category: content\/insight-categories\/solar-energy\.json/);
  assert.match(source, /status: Draft/);
  assert.match(source, /Plan \*\*carefully\*\*\./);
  const parsed = parseArticle(source);
  for (const [key, value] of Object.entries(article)) assert.deepEqual(parsed[key], value);
  assert.equal(parseArticle(source.replace(/^slug:.*\n/m, ""), "solar-planning").slug, "solar-planning");
  const edited = { ...article, body: "New body", status: "Published", publishedDate: "2026-12-03" };
  validateArticle(edited, ["solar-energy"]);
  assert.equal(parseArticle(serializeArticle(edited)).status, "Published");
});
test("GitHub snapshot accepts Markdown and MDX, including nested files, and carries blob versions", () => {
  const source = serializeArticle(article);
  const markdown = articleFromBlob("content/insights/solar-planning.md", source, "original");
  const mdx = articleFromBlob("content/insights/guides/solar-planning.mdx", source, "edited");
  assert.equal(markdown?.sha, "original");
  assert.equal(mdx?.path, "content/insights/guides/solar-planning.mdx");
  assert.equal(mdx?.sha, "edited");
  assert.equal(mdx?.category, "solar-energy");
  assert.equal(validArticlePath("content/insights/guides/New Article.mdx"), true);
  assert.equal(validArticlePath("content/insights/../secret.md"), false);
  assert.equal(articleFromBlob("content/insights/invalid.md", "---\nslug: invalid\n---\nBody", "sha"), null);
});
test("publishing and unpublishing require valid metadata and keep drafts private", () => {
  assert.throws(() => validateArticle({ ...article, status: "Published" }, ["solar-energy"]), /publication_date_invalid/);
  assert.throws(() => validateArticle({ ...article, category: "missing" }, ["solar-energy"]), /category_invalid/);
  assert.throws(() => validateArticle({ ...article, slug: "../unsafe" }, ["solar-energy"]), /article_invalid/);
  assert.equal(parseArticle(serializeArticle({ ...article, status: "Draft", publishedDate: "2026-12-03" })).status, "Draft");
});
test("cover images need approved local paths and alt text", () => {
  assert.throws(() => validateArticle({ ...article, coverImage: "https://evil.example/a.jpg" }, ["solar-energy"]), /image_invalid/);
  assert.throws(() => validateArticle({ ...article, coverImage: "/uploads/insights/a.jpg" }, ["solar-energy"]), /image_alt_required/);
  validateArticle({ ...article, coverImage: "/uploads/insights/a.jpg", imageAlt: "Solar roof" }, ["solar-energy"]);
});
test("ready Netlify preview uses the deployed HTTPS URL, not the production domain", () => {
  const sha = "2d8f8232d0b639c79ee9e56686ffdf2bc36c2dea";
  const branch = "feature/picon-insights-cms";
  const deploy = { id: "6b11c763ece8e89f092e828a", state: "ready", branch, context: "deploy-preview", commit_ref: sha,
    deploy_ssl_url: "https://deploy-preview-3--picon-energies.netlify.app", ssl_url: "https://piconenergies.com.ng",
    deploy_url: "http://deploy-preview-3--picon-energies.netlify.app", url: "https://piconenergies.com.ng" };
  const status = deploymentForCommit([deploy], sha, branch);
  assert.equal(status.state, "ready");
  assert.equal(status.url, deploy.deploy_ssl_url);
  assert.equal(deploymentForCommit([deploy], "different", branch).state, "not_found");
  assert.equal(deploymentForCommit([deploy], sha, "master").state, "not_found");
  assert.equal(deploymentForCommit([{ ...deploy, state: "building" }], sha, branch).state, "building");
  assert.equal(deploymentForCommit([{ ...deploy, state: "error" }], sha, branch).state, "failed");
  assert.equal(deploymentTitle("failed"), "Netlify deployment failed");
  assert.equal(deploymentTitle("auth_failed"), "Netlify authentication failed");
  assert.equal(deploymentTitle("unconfigured"), "Deployment check not configured");
  assert.equal(deploymentTitle("url_unavailable"), "Deployment succeeded; URL unavailable");
  assert.equal(deploymentForCommit([{ ...deploy, deploy_ssl_url: undefined }], sha, branch).state, "url_unavailable");
  assert.equal(deploymentForCommit([{ ...deploy, deploy_ssl_url: "http://deploy-preview-3--picon-energies.netlify.app" }], sha, branch).state, "url_unavailable");
  assert.equal(deploymentForCommit([{ ...deploy, context: "production", deploy_ssl_url: undefined, deploy_url: "https://production.example" }], sha, branch).url, deploy.ssl_url);
  assert.equal(deploymentForCommit([{ ...deploy, context: "branch-deploy" }, deploy], sha, branch).url, deploy.deploy_ssl_url);
});
test("global deployment history selects recent branch records without a browser-session commit", () => {
  const branch = "feature/picon-insights-cms";
  const deploys = [
    { id: "older", state: "ready", branch, context: "deploy-preview", commit_ref: "2d8f8232d0b639c79ee9e56686ffdf2bc36c2dea", created_at: "2026-12-03T19:47:47Z", deploy_ssl_url: "https://deploy-preview-3--picon-energies.netlify.app", ssl_url: "https://piconenergies.com.ng" },
    { id: "newer", state: "ready", branch, context: "deploy-preview", commit_ref: "43adea9fc1421c8fd5f7892997295336aaea809e", created_at: "2026-12-04T03:02:17Z", deploy_ssl_url: "https://deploy-preview-3--picon-energies.netlify.app" },
    { id: "manual", state: "building", branch, context: "branch-deploy", commit_ref: "3015d6368a14e253fcc86b36cbf4039b8d601e7c", created_at: "2026-12-04T04:00:00Z" },
    { id: "no-commit", state: "error", branch, context: "branch-deploy", created_at: "2026-12-03T18:00:00Z" },
    { id: "other", state: "error", branch: "master", context: "production", commit_ref: "other", created_at: "2026-12-04T05:00:00Z" },
  ];
  const records = recentDeployments(deploys, branch);
  assert.deepEqual(records.map((item) => item.id), ["manual", "newer", "older", "no-commit"]);
  assert.equal(records[1].status.url, "https://deploy-preview-3--picon-energies.netlify.app");
  assert.deepEqual(deploymentSummary(records), { total: 4, successful: 2, building: 1, failed: 1 });
  assert.equal(commitOrigin("picon-content-studio[bot]", "Publish Insight: bad guy", true), "studio");
  assert.equal(commitOrigin("Justin-mbaso", "Add draft article", true), "external");
  assert.equal(commitOrigin(undefined, "Publish Insight: bad guy", true), "unknown");
  assert.equal(commitOrigin("picon-content-studio[bot]", "Publish Insight: bad guy", false), "unknown");
});
test("GitHub writes reject duplicate slugs and stale article versions", () => {
  assert.equal(articleVersionError("existing", null, null), "slug_exists");
  assert.equal(articleVersionError("newer", "solar-planning", "older"), "article_changed");
  assert.equal(articleVersionError(undefined, "solar-planning", "older"), "article_changed");
  assert.equal(articleVersionError("matching", "solar-planning", "matching"), null);
});
test("media policy accepts only supported image types", () => {
  assert.equal(imageExtension("image/png"), "png");
  assert.equal(imageExtension("image/webp"), "webp");
  assert.equal(imageExtension("text/html"), undefined);
  assert.equal(validImageBytes(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(4)]), "image/png"), true);
  assert.equal(validImageBytes(Buffer.from("<script>bad</script>"), "image/png"), false);
});
test("session requires an approved immutable account ID and rejects tampering or expiry", () => {
  const priorSecret = process.env.PICON_STUDIO_SESSION_SECRET;
  const priorIds = process.env.PICON_STUDIO_ALLOWED_GITHUB_IDS;
  try {
    process.env.PICON_STUDIO_SESSION_SECRET = "test-secret-with-at-least-thirty-two-characters";
    process.env.PICON_STUDIO_ALLOWED_GITHUB_IDS = "123,456";
    assert.equal(allowedGithubId(123), true);
    assert.equal(allowedGithubId(789), false);
    const cookie = makeSession(123, "editor", 1000);
    assert.equal(readSession(cookie, 2000)?.login, "editor");
    assert.equal(readSession(`${cookie}tampered`, 2000), null);
    assert.equal(readSession(cookie, 1000 + 9 * 60 * 60 * 1000), null);
    process.env.PICON_STUDIO_ALLOWED_GITHUB_IDS = "456";
    assert.equal(readSession(cookie, 2000), null);
  } finally {
    if (priorSecret === undefined) delete process.env.PICON_STUDIO_SESSION_SECRET; else process.env.PICON_STUDIO_SESSION_SECRET = priorSecret;
    if (priorIds === undefined) delete process.env.PICON_STUDIO_ALLOWED_GITHUB_IDS; else process.env.PICON_STUDIO_ALLOWED_GITHUB_IDS = priorIds;
  }
});
