"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageExtension from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import { slugify, type StudioArticle } from "@/lib/studio/article";
import { deploymentTitle, type DeploymentStatus } from "@/lib/studio/deployment-status";
import { DeploymentDashboard } from "./deployment-dashboard";

type Listed = Omit<StudioArticle, "body"> & { sha: string; path: string };
type Category = { name: string; slug: string };
type Listing = { articles: Listed[]; categories: Category[]; media: string[]; branch: string; commitSha: string; synchronizedAt: string };
const blank = (): StudioArticle => ({ slug: "", title: "", excerpt: "", body: "", category: "", author: "Picon Editorial Team", status: "Draft", tags: [], featured: false });
const messageFor = (code: string) => ({ github_not_configured: "GitHub publishing is not configured yet.", github_auth_failed: "GitHub App authentication failed. Check the server configuration.", github_conflict: "The branch changed while saving. Reload before trying again.", article_changed: "This article changed since you opened it. Reload before editing.", mdx_edit_not_supported: "MDX articles can be viewed here, but must be edited in the source repository. Refresh after pushing changes.", slug_exists: "That slug is already in use.", category_invalid: "Choose a valid category.", article_invalid: "Add a title, excerpt, article body and valid slug.", publication_date_invalid: "Choose a valid publication date.", image_invalid: "Upload a PNG, JPEG, WebP or GIF under 5 MB.", image_alt_required: "Add descriptive alternative text for the cover image.", unauthorized: "Your session expired. Sign in again.", production_publishing_disabled: "Publishing to master has not been enabled.", studio_request_failed: "The request failed. Your edits are still here." } as Record<string, string>)[code] || code;

