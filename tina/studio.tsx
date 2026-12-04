import { useCallback, useEffect, useState } from "react";
import { useCMS } from "tinacms";
import { TinaMarkdown } from "tinacms/dist/rich-text";
import { articleEditUrl, loadConnectionPages, type StudioConnection } from "./studio-helpers";

type StudioArticle = { title?: string; slug?: string; excerpt?: string; coverImage?: string; imageAlt?: string; author?: string; body?: Parameters<typeof TinaMarkdown>[0]["content"]; status?: string; featured?: boolean; publishedDate?: string; updatedDate?: string; category?: { name?: string; slug?: string }; _sys?: { filename?: string; breadcrumbs?: string[] } };
type StudioData = { articleConnection?: StudioConnection<StudioArticle>; publishedConnection?: { totalCount?: number }; categoryConnection?: StudioConnection<{ name?: string; slug?: string }> };
const articleDate = (value?: string) => Date.parse(value || "") || 0;

export function Studio() {
  useEffect(() => {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/picon-studio.css";
    stylesheet.dataset.piconStudio = "";
    document.head.append(stylesheet);
    return () => stylesheet.remove();
  }, []);
  const cms = useCMS();
  const [data, setData] = useState<StudioData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"overview" | "all" | "drafts" | "published">("overview");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<"updated" | "published">("updated");
  const [preview, setPreview] = useState<StudioArticle | null>(null);
  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      if (!cms.api.tina) throw new Error("Tina API unavailable");
      const request = async (queryText: string, after?: string) => {
        const response = await cms.api.tina!.request(queryText, { variables: { after } }) as { data?: StudioData; errors?: unknown[] } | StudioData;
        if ("errors" in response && response.errors?.length) throw new Error("Tina query failed");
        return ("data" in response ? response.data || {} : response) as StudioData;
      };
      let publishedTotal = 0;
      const articleConnection = await loadConnectionPages(async (after) => {
        const page = await request(`query StudioArticles($after: String) {
          articleConnection(first: 100, after: $after) { totalCount pageInfo { hasNextPage endCursor } edges { node { ... on Article { title slug excerpt coverImage imageAlt author body status featured publishedDate updatedDate category { ... on Category { name slug } } _sys { filename breadcrumbs } } } } }
          publishedConnection: articleConnection(filter: { status: { eq: "Published" } }) { totalCount }
        }`, after);
        const connection = page.articleConnection;
        if (!connection) throw new Error("Article list unavailable");
        publishedTotal = page.publishedConnection?.totalCount || 0;
        return connection;
      });
      const categoryConnection = await loadConnectionPages(async (after) => {
        const page = await request(`query StudioCategories($after: String) {
          categoryConnection(first: 100, after: $after) { totalCount pageInfo { hasNextPage endCursor } edges { node { ... on Category { name slug } } } }
        }`, after);
        const connection = page.categoryConnection;
        if (!connection) throw new Error("Category list unavailable");
        return connection;
      });
      setData({ articleConnection, publishedConnection: { totalCount: publishedTotal }, categoryConnection });
    } catch { setError("The editorial data could not be loaded. Try refreshing."); }
    finally { setLoading(false); }
  }, [cms]);
  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const articles = data?.articleConnection?.edges?.map((edge) => edge.node).filter((article): article is StudioArticle => Boolean(article)) || [];
  const byRecent = [...articles].sort((a, b) => articleDate(b.updatedDate || b.publishedDate) - articleDate(a.updatedDate || a.publishedDate));
  const recent = byRecent.slice(0, 6);
  const filtered = articles.filter((article) => (view !== "drafts" || article.status !== "Published") && (view !== "published" || article.status === "Published") && (!category || article.category?.slug === category) && (!query || article.title?.toLowerCase().includes(query.toLowerCase()))).sort((a,b) => articleDate(sort === "published" ? b.publishedDate : b.updatedDate || b.publishedDate) - articleDate(sort === "published" ? a.publishedDate : a.updatedDate || a.publishedDate));
  const categoryNames = data?.categoryConnection?.edges?.flatMap(({ node }) => node?.slug ? [[node.slug, node.name || node.slug] as const] : []) || [];
  const recentDrafts = byRecent.filter((article) => article.status !== "Published").slice(0, 3);
  const recentPublished = byRecent.filter((article) => article.status === "Published").slice(0, 3);
  const published = data?.publishedConnection?.totalCount || 0;
  const total = data?.articleConnection?.totalCount || 0;
  const categories = data?.categoryConnection?.totalCount || 0;
  return <main className="picon-studio">
    <header className="picon-studio__header"><div><span className="picon-studio__logo" role="img" aria-label="Picon Energies" /><span className="picon-studio__eyebrow">PICON ENERGIES / EDITORIAL</span><h1>Picon Insights Studio</h1><p>Your workspace for managing Picon&apos;s energy and mobility insights.</p></div><div className="studio-header-actions"><a href="/insights" target="_blank" rel="noopener noreferrer">View Public Insights ↗</a><a className="studio-primary" href="/admin/index.html#/collections/new/article">Write New Article</a></div></header>
    <nav className="studio-nav" aria-label="Editorial navigation"><button type="button" aria-current={view === "overview" ? "page" : undefined} onClick={() => setView("overview")}>Overview</button><button type="button" aria-current={view === "all" ? "page" : undefined} onClick={() => setView("all")}>All Articles</button><button type="button" aria-current={view === "drafts" ? "page" : undefined} onClick={() => setView("drafts")}>Drafts</button><button type="button" aria-current={view === "published" ? "page" : undefined} onClick={() => setView("published")}>Published</button><a href="/admin/index.html#/collections/category/~">Categories</a><a href="/admin/index.html#/screens/media_manager">Media Library</a></nav>
    {preview && <section className="studio-preview" aria-label="Saved article preview"><div className="studio-preview__toolbar"><div><strong>Saved article preview</strong><p>This shows the last saved version inside your authenticated Studio. Save edits, then refresh the overview to update it.</p></div><button type="button" onClick={() => setPreview(null)}>Close preview</button></div><div className="insights-page"><div className="insights-shell"><article className="insight-article"><header className="insight-article__header"><p className="insight-eyebrow">{preview.category?.name || "Insights"}</p><h1>{preview.title || "Untitled article"}</h1><p>{preview.excerpt}</p><div className="insight-meta"><span>By {preview.author || "Picon Editorial Team"}</span><span>{preview.publishedDate ? new Date(preview.publishedDate).toLocaleDateString("en-NG") : "Draft"}</span></div></header>{preview.coverImage && <div className="studio-preview__cover" role="img" aria-label={preview.imageAlt || "Article cover"} style={{ backgroundImage: `url(${JSON.stringify(preview.coverImage)})` }} />}<div className="insight-prose">{preview.body && <TinaMarkdown content={preview.body} />}</div></article></div></div></section>}
    {loading ? <p role="status">Loading editorial overview…</p> : error ? <p role="alert">{error} <button type="button" onClick={() => void refresh()}>Retry</button></p> : <>
      {view === "overview" ? <><section className="picon-studio__stats" aria-label="Editorial totals"><div><strong>{total}</strong><span>Total articles</span></div><div><strong>{published}</strong><span>Published</span></div><div><strong>{total - published}</strong><span>Drafts</span></div><div><strong>{categories}</strong><span>Categories</span></div></section>
      <section className="picon-studio__grid"><div className="picon-studio__panel"><h2>Recent articles</h2>{recent.length ? <ul className="picon-studio__articles">{recent.map((article, index) => <li key={`${article._sys?.filename || article.title}-${index}`}><div><strong>{article.title || "Untitled article"}</strong><small>{article.category?.name || "Uncategorised"} · {article.updatedDate || article.publishedDate ? new Date(article.updatedDate || article.publishedDate!).toLocaleDateString("en-NG") : "Not dated"}{article.featured ? " · Featured" : ""}</small><a href={articleEditUrl(article)}>Edit article</a><button type="button" onClick={() => setPreview(article)}>Preview saved</button>{article.status === "Published" && article.slug && <a href={`/insights/${encodeURIComponent(article.slug)}`} target="_blank" rel="noopener noreferrer">View live</a>}</div><span className={article.status === "Published" ? "published" : "draft"}>{article.status || "Draft"}</span></li>)}</ul> : <p>No articles yet. <a href="/admin/index.html#/collections/new/article">Write the first draft.</a></p>}</div>
      <div className="picon-studio__panel"><h2>Before publishing</h2><ol><li>Add a clear title and useful excerpt.</li><li>Select a category.</li><li>Add a cover image and meaningful alt text.</li><li>Review the article and SEO fields.</li><li>Set a publication date and change status to Published.</li></ol><div className="studio-quick-actions"><a href="/admin/index.html#/collections/new/article">Write New Article</a><a href="/admin/index.html#/collections/article/~">View All Articles</a><a href="/admin/index.html#/collections/category/~">Manage Categories</a><a href="/admin/index.html#/screens/media_manager">Open Media Library</a></div></div></section>
      <section className="picon-studio__activity" aria-label="Publishing activity">
        <div className="picon-studio__panel"><h2>Recently updated drafts</h2>{recentDrafts.length ? <ul>{recentDrafts.map((article) => <li key={article._sys?.filename || article.title}><span>{article.title || "Untitled article"}</span><span className="draft">Draft</span></li>)}</ul> : <p>No recent drafts.</p>}</div>
        <div className="picon-studio__panel"><h2>Recently published</h2>{recentPublished.length ? <ul>{recentPublished.map((article) => <li key={article._sys?.filename || article.title}><span>{article.title || "Untitled article"}</span><span className="published">Published</span></li>)}</ul> : <p>No recently published articles.</p>}</div>
      </section></> : <section className="picon-studio__panel"><div className="studio-list-header"><div><p className="picon-studio__eyebrow">ARTICLE MANAGEMENT</p><h2>{view === "all" ? "All Articles" : view === "drafts" ? "Drafts" : "Published"}</h2></div><a className="studio-primary" href="/admin/index.html#/collections/new/article">Write New Article</a></div><div className="studio-filters"><label>Search title<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find an article" /></label><label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categoryNames.map(([slug,name]) => <option value={slug} key={slug}>{name}</option>)}</select></label><label>Sort by<select value={sort} onChange={(event) => setSort(event.target.value as "updated" | "published")}><option value="updated">Last updated</option><option value="published">Publication date</option></select></label></div>{filtered.length ? <div className="studio-table-wrap"><table><thead><tr><th>Article</th><th>Category</th><th>Status</th><th>Featured</th><th>Date</th><th>Action</th></tr></thead><tbody>{filtered.map((article) => <tr key={article._sys?.filename || article.title}><td><a href={articleEditUrl(article)}>{article.title || "Untitled article"}</a>{article.featured && <small> · Featured</small>}</td><td>{article.category?.name || "Uncategorised"}</td><td><span className={article.status === "Published" ? "published" : "draft"}>{article.status || "Draft"}</span></td><td>{article.featured ? "Yes" : "No"}</td><td>{article.updatedDate || article.publishedDate ? new Date(article.updatedDate || article.publishedDate!).toLocaleDateString("en-NG") : "Not dated"}</td><td><a href={articleEditUrl(article)}>Edit</a><button type="button" onClick={() => setPreview(article)}>Preview saved</button>{article.status === "Published" && article.slug && <a href={`/insights/${encodeURIComponent(article.slug)}`} target="_blank" rel="noopener noreferrer"> View live</a>}</td></tr>)}</tbody></table></div> : <p className="studio-empty">No matching articles. <button type="button" onClick={() => {setQuery("");setCategory("");}}>Clear filters</button></p>}</section>}
    </>}
    <aside className="picon-studio__access"><h2>Team access</h2><p>Team access and project permissions are managed through TinaCloud. Project Admins manage configuration and collaborators; Project Editors can create, edit and publish articles.</p><a href="https://app.tina.io" target="_blank" rel="noopener noreferrer">Open TinaCloud ↗</a></aside>
  </main>;
}
