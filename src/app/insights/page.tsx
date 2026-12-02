import type { Metadata } from "next";
import Link from "next/link";
import { allCategories, publishedArticles, siteUrl } from "@/lib/insights";
import { ArticleCard } from "@/components/insights/article-card";
import { ArticleList } from "@/components/insights/article-list";
import "./insights.css";

export const metadata: Metadata = { title: "Picon Insights", description: "Insights on solar energy, EV charging and the evolving clean-energy landscape.", alternates: { canonical: `${siteUrl()}/insights` } };

export default function InsightsPage() {
  const articles = publishedArticles();
  const categories = allCategories();
  const featured = articles.find((article) => article.featured);
  return <main id="main-content" className="insights-page"><div className="insights-shell"><nav className="insight-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>Insights</span></nav>
    <ArticleList articles={articles} categories={categories} featured={featured && <section className="insights-featured" aria-labelledby="featured-title"><div className="insight-section-heading"><p className="insight-eyebrow">EDITOR’S PICK</p><h2 id="featured-title">Featured perspective</h2></div><ArticleCard article={featured} categories={categories} featured /></section>} />
    <aside className="insights-closing"><span aria-hidden="true" className="insights-closing__motif">P.</span><div className="insights-closing__content"><p className="insight-eyebrow">PICON ENERGIES / PERSPECTIVES</p><h2>Picon Insights.</h2><p>Explore practical solutions for your home, business or mobility needs.</p><nav aria-label="Explore Picon services"><Link href="/#solar">Explore Solar Solutions</Link><Link href="/#capability-ev-infrastructure">EV Infrastructure</Link><Link href="/contact?intent=enquiry">Contact Picon</Link></nav></div></aside>
  </div></main>;
}
