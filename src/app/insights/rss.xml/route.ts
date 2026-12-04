import { publishedArticles, siteUrl } from "@/lib/insights";

function escapeXml(value: string) { return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]!); }
export function GET() { const articles = publishedArticles(); const origin = siteUrl(); const items = articles.map((article) => `<item><title>${escapeXml(article.title)}</title><link>${origin}/insights/${article.slug}</link><guid>${origin}/insights/${article.slug}</guid><description>${escapeXml(article.excerpt)}</description><pubDate>${new Date(article.publishedDate!).toUTCString()}</pubDate></item>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Picon Insights</title><link>${origin}/insights</link><description>Energy and mobility insights from Picon Energies.</description>${items}</channel></rss>`, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
