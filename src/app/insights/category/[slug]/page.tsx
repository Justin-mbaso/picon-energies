import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/insights/article-card";
import { allCategories, publishedArticles, siteUrl } from "@/lib/insights";
import "../../insights.css";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return allCategories().map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; const category = allCategories().find((item) => item.slug === slug); return category ? { title: `${category.name} | Picon Insights`, description: category.description, alternates: { canonical: `${siteUrl()}/insights/category/${slug}` } } : {}; }
export default async function CategoryPage({ params }: Props) { const { slug } = await params; const categories = allCategories(); const category = categories.find((item) => item.slug === slug); if (!category) notFound(); const articles = publishedArticles().filter((article) => article.category === slug);
  return <main id="main-content" className="insights-page"><div className="insights-shell"><nav className="insight-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/insights">Insights</Link><span>/</span><span>{category.name}</span></nav><header className="insights-hero insights-hero--compact"><p className="insight-eyebrow">PICON INSIGHTS / TOPICS</p><h1>{category.name}</h1><p>{category.description}</p></header>{articles.length ? <div className="insight-cards">{articles.map((article) => <ArticleCard key={article.slug} article={article} categories={categories} />)}</div> : <div className="insight-empty"><h2>No published articles in this topic yet.</h2><Link href="/insights">Browse all Insights</Link></div>}</div></main>;
}
