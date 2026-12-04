import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { ArticleCard } from "@/components/insights/article-card";
import { allCategories, publicArticle, publishedArticles, siteUrl } from "@/lib/insights";
import "../insights.css";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return publishedArticles().map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const article = publicArticle(slug); if (!article) return {};
  const url = `${siteUrl()}/insights/${slug}`;
  return { title: article.seoTitle || article.title, description: article.seoDescription || article.excerpt, alternates: { canonical: url }, openGraph: { type: "article", url, title: article.title, description: article.excerpt, publishedTime: article.publishedDate, modifiedTime: article.updatedDate, images: article.coverImage ? [{ url: new URL(article.coverImage, siteUrl()).toString(), alt: article.imageAlt || article.title }] : undefined }, twitter: { card: article.coverImage ? "summary_large_image" : "summary", title: article.title, description: article.excerpt, images: article.coverImage ? [new URL(article.coverImage, siteUrl()).toString()] : undefined } };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params; const article = publicArticle(slug); if (!article) notFound();
  const categories = allCategories(); const category = categories.find((item) => item.slug === article.category);
  const related = publishedArticles().filter((item) => item.slug !== slug && item.category === article.category).slice(0, 3);
  const headings = [...article.body.matchAll(/^##\s+(.+)$/gm)].map((match) => ({ title: match[1], id: match[1].toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-") }));
  const url = `${siteUrl()}/insights/${slug}`;
  const schema = { "@context": "https://schema.org", "@type": "BlogPosting", headline: article.title, description: article.excerpt, datePublished: article.publishedDate, dateModified: article.updatedDate || article.publishedDate, author: { "@type": "Organization", name: article.author }, publisher: { "@type": "Organization", name: "Picon Energies" }, mainEntityOfPage: url, ...(article.coverImage ? { image: new URL(article.coverImage, siteUrl()).toString() } : {}) };
  return <main id="main-content" className="insights-page"><div className="insights-shell"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <nav className="insight-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/insights">Insights</Link><span>/</span><span>{article.title}</span></nav>
    <article className="insight-article"><header className="insight-article__header"><Link className="insight-eyebrow" href={`/insights/category/${article.category}`}>{category?.name || "Insights"}</Link><h1>{article.title}</h1><p>{article.excerpt}</p><div className="insight-meta"><span>By {article.author}</span><time dateTime={article.publishedDate}>{new Date(article.publishedDate!).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}</time><span>{article.readingMinutes} min read</span>{article.updatedDate && <span>Updated {new Date(article.updatedDate).toLocaleDateString("en-NG")}</span>}</div></header>
      {article.coverImage && <figure className="insight-article__cover"><Image src={article.coverImage} alt={article.imageAlt || ""} fill sizes="(max-width: 900px) 100vw, 1100px" /></figure>}
      <div className="insight-article__layout">{headings.length > 1 && <aside className="insight-toc"><h2>In this article</h2><ol>{headings.map((heading) => <li key={heading.id}><a href={`#${heading.id}`}>{heading.title}</a></li>)}</ol></aside>}
        <div className="insight-prose"><ReactMarkdown components={{ h2: ({ children }) => { const text = String(children); const id = text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-"); return <h2 id={id}>{children}</h2>; }, img: ({ src, alt }) => typeof src === "string" && src.startsWith("/uploads/insights/") ? <Image src={src} alt={alt || ""} width={1000} height={600} style={{ width: "100%", height: "auto" }} /> : null, a: ({ href, children }) => href?.startsWith("https://") ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <a href={href}>{children}</a> }}>{article.body}</ReactMarkdown></div></div></article>
    {related.length > 0 && <section className="insight-related"><p className="insight-eyebrow">KEEP READING</p><h2>Related insights</h2><div className="insight-cards">{related.map((item) => <ArticleCard key={item.slug} article={item} categories={categories} />)}</div></section>}
    <aside className="insights-cta"><p className="insight-eyebrow">PICON ENERGIES</p><h2>Explore what comes next.</h2><div><Link href="/#solar">Solar solutions</Link><Link href="/solar-calculator">Solar Calculator</Link><Link href="/contact?intent=enquiry">Talk to Picon</Link></div></aside>
  </div></main>;
}
