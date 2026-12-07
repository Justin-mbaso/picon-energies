export type DeploymentStatus = { state: "unconfigured" | "auth_failed" | "unavailable" | "not_found" | "building" | "failed" | "ready" | "url_unavailable"; url?: string; detail?: string };
export const deploymentTitle = (state?: DeploymentStatus["state"]) => ({
  unconfigured: "Deployment check not configured",
  auth_failed: "Netlify authentication failed",
  unavailable: "Deployment status unavailable",
  not_found: "Awaiting Netlify deployment",
  building: "Netlify deployment building",
  failed: "Netlify deployment failed",
  ready: "Netlify deploy ready",
  url_unavailable: "Deployment succeeded; URL unavailable",
} as Record<DeploymentStatus["state"], string>)[state || "not_found"];
export type Deploy = { id?: string; state?: string; branch?: string; context?: string; commit_ref?: string; created_at?: string; deploy_ssl_url?: string; ssl_url?: string; deploy_url?: string; url?: string };
export type DeploymentRecord = { id: string; commitSha: string; branch: string; context: string; createdAt: string; status: DeploymentStatus; message?: string; origin: "studio" | "external" | "unknown"; articles: { path: string; change: string; status?: "Draft" | "Published" }[] };

function parsedUrl(value?: string) {
  try { return value ? new URL(value) : null; } catch { return null; }
}

function liveUrl(deploy: Deploy) {
  const preview = deploy.context === "deploy-preview";
  const previewHost = parsedUrl(deploy.deploy_ssl_url)?.hostname || parsedUrl(deploy.deploy_url)?.hostname;
  for (const value of [deploy.deploy_ssl_url, deploy.ssl_url, deploy.deploy_url, deploy.url]) {
    const url = parsedUrl(value);
    if (!url || url.protocol !== "https:" || url.username || url.password) continue;
    if (preview && (previewHost ? url.hostname !== previewHost : value !== deploy.deploy_ssl_url)) continue;
    return url.href.replace(/\/$/, "");
  }
  return null;
}

export function deploymentForCommit(deploys: Deploy[], sha: string, branch: string): DeploymentStatus {
  const matches = deploys.filter((item) => item.commit_ref === sha && item.branch === branch);
  const deploy = matches.find((item) => item.context === "deploy-preview") || matches[0];
  if (!deploy) return { state: "not_found", detail: "Waiting for Netlify to detect this commit" };
  return statusForDeploy(deploy);
}

export function statusForDeploy(deploy: Deploy): DeploymentStatus {
  if (["error", "failed", "canceled"].includes(deploy.state || "")) return { state: "failed", detail: `Netlify deployment ${deploy.state}` };
  if (deploy.state !== "ready") return { state: "building", detail: `Netlify deployment: ${deploy.state || "queued"}` };
  const url = liveUrl(deploy);
  return url ? { state: "ready", url, detail: "Netlify deployment is ready" } : { state: "url_unavailable", detail: "Deployment succeeded, but its HTTPS preview URL is unavailable" };
}

export function recentDeployments(deploys: Deploy[], branch: string): DeploymentRecord[] {
  return deploys.filter((item) => item.branch === branch && ["deploy-preview", "branch-deploy"].includes(item.context || ""))
    .sort((a, b) => (Date.parse(b.created_at || "") || 0) - (Date.parse(a.created_at || "") || 0))
    .slice(0, 10).map((item) => ({
      id: item.id || "", commitSha: item.commit_ref || "", branch,
      context: item.context || "", createdAt: item.created_at || "",
      status: statusForDeploy(item), origin: "unknown" as const, articles: [],
    }));
}

export function deploymentSummary(records: DeploymentRecord[]) {
  return {
    total: records.length,
    successful: records.filter((item) => ["ready", "url_unavailable"].includes(item.status.state)).length,
    building: records.filter((item) => item.status.state === "building").length,
    failed: records.filter((item) => item.status.state === "failed").length,
  };
}

export function commitOrigin(login: string | undefined, message: string, hasArticleChange: boolean): DeploymentRecord["origin"] {
  if (!hasArticleChange) return "unknown";
  if (login === "picon-content-studio[bot]" && /^(Publish|Save) Insight: /.test(message)) return "studio";
  if (login && !login.endsWith("[bot]")) return "external";
  return "unknown";
}
