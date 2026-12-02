import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type InsightCategory = { name: string; slug: string; description: string; image?: string };
export type InsightArticle = {
  slug: string; title: string; excerpt: string; coverImage?: string; imageAlt?: string;
  category: string; author: string; status: "Draft" | "Published";
  publishedDate?: string; updatedDate?: string; featured: boolean;
  tags: string[]; seoTitle?: string; seoDescription?: string; body: string;
  readingMinutes: number;
};

const contentRoot = path.join(process.cwd(), "content");
const articlesRoot = path.join(contentRoot, "insights");
const categoriesRoot = path.join(contentRoot, "insight-categories");

export function siteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  return (configured || "https://piconenergies.com.ng").replace(/\/$/, "");
}

export function allCategories(): InsightCategory[] {
  if (!fs.existsSync(categoriesRoot)) return [];
  return fs.readdirSync(categoriesRoot).filter((file) => file.endsWith(".json")).flatMap((file) => {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(categoriesRoot, file), "utf8"));
      if (typeof data.name !== "string" || typeof data.slug !== "string") return [];
      return [{ name: data.name, slug: data.slug, description: String(data.description || ""), image: data.image }];
    } catch { return []; }
  }).sort((a, b) => a.name.localeCompare(b.name));
}

export function allArticles(): InsightArticle[] {
  if (!fs.existsSync(articlesRoot)) return [];
  return fs.readdirSync(articlesRoot).filter((file) => /\.mdx?$/.test(file)).flatMap((file) => {
    try {
      const parsed = matter(fs.readFileSync(path.join(articlesRoot, file), "utf8"));
      const data = parsed.data;
      const slug = String(data.slug || file.replace(/\.mdx?$/, ""));
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || typeof data.title !== "string") return [];
      return [{
        slug, title: data.title, excerpt: String(data.excerpt || ""),
        coverImage: data.coverImage || undefined, imageAlt: data.imageAlt || undefined,
        category: String(data.category || "").split("/").pop()?.replace(/\.json$/, "") || "", author: String(data.author || "Picon Editorial Team"),
        status: data.status === "Published" ? "Published" as const : "Draft" as const,
        publishedDate: data.publishedDate ? String(data.publishedDate) : undefined,
        updatedDate: data.updatedDate ? String(data.updatedDate) : undefined,
        featured: data.featured === true, tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        seoTitle: data.seoTitle || undefined, seoDescription: data.seoDescription || undefined,
        body: parsed.content, readingMinutes: Math.max(1, Math.ceil(parsed.content.trim().split(/\s+/).length / 220)),
      }];
    } catch { return []; }
  });
}

export function publishedArticles(now = new Date()): InsightArticle[] {
  return allArticles().filter((article) => article.status === "Published" &&
    article.publishedDate && !Number.isNaN(Date.parse(article.publishedDate)) &&
    new Date(article.publishedDate) <= now &&
    allCategories().some((category) => category.slug === article.category)
  ).sort((a, b) => Date.parse(b.publishedDate!) - Date.parse(a.publishedDate!));
}

export function publicArticle(slug: string) {
  return publishedArticles().find((article) => article.slug === slug);
}
