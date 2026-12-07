import "server-only";
import { contentBranch } from "./github";
import { deploymentForCommit, type DeploymentStatus } from "./deployment-status";
export async function checkDeployment(sha: string): Promise<DeploymentStatus> {
  const token = process.env.NETLIFY_API_TOKEN;
  const site = process.env.NETLIFY_SITE_ID;
  if (!token || !site) return { state: "unconfigured", detail: "Netlify deployment check is not configured" };
  const url = new URL(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(site)}/deploys`);
  url.searchParams.set("branch", contentBranch()); url.searchParams.set("per_page", "100");
  try {
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, "User-Agent": "Picon-Content-Studio" }, cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (response.status === 401 || response.status === 403) {
      console.warn("Studio deployment check: Netlify authentication failed", { status: response.status });
      return { state: "auth_failed", detail: "Netlify deployment access was denied" };
    }
    if (!response.ok) {
      console.warn("Studio deployment check: Netlify request failed", { status: response.status });
      return { state: "unavailable", detail: "Netlify deployment status is temporarily unavailable" };
    }
    return deploymentForCommit(await response.json(), sha, contentBranch());
  } catch (error) {
    console.warn("Studio deployment check: Netlify request exception", { name: error instanceof Error ? error.name : "unknown" });
    return { state: "unavailable", detail: "Netlify deployment status is temporarily unavailable" };
  }
}
