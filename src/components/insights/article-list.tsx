"use client";

import { useMemo, useState } from "react";
import type { InsightArticle, InsightCategory } from "@/lib/insights";
import { ArticleCard } from "./article-card";

export function ArticleList({ articles, categories, featured }: { articles: InsightArticle[]; categories: InsightCategory[]; featured?: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const filtered = useMemo(() => articles.filter((article) => (!category || article.category === category) && (!query.trim() || `${article.title} ${article.excerpt} ${article.tags.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()))), [articles, category, query]);
  return <section className="insight-list" aria-labelledby="all-insights"><div className="insight-list__heading"><div><p className="insight-eyebrow">PICON ENERGIES / PERSPECTIVES</p><h1 id="all-insights">Explore the Journal</h1><p>Ideas and guidance for a more reliable energy future.</p></div><label className="insight-search">Search articles<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search topics or titles" /></label></div>
    <div className="insight-filters" role="group" aria-label="Filter by category"><button type="button" aria-pressed={!category} onClick={() => setCategory("")}>All topics</button>{categories.map((item) => <button type="button" key={item.slug} aria-pressed={category === item.slug} onClick={() => setCategory(item.slug)}>{item.name}</button>)}</div>
    {!category && !query.trim() && featured}
    {filtered.length ? <div className="insight-cards">{filtered.map((article) => <ArticleCard key={article.slug} article={article} categories={categories} />)}</div> : <div className="insight-empty"><h3>More perspectives are on the way.</h3><p>{articles.length ? "Try a different search or topic." : "Our editorial team is preparing the first Picon Insights articles."}</p></div>}
  </section>;
}
