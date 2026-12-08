import "server-only";
import { contentBranch, commitDetails, getArticle, installationToken } from "./github";
import { commitOrigin, deploymentSummary, recentDeployments, type Deploy, type DeploymentRecord } from "./deployment-status";

export class DeploymentHistoryError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}

export async function deploymentHistory() {
  const site = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_API_TOKEN;
  if (!site || !token) throw new DeploymentHistoryError("netlify_not_configured", 503);

  const branch = contentBranch();
  const url = new URL(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(site)}/deploys`);
  url.searchParams.set("branch", branch);
  url.searchParams.set("per_page", "100");
  let response: Response;
  try {
    response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, "User-Agent": "Picon-Content-Studio" }, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new DeploymentHistoryError("netlify_request_failed", 502);
  }
  if (response.status === 401 || response.status === 403) throw new DeploymentHistoryError("netlify_auth_failed", 502);
  if (!response.ok) throw new DeploymentHistoryError("netlify_request_failed", 502);
  let data: unknown;
  try { data = await response.json(); } catch { throw new DeploymentHistoryError("netlify_response_invalid", 502); }
  if (!Array.isArray(data)) throw new DeploymentHistoryError("netlify_response_invalid", 502);
  const deployments = recentDeployments(data as Deploy[], branch);
  let warning: string | undefined;

  try {
    const githubToken = await installationToken();
    const enriched = await Promise.allSettled(deployments.map(async (record): Promise<DeploymentRecord> => {
      if (!/^[0-9a-f]{40}$/.test(record.commitSha)) return record;
      const commit = await commitDetails(githubToken, record.commitSha);
      if (commit.sha !== record.commitSha) return record;
      const changed = (commit.files || []).filter((file) => /^content\/insights\/.+\.mdx?$/.test(file.filename));
      const articles = await Promise.all(changed.map(async (file) => {
        if (file.status === "removed") return { path: file.filename, change: file.status };
        try {
          const { article } = await getArticle(githubToken, file.filename, record.commitSha);
          return { path: file.filename, change: file.status, status: article.status };
        } catch { return { path: file.filename, change: file.status }; }
      }));
      return { ...record, message: commit.commit.message.split("\n")[0].slice(0, 300), origin: commitOrigin(commit.author?.login, commit.commit.message, changed.length > 0), articles };
    }));
    enriched.forEach((result, index) => {
      if (result.status === "fulfilled") deployments[index] = result.value;
      else warning = "github_metadata_partial";
    });
  } catch { warning = "github_metadata_unavailable"; }

  return { branch, checkedAt: new Date().toISOString(), summary: deploymentSummary(deployments), deployments, warning };
}
