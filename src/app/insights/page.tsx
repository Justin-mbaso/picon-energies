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
    <header className="insights-hero"><div><p className="insight-eyebrow">PICON ENERGIES / PERSPECTIVES</p><h1>Picon <em>Insights.</em></h1><p>Insights on solar energy, EV charging and the evolving clean-energy landscape.</p></div><span aria-hidden="true" className="insights-hero__motif">P.</span></header>
    {featured && <section className="insights-featured" aria-labelledby="featured-title"><div className="insight-section-heading"><p className="insight-eyebrow">EDITOR’S PICK</p><h2 id="featured-title">Featured perspective</h2></div><ArticleCard article={featured} categories={categories} featured /></section>}
    <ArticleList articles={articles} categories={categories} />
    <aside className="insights-cta"><p className="insight-eyebrow">YOUR NEXT STEP</p><h2>Plan your energy future with Picon.</h2><p>Explore practical solutions for your home, business or mobility needs.</p><div><Link href="/#solar">Explore solar solutions</Link><Link href="/solar-calculator">Use the Solar Calculator</Link><Link href="/#capability-ev-infrastructure">EV infrastructure</Link><Link href="/contact?intent=enquiry">Contact Picon</Link></div></aside>
  </div></main>;
}
