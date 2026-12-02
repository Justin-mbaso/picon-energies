import { useCallback, useEffect, useState } from "react";
import { useCMS } from "tinacms";
import "./studio.css";

type StudioArticle = { title?: string; status?: string; publishedDate?: string; updatedDate?: string; category?: { name?: string }; _sys?: { filename?: string } };
type StudioData = { articleConnection?: { totalCount?: number; edges?: { node?: StudioArticle }[] }; publishedConnection?: { totalCount?: number }; categoryConnection?: { totalCount?: number } };

export function Studio() {
  const cms = useCMS();
  const [data, setData] = useState<StudioData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      if (!cms.api.tina) throw new Error("Tina API unavailable");
      const response = await cms.api.tina?.request(`query StudioOverview {
        articleConnection(first: 100) { totalCount edges { node { ... on Article { title status publishedDate updatedDate category { ... on Category { name } } _sys { filename } } } } }
        publishedConnection: articleConnection(filter: { status: { eq: "Published" } }) { totalCount }
        categoryConnection { totalCount }
      }`, { variables: {} }) as { data?: StudioData } | StudioData | undefined;
      setData(response && "data" in response ? (response as { data?: StudioData }).data || null : response as StudioData || null);
    } catch { setError("The editorial data could not be loaded. Try refreshing."); }
    finally { setLoading(false); }
  }, [cms]);
  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const articles = data?.articleConnection?.edges?.map((edge) => edge.node).filter((article): article is StudioArticle => Boolean(article)) || [];
  const recent = [...articles].sort((a, b) => Date.parse(b.updatedDate || b.publishedDate || "1970") - Date.parse(a.updatedDate || a.publishedDate || "1970")).slice(0, 6);
  const recentDrafts = recent.filter((article) => article.status !== "Published").slice(0, 3);
  const recentPublished = recent.filter((article) => article.status === "Published").slice(0, 3);
  const published = data?.publishedConnection?.totalCount || 0;
  const total = data?.articleConnection?.totalCount || 0;
  const categories = data?.categoryConnection?.totalCount || 0;
  return <main className="picon-studio">
    <header className="picon-studio__header"><div><span className="picon-studio__logo" role="img" aria-label="Picon Energies" /><span className="picon-studio__eyebrow">PICON ENERGIES / EDITORIAL</span><h1>Picon Insights Studio</h1><p>Your workspace for useful energy and mobility stories.</p></div><a href="/" target="_blank" rel="noopener noreferrer">Open public website ↗</a></header>
    <nav className="picon-studio__actions" aria-label="Editorial actions"><a href="/admin/index.html#/collections/new/article">Create new article</a><a href="/admin/index.html#/collections/article">Manage articles</a><a href="/admin/index.html#/collections/category">Manage categories</a><button type="button" onClick={() => void refresh()}>Refresh overview</button></nav>
    {loading ? <p role="status">Loading editorial overview…</p> : error ? <p role="alert">{error}</p> : <>
      <section className="picon-studio__stats" aria-label="Editorial totals"><div><strong>{total}</strong><span>Total articles</span></div><div><strong>{published}</strong><span>Published</span></div><div><strong>{total - published}</strong><span>Drafts</span></div><div><strong>{categories}</strong><span>Categories</span></div></section>
      <section className="picon-studio__grid"><div className="picon-studio__panel"><h2>Recent articles</h2>{recent.length ? <ul className="picon-studio__articles">{recent.map((article, index) => <li key={`${article._sys?.filename || article.title}-${index}`}><div><strong>{article.title || "Untitled article"}</strong><small>{article.category?.name || "Uncategorised"} · {article.updatedDate || article.publishedDate ? new Date(article.updatedDate || article.publishedDate!).toLocaleDateString("en-NG") : "Not dated"}</small><a href={article._sys?.filename ? `/admin/index.html#/collections/edit/article/~/${encodeURIComponent(article._sys.filename)}` : "/admin/index.html#/collections/article"}>Edit article</a></div><span className={article.status === "Published" ? "published" : "draft"}>{article.status || "Draft"}</span></li>)}</ul> : <p>No articles yet. Create the first draft in Articles.</p>}</div>
      <div className="picon-studio__panel"><h2>Before publishing</h2><ol><li>Add a clear title and useful excerpt.</li><li>Select a category.</li><li>Add a cover image and meaningful alt text.</li><li>Review the article and SEO fields.</li><li>Set a publication date and change status to Published.</li></ol></div></section>
      <section className="picon-studio__activity" aria-label="Publishing activity">
        <div className="picon-studio__panel"><h2>Recently updated drafts</h2>{recentDrafts.length ? <ul>{recentDrafts.map((article) => <li key={article._sys?.filename || article.title}><span>{article.title || "Untitled article"}</span><span className="draft">Draft</span></li>)}</ul> : <p>No recent drafts.</p>}</div>
        <div className="picon-studio__panel"><h2>Recently published</h2>{recentPublished.length ? <ul>{recentPublished.map((article) => <li key={article._sys?.filename || article.title}><span>{article.title || "Untitled article"}</span><span className="published">Published</span></li>)}</ul> : <p>No recently published articles.</p>}</div>
      </section>
    </>}
    <aside className="picon-studio__access"><h2>Team access</h2><p>Team access and project permissions are managed through TinaCloud. Project Admins manage configuration and collaborators; Project Editors can create, edit and publish articles.</p><a href="https://app.tina.io" target="_blank" rel="noopener noreferrer">Open TinaCloud ↗</a></aside>
  </main>;
}
