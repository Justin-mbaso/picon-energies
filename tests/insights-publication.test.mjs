import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { serializeArticle, validateArticle } from "../src/lib/studio/article.ts";

test("public Insights applies Studio minimum content rules to direct Git articles and nested files", async () => {
  const previous = process.cwd();
  const root = mkdtempSync(path.join(tmpdir(), "picon-insights-"));
  const articlesRoot = path.join(root, "content", "insights");
  const writeArticle = (file, { slug = path.basename(file).replace(/\.mdx?$/, ""), title = slug, excerpt = "Useful summary", body = "Useful Markdown body.", status = "Published", date = "2025-01-01", category = "solar" } = {}) => {
    const destination = path.join(articlesRoot, file);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, `---\ntitle: ${JSON.stringify(title)}\nslug: ${JSON.stringify(slug)}\n${excerpt === null ? "" : `excerpt: ${JSON.stringify(excerpt)}\n`}status: ${status}\npublishedDate: ${date}\ncategory: content/insight-categories/${category}.json\n---\n${body}`);
  };
  try {
    mkdirSync(path.join(root, "content", "insight-categories"), { recursive: true });
    writeFileSync(path.join(root, "content", "insight-categories", "solar.json"), JSON.stringify({ name: "Solar", slug: "solar", description: "Solar articles" }));
    writeArticle("direct.md");
    writeArticle("draft.md", { status: "Draft" });
    writeArticle("future.md", { date: "2099-01-01" });
    writeArticle("undated.md", { date: "" });
    writeArticle("bad-category.md", { category: "missing" });
    writeArticle("missing-excerpt.md", { excerpt: null });
    writeArticle("missing-body.md", { body: "" });
    writeArticle("blank-excerpt.md", { excerpt: "   " });
    writeArticle("blank-body.md", { body: " \n \t" });
    writeArticle("blank-title.md", { title: "   " });
    writeArticle("bad-slug.md", { slug: "../bad" });
    writeArticle("nested/solar-guide.md");
    writeArticle("nested/deeper/storage-guide.mdx");
    writeArticle("nested/draft.md", { status: "Draft" });
    writeArticle("duplicate.md", { slug: "shared" });
    writeArticle("nested/duplicate.mdx", { slug: "shared" });

    const studioArticle = { slug: "studio-published", title: "Studio article", excerpt: "Studio summary", body: "Studio Markdown body.", category: "solar", author: "Picon Editorial Team", status: "Published", publishedDate: "2025-01-01", featured: false, tags: [] };
    validateArticle(studioArticle, ["solar"]);
    writeFileSync(path.join(articlesRoot, "studio-published.md"), serializeArticle(studioArticle));

    process.chdir(root);
    const { publishedArticles, publicArticle } = await import("../src/lib/insights.ts");
    assert.deepEqual(publishedArticles(new Date("2026-12-01")).map((article) => article.slug).sort(), ["direct", "solar-guide", "storage-guide", "studio-published"]);
    assert.equal(publicArticle("direct")?.body.trim(), "Useful Markdown body.");
    assert.equal(publicArticle("studio-published")?.excerpt, "Studio summary");
    for (const slug of ["draft", "future", "undated", "bad-category", "missing-excerpt", "missing-body", "blank-excerpt", "blank-body", "blank-title", "bad-slug", "shared"]) {
      assert.equal(publicArticle(slug), undefined, `${slug} must not be publicly accessible`);
    }
    assert.equal(publicArticle("solar-guide")?.slug, "solar-guide");
    assert.equal(publicArticle("storage-guide")?.slug, "storage-guide");
  } finally { process.chdir(previous); rmSync(root, { recursive: true, force: true }); }
});