export function Studio({ editorName }: { editorName: string }) {
  const [view, setView] = useState<"dashboard" | "articles" | "write" | "media" | "publishing">("dashboard");
  const [listing, setListing] = useState<Listing | null>(null);
  const [article, setArticle] = useState<StudioArticle>(blank);
  const [previousSlug, setPreviousSlug] = useState<string | null>(null);
  const [expectedSha, setExpectedSha] = useState<string | null>(null);
  const [sourcePath, setSourcePath] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [pending, setPending] = useState<{ id: string; file: File; url: string }[]>([]);
  const [commitSha, setCommitSha] = useState<string | null>(null);
  const [deployment, setDeployment] = useState<DeploymentStatus | null>(null);
  const [checkingDeployment, setCheckingDeployment] = useState(false);
  const activeArticle = useRef(0);
  const trackedCommit = useRef<string | null>(null);
  const deploymentInFlight = useRef(false);
  const [search, setSearch] = useState("");
  const editor = useEditor({ extensions: [StarterKit.configure({ link: { openOnClick: false } }), ImageExtension, Markdown], content: "", immediatelyRender: false });
  const refresh = useCallback(async (clearMessage = true) => {
    setSyncing(true);
    try { const response = await fetch("/api/studio/content", { cache: "no-store" }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setListing(data); if (clearMessage) setMessage(""); }
    catch (error) { if (clearMessage) setMessage(messageFor(error instanceof Error ? error.message : "studio_request_failed")); }
    finally { setSyncing(false); }
  }, []);
  useEffect(() => { const controller = new AbortController(); fetch("/api/studio/content", { cache: "no-store", signal: controller.signal }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); setListing(data); }).catch((error) => { if (!controller.signal.aborted) setMessage(messageFor(error instanceof Error ? error.message : "studio_request_failed")); }); return () => controller.abort(); }, []);
  const checkDeployment = useCallback(async (sha: string) => {
    if (deploymentInFlight.current) return;
    deploymentInFlight.current = true; setCheckingDeployment(true);
    try {
      const response = await fetch(`/api/studio/deployment?sha=${sha}`, { cache: "no-store" });
      const status = response.ok ? await response.json() as DeploymentStatus : { state: "unavailable" as const, detail: response.status === 401 ? "Studio session expired. Sign in again." : "Deployment status is unavailable" };
      if (trackedCommit.current === sha) setDeployment(status);
    } catch { if (trackedCommit.current === sha) setDeployment({ state: "unavailable", detail: "Deployment status is unavailable" }); }
    finally { deploymentInFlight.current = false; setCheckingDeployment(false); }
  }, []);
  const shouldPollDeployment = Boolean(commitSha && (!deployment || ["not_found", "building", "url_unavailable", "unavailable"].includes(deployment.state)));
  useEffect(() => {
    if (!commitSha || !shouldPollDeployment) return;
    const initial = window.setTimeout(() => void checkDeployment(commitSha), 0);
    const timer = window.setInterval(() => void checkDeployment(commitSha), 15000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [commitSha, shouldPollDeployment, checkDeployment]);
  function trackCommit(sha: string | null) { trackedCommit.current = sha; setCommitSha(sha); setDeployment(null); }
  function update<K extends keyof StudioArticle>(key: K, value: StudioArticle[K]) { setArticle((current) => ({ ...current, [key]: value })); }
  function startNew() { activeArticle.current++; setArticle(blank()); editor?.commands.setContent(""); setPreviousSlug(null); setExpectedSha(null); setSourcePath(null); setPending([]); trackCommit(null); setMessage(""); setView("write"); }
  async function openArticle(path: string) {
    const selection = ++activeArticle.current; setMessage(""); trackCommit(null);
    if (path.endsWith(".mdx")) { setMessage(messageFor("mdx_edit_not_supported")); return; }
    setBusy(true); try { const response = await fetch(`/api/studio/content?path=${encodeURIComponent(path)}`, { cache: "no-store" }); const data = await response.json(); if (!response.ok) throw new Error(data.error); if (selection !== activeArticle.current) return; setArticle(data.article); editor?.commands.setContent(data.article.body, { contentType: "markdown" }); setPreviousSlug(data.article.slug); setExpectedSha(data.sha); setSourcePath(data.path); setPending([]); trackCommit(data.article.status === "Published" ? data.commitSha : null); setView("write"); }
    catch (error) { if (selection === activeArticle.current) setMessage(messageFor(error instanceof Error ? error.message : "studio_request_failed")); } finally { setBusy(false); }
  }
  function addImage(file: File, cover = false) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 5_000_000) { setMessage(messageFor("image_invalid")); return; }
    const id = crypto.randomUUID(); const url = URL.createObjectURL(file);
    setPending((items) => [...items, { id, file, url }]);
    if (cover) update("coverImage", url); else editor?.chain().focus().setImage({ src: url, alt: file.name }).run();
  }
  const markdown = () => editor?.getMarkdown() || article.body;
  async function save(status: "Draft" | "Published") {
    if (!editor || busy || sourcePath?.endsWith(".mdx")) return;
    const selection = activeArticle.current; setBusy(true); setMessage(""); trackCommit(null);
    try {
      let body = markdown(); let coverImage = article.coverImage;
      for (const image of pending) { body = body.replaceAll(image.url, `upload:${image.id}`); if (coverImage === image.url) coverImage = `upload:${image.id}`; }
      const next: StudioArticle = { ...article, body, coverImage, status, updatedDate: new Date().toISOString(), publishedDate: status === "Published" ? article.publishedDate || new Date().toISOString().slice(0, 10) : article.publishedDate };
      const form = new FormData(); form.set("article", JSON.stringify(next)); if (previousSlug) form.set("previousSlug", previousSlug); if (expectedSha) form.set("expectedSha", expectedSha); if (sourcePath) form.set("sourcePath", sourcePath);
      for (const image of pending) form.set(`image:${image.id}`, image.file);
      const response = await fetch("/api/studio/content", { method: "POST", body: form }); const data = await response.json(); if (!response.ok) throw new Error(data.error);
      if (selection !== activeArticle.current) return;
      setArticle(data.article); setPreviousSlug(data.article.slug); setExpectedSha(data.articleSha); setSourcePath(data.path); editor.commands.setContent(data.article.body, { contentType: "markdown" }); setPending([]); trackCommit(status === "Published" ? data.commitSha : null); await refresh(false); if (selection === activeArticle.current) setMessage(status === "Published" ? "Published status committed. Waiting for Netlify before showing a live link." : "Draft saved to GitHub.");
    } catch (error) { if (selection === activeArticle.current) setMessage(messageFor(error instanceof Error ? error.message : "studio_request_failed")); } finally { setBusy(false); }
  }
  async function uploadLibraryImage(file: File) {
    setBusy(true);
    try { const form = new FormData(); form.set("image", file); const response = await fetch("/api/studio/media", { method: "POST", body: form }); const data = await response.json(); if (!response.ok) throw new Error(data.error); await refresh(); trackCommit(data.commitSha); setMessage(`Image uploaded: ${data.path}`); }
    catch (error) { setMessage(messageFor(error instanceof Error ? error.message : "media_upload_failed")); }
    finally { setBusy(false); }
  }
  const visible = listing?.articles.filter((item) => `${item.title} ${item.category} ${item.status}`.toLowerCase().includes(search.toLowerCase())) || [];
  const categoryName = listing?.categories.find((item) => item.slug === article.category)?.name || "Insights";
  return <div className="studio-shell">
    <header className="studio-header"><div><img src="/images/picon-logo-2.png" alt="Picon" /><span>CONTENT STUDIO</span></div><div><a href="/insights" target="_blank" rel="noopener noreferrer">View Insights ↗</a><span className="studio-user">{editorName}</span><form action="/api/studio/auth/logout" method="post"><button type="submit">Sign out</button></form></div></header>
    <div className="studio-layout"><nav className="studio-nav" aria-label="Studio navigation">{(["dashboard", "articles", "write", "media", "publishing"] as const).map((item) => <button key={item} type="button" aria-current={view === item ? "page" : undefined} onClick={() => item === "write" ? startNew() : setView(item)}>{({ dashboard: "Dashboard", articles: "Articles", write: "Write Article", media: "Media Library", publishing: "Publishing status" })[item]}</button>)}</nav>
    <div className="studio-main">{message && <p className="studio-notice" role="status">{message}</p>}
      {(view === "dashboard" || view === "articles") && <div className="studio-sync"><button type="button" disabled={syncing} onClick={() => void refresh()}>{syncing ? "Refreshing…" : "Refresh from GitHub"}</button><p>{listing ? <>Last synchronised: {new Date(listing.synchronizedAt).toLocaleString()} · {listing.branch} · commit <code>{listing.commitSha}</code></> : "Waiting for GitHub sync"}</p></div>}
      {view === "dashboard" && <><p className="studio-eyebrow">PICON INSIGHTS</p><h1>Good to see you, {editorName}.</h1><p className="studio-lede">Create useful stories about energy and mobility, then review the live deployment.</p><button className="studio-button" onClick={startNew}>Write New Article →</button><div className="studio-stats"><div><strong>{listing?.articles.length ?? "—"}</strong><span>Articles</span></div><div><strong>{listing?.articles.filter((item) => item.status === "Draft").length ?? "—"}</strong><span>Drafts</span></div><div><strong>{listing?.articles.filter((item) => item.status === "Published").length ?? "—"}</strong><span>Marked published</span></div></div><h2>Recent articles</h2><div className="studio-list">{listing?.articles.slice(0, 8).map((item) => <button key={item.path} onClick={() => openArticle(item.path)}><strong>{item.title}</strong><span>{item.status} · {item.category}{item.path.endsWith(".mdx") ? " · Repository edit only (MDX)" : ""}</span></button>)}</div></>}
      {view === "articles" && <><div className="studio-title-row"><div><p className="studio-eyebrow">EDITORIAL LIBRARY</p><h1>Articles</h1></div><button className="studio-button" onClick={startNew}>Write New Article</button></div><label className="studio-search">Search articles<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label><div className="studio-list">{visible.map((item) => <button key={item.path} onClick={() => openArticle(item.path)}><strong>{item.title}</strong><span>{item.status} · {item.category} · {item.slug}{item.path.endsWith(".mdx") ? " · Repository edit only (MDX)" : ""}</span></button>)}</div>{visible.length === 0 && <p>No matching articles.</p>}</>}
      {view === "write" && <><div className="studio-title-row"><div><p className="studio-eyebrow">{previousSlug ? "EDIT ARTICLE" : "NEW ARTICLE"}</p><h1>{previousSlug ? "Edit article" : "Write New Article"}</h1></div><div className="studio-actions"><button onClick={() => setPreview(true)}>Preview</button><button disabled={busy || sourcePath?.endsWith(".mdx")} onClick={() => save("Draft")}>Save Draft</button><button className="studio-button" disabled={busy || sourcePath?.endsWith(".mdx")} onClick={() => save("Published")}>Publish</button></div></div>
        <div className="studio-form-grid"><div className="studio-form-main"><label>Title<input value={article.title} onChange={(event) => { const title = event.target.value; setArticle((current) => ({ ...current, title, slug: previousSlug || current.slug && current.slug !== slugify(current.title) ? current.slug : slugify(title) })); }} /></label><label>Slug<input value={article.slug} onChange={(event) => update("slug", slugify(event.target.value))} disabled={Boolean(previousSlug)} /></label><label>Excerpt<textarea rows={3} value={article.excerpt} onChange={(event) => update("excerpt", event.target.value)} /></label><div className="studio-editor-label">Article body</div><div className="studio-toolbar" role="toolbar" aria-label="Article formatting"><button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>H2</button><button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>H3</button><button type="button" onClick={() => editor?.chain().focus().toggleBold().run()}><b>B</b></button><button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()}><i>I</i></button><button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()}>List</button><button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()}>1. List</button><button type="button" onClick={() => editor?.chain().focus().toggleBlockquote().run()}>Quote</button><button type="button" onClick={() => { const href = window.prompt("Link URL (https://)"); if (href?.startsWith("https://")) editor?.chain().focus().setLink({ href }).run(); }}>Link</button><label className="studio-upload-button">Image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => { const file = event.target.files?.[0]; if (file) addImage(file); event.target.value = ""; }} /></label></div><EditorContent editor={editor} className="studio-rich-editor insight-prose" /><p className="studio-hint">Images are saved with the article in the same GitHub commit.</p></div>
          <aside className="studio-form-side"><h2>Article details</h2><label>Category<select value={article.category} onChange={(event) => update("category", event.target.value)}><option value="">Choose category</option>{listing?.categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label><label>Author<input value={article.author} onChange={(event) => update("author", event.target.value)} /></label><label>Tags, separated by commas<input value={article.tags.join(", ")} onChange={(event) => update("tags", event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean))} /></label><label className="studio-checkbox"><input type="checkbox" checked={article.featured} onChange={(event) => update("featured", event.target.checked)} /> Featured article</label><label>Publication date<input type="date" value={article.publishedDate?.slice(0, 10) || ""} onChange={(event) => update("publishedDate", event.target.value)} /></label><label>Cover image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => { const file = event.target.files?.[0]; if (file) addImage(file, true); event.target.value = ""; }} /></label>{article.coverImage && <img className="studio-cover-thumb" src={article.coverImage} alt="Cover preview" />}<label>Cover image alt text<input value={article.imageAlt || ""} onChange={(event) => update("imageAlt", event.target.value)} /></label><label>SEO title<input value={article.seoTitle || ""} onChange={(event) => update("seoTitle", event.target.value)} /></label><label>SEO description<textarea rows={3} value={article.seoDescription || ""} onChange={(event) => update("seoDescription", event.target.value)} /></label></aside></div>
        {commitSha && article.status === "Published" && <div className="studio-deployment" role="status"><strong>{deploymentTitle(deployment?.state)}</strong><p>{deployment?.detail || "Checking Netlify status…"}</p>{deployment?.state === "ready" && deployment.url && article.publishedDate && new Date(article.publishedDate) <= new Date() && <a href={`${deployment.url.replace(/\/$/, "")}/insights/${article.slug}`} target="_blank" rel="noopener noreferrer">View deployed article ↗</a>}<button type="button" disabled={checkingDeployment} onClick={() => void checkDeployment(commitSha)}>{checkingDeployment ? "Checking…" : "Refresh deployment status"}</button></div>}</>}
      {view === "media" && <><p className="studio-eyebrow">ASSET LIBRARY</p><h1>Media Library</h1><p>Upload an image or copy an existing image path. Images added while writing are committed together with the article.</p><label className="studio-library-upload">Upload image<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadLibraryImage(file); event.target.value = ""; }} /></label><div className="studio-media">{listing?.media.map((src) => <figure key={src}><img src={src} alt="Uploaded Insights media" /><figcaption><button type="button" onClick={() => { void navigator.clipboard.writeText(src); setMessage("Image path copied."); }}>Copy path</button><small>{src}</small></figcaption></figure>)}</div>{listing?.media.length === 0 && <p>No uploaded images yet.</p>}</>}
      {view === "publishing" && <DeploymentDashboard />}
    </div></div>
    {preview && <div className="studio-preview-backdrop" role="dialog" aria-modal="true" aria-label="Article preview"><div className="studio-preview"><div className="studio-preview-bar"><strong>Unsaved article preview</strong><button onClick={() => setPreview(false)}>Close preview</button></div><div className="insights-page"><div className="insights-shell"><article className="insight-article"><header className="insight-article__header"><span className="insight-eyebrow">{categoryName}</span><h1>{article.title || "Untitled article"}</h1><p>{article.excerpt}</p><div className="insight-meta"><span>By {article.author}</span><span>{article.publishedDate || "Draft"}</span></div></header>{article.coverImage && <figure className="insight-article__cover"><img src={article.coverImage} alt={article.imageAlt || ""} /></figure>}<div className="insight-article__layout"><div className="insight-prose"><ReactMarkdown skipHtml urlTransform={(url) => url.startsWith("blob:") || url.startsWith("/uploads/insights/") || url.startsWith("https://") ? url : ""} components={{ img: ({ src, alt }) => <img src={src} alt={alt || ""} /> }}>{markdown()}</ReactMarkdown></div></div></article></div></div></div></div>}
  </div>;
}
