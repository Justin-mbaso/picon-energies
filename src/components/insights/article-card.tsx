import Link from "next/link";
import Image from "next/image";
import type { InsightArticle, InsightCategory } from "@/lib/insights";

export function ArticleCard({ article, categories, featured = false }: { article: InsightArticle; categories: InsightCategory[]; featured?: boolean }) {
  const category = categories.find((item) => item.slug === article.category);
  return <article className={`insight-card${featured ? " insight-card--featured" : ""}`}>
    <Link href={`/insights/${article.slug}`} className="insight-card__image" aria-label={`Read ${article.title}`}>
      {article.coverImage ? <Image src={article.coverImage} alt={article.imageAlt || ""} fill sizes={featured ? "(max-width: 800px) 100vw, 50vw" : "(max-width: 700px) 100vw, 33vw"} /> : <span aria-hidden="true">PICON / INSIGHTS</span>}
    </Link>
    <div className="insight-card__body"><div className="insight-meta"><Link href={`/insights/category/${article.category}`}>{category?.name || "Insights"}</Link><span>{new Date(article.publishedDate!).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</span><span>{article.readingMinutes} min read</span></div>
      <h3><Link href={`/insights/${article.slug}`}>{article.title}</Link></h3><p>{article.excerpt}</p><Link className="insight-read" href={`/insights/${article.slug}`}>Read article <span aria-hidden="true">↗</span></Link>
    </div>
  </article>;
}
