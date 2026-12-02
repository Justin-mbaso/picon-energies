import type { MetadataRoute } from "next";
import { allCategories, publishedArticles, siteUrl } from "@/lib/insights";

export default function sitemap(): MetadataRoute.Sitemap { const origin = siteUrl(); const articles = publishedArticles(); return ["", "/about", "/contact", "/solar-calculator", "/insights"].map((route) => ({ url: `${origin}${route}` })).concat(allCategories().map((category) => ({ url: `${origin}/insights/category/${category.slug}` })), articles.map((article) => ({ url: `${origin}/insights/${article.slug}`, lastModified: article.updatedDate || article.publishedDate }))); }
