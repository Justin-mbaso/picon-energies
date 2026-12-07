"use client";

import { useEffect, useState } from "react";
import { deploymentTitle, type DeploymentRecord } from "@/lib/studio/deployment-status";

type History = {
  branch: string;
  checkedAt: string;
  summary: { total: number; successful: number; building: number; failed: number };
  deployments: DeploymentRecord[];
  warning?: string;
};

const errors: Record<string, string> = {
  unauthorized: "Your Studio session expired. Sign in again.",
  netlify_not_configured: "Netlify deployment tracking is not configured on this server.",
  netlify_auth_failed: "Netlify denied access. Check the site ID and API token.",
  netlify_request_failed: "Netlify deployment history is temporarily unavailable. Try refreshing.",
  netlify_response_invalid: "Netlify returned an unexpected deployment response.",
  deployment_history_failed: "Deployment history could not be loaded. Try refreshing.",
};

export function DeploymentDashboard() {
  const [history, setHistory] = useState<History | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/studio/deployments", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "deployment_history_failed");
        return data as History;
      })
      .then((data) => { setHistory(data); setError(""); })
      .catch((cause) => { if (!controller.signal.aborted) setError(errors[cause instanceof Error ? cause.message : ""] || errors.deployment_history_failed); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refreshKey]);

  function refresh() { setLoading(true); setError(""); setRefreshKey((value) => value + 1); }
  const summary = history?.summary;
  return <section className="studio-deploy-dashboard" aria-busy={loading}>
    <div className="studio-title-row"><div><p className="studio-eyebrow">DEPLOYMENT</p><h1>Publishing status</h1><p className="studio-lede">Recent Netlify deployments for the content branch, including changes made outside this browser session.</p></div><button className="studio-button" type="button" disabled={loading} onClick={refresh}>{loading ? "Checking…" : "Refresh deployments"}</button></div>
    <p className="studio-deploy-checked" aria-live="polite">{history ? <>Branch: <code>{history.branch}</code> · Last checked: <time dateTime={history.checkedAt}>{new Date(history.checkedAt).toLocaleString()}</time></> : loading ? "Loading deployment history…" : "No deployment history loaded."}</p>
    {error && <p className="studio-alert" role="alert">{error}{history && " Showing the previous snapshot."}</p>}
    {history?.warning && <p className="studio-alert" role="status">GitHub commit details are {history.warning === "github_metadata_partial" ? "partly" : "currently"} unavailable. Netlify deployment statuses remain current.</p>}
    {summary && <div className="studio-deploy-stats" aria-label="Recent deployment summary">
      <div><strong>{summary.total}</strong><span>Recent deployments</span></div><div><strong>{summary.successful}</strong><span>Successful</span></div><div><strong>{summary.building}</strong><span>Building</span></div><div><strong>{summary.failed}</strong><span>Failed</span></div>
    </div>}
    {history && history.deployments.length === 0 && <p>No deployments found for this branch.</p>}
    <ol className="studio-deploy-list">{history?.deployments.map((item) => <li key={item.id || item.commitSha}>
      <div className="studio-deploy-row"><div><code title={item.commitSha}>{item.commitSha ? item.commitSha.slice(0, 10) : "SHA unavailable"}</code><strong>{item.message || "Commit message unavailable"}</strong></div><span className="studio-deploy-status" data-state={item.status.state}>{deploymentTitle(item.status.state)}</span></div>
      <div className="studio-deploy-meta"><span>{item.branch}</span><span>{item.context === "deploy-preview" ? "Deploy Preview" : "Branch deployment"}</span><span>{item.createdAt ? <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time> : "Date unavailable"}</span><span>{item.origin === "studio" ? "Content Studio" : item.origin === "external" ? "External Git" : "Origin unknown"}</span></div>
      {item.articles.length > 0 && <ul className="studio-deploy-articles">{item.articles.map((article) => <li key={article.path}><span>{article.path.replace(/^content\/insights\//, "")}</span><small>{article.change}{article.status ? ` · ${article.status}` : ""}</small></li>)}</ul>}
      {item.status.state === "ready" && item.status.url && <a href={item.status.url} target="_blank" rel="noopener noreferrer">Open deployment ↗</a>}
      {item.status.state === "url_unavailable" && <p>Deployment succeeded, but no usable HTTPS URL is available.</p>}
      {item.status.state === "failed" && <p>{item.status.detail}</p>}
    </li>)}</ol>
  </section>;
}
