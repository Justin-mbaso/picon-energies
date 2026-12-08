import matter from "gray-matter";

export type StudioArticle = {
  slug: string; title: string; excerpt: string; body: string;
  category: string; author: string; status: "Draft" | "Published";
  coverImage?: string; imageAlt?: string; tags: string[]; featured: boolean;
  publishedDate?: string; updatedDate?: string; seoTitle?: string; seoDescription?: string;
};

export const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const validSlug = (value: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
export const validArticlePath = (path: string) => path.startsWith("content/insights/") && /\.mdx?$/.test(path) && path.split("/").every((segment) => segment !== "" && segment !== "." && segment !== ".." && !/[\\\u0000-\u001f]/.test(segment));
export const categoryReference = (slug: string) => `content/insight-categories/${slug}.json`;

export function validateArticle(value: StudioArticle, categories: string[]) {
  if (typeof value.slug !== "string" || typeof value.title !== "string" || typeof value.excerpt !== "string" || typeof value.body !== "string" || typeof value.category !== "string" || typeof value.author !== "string" || !Array.isArray(value.tags) || value.tags.some((tag) => typeof tag !== "string" || tag.length > 80) || typeof value.featured !== "boolean") throw new Error("article_invalid");
  for (const optional of [value.coverImage, value.imageAlt, value.publishedDate, value.updatedDate, value.seoTitle, value.seoDescription]) if (optional !== undefined && typeof optional !== "string") throw new Error("article_invalid");
  if (!validSlug(value.slug) || !value.title.trim() || !value.excerpt.trim() || !value.body.trim()) throw new Error("article_invalid");
  if (!categories.includes(value.category)) throw new Error("category_invalid");
  if (value.status !== "Draft" && value.status !== "Published") throw new Error("article_invalid");
  if (value.status === "Published" && (!value.publishedDate || Number.isNaN(Date.parse(value.publishedDate)))) throw new Error("publication_date_invalid");
  if (value.coverImage && !/^\/uploads\/insights\/[a-zA-Z0-9._/-]+$/.test(value.coverImage)) throw new Error("image_invalid");
  if (value.coverImage && !value.imageAlt?.trim()) throw new Error("image_alt_required");
  if (value.body.length > 150_000 || value.title.length > 200 || value.excerpt.length > 1000 || value.tags.length > 30) throw new Error("article_too_large");
}

export function serializeArticle(value: StudioArticle) {
  const data = {
    title: value.title.trim(), slug: value.slug, excerpt: value.excerpt.trim(),
    category: categoryReference(value.category), author: value.author.trim() || "Picon Editorial Team",
    status: value.status, featured: value.featured, tags: value.tags,
    ...(value.coverImage ? { coverImage: value.coverImage, imageAlt: value.imageAlt } : {}),
    ...(value.publishedDate ? { publishedDate: value.publishedDate } : {}),
    updatedDate: value.updatedDate || new Date().toISOString(),
    ...(value.seoTitle ? { seoTitle: value.seoTitle } : {}),
    ...(value.seoDescription ? { seoDescription: value.seoDescription } : {}),
  };
  return matter.stringify(`\n${value.body.trim()}\n`, data);
}

export function parseArticle(source: string, fallbackSlug = ""): StudioArticle {
  const parsed = matter(source); const data = parsed.data;
  return {
    slug: String(data.slug || fallbackSlug), title: String(data.title || ""), excerpt: String(data.excerpt || ""), body: parsed.content.trim(),
    category: String(data.category || "").split("/").pop()?.replace(/\.json$/, "") || "",
    author: String(data.author || "Picon Editorial Team"), status: data.status === "Published" ? "Published" : "Draft",
    coverImage: data.coverImage ? String(data.coverImage) : undefined, imageAlt: data.imageAlt ? String(data.imageAlt) : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [], featured: data.featured === true,
    publishedDate: data.publishedDate ? String(data.publishedDate) : undefined,
    updatedDate: data.updatedDate ? String(data.updatedDate) : undefined,
    seoTitle: data.seoTitle ? String(data.seoTitle) : undefined, seoDescription: data.seoDescription ? String(data.seoDescription) : undefined,
  };
}

export function articleFromBlob(path: string, source: string, sha: string) {
  try {
    const fallbackSlug = path.split("/").pop()!.replace(/\.mdx?$/, "");
    const article = parseArticle(source, fallbackSlug);
    return validSlug(article.slug) && article.title.trim() ? { ...article, body: "", sha, path } : null;
  } catch { return null; }
}
