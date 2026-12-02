import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

test("public content excludes drafts, future dates, invalid dates and missing categories", async () => {
  const previous = process.cwd();
  const root = mkdtempSync(path.join(tmpdir(), "picon-insights-"));
  try {
    mkdirSync(path.join(root, "content", "insights"), { recursive: true });
    mkdirSync(path.join(root, "content", "insight-categories"), { recursive: true });
    writeFileSync(path.join(root, "content", "insight-categories", "solar.json"), JSON.stringify({ name: "Solar", slug: "solar", description: "Solar articles" }));
    for (const [slug, status, date, category] of [
      ["published", "Published", "2025-01-01", "content/insight-categories/solar.json"],
      ["draft", "Draft", "2025-01-01", "content/insight-categories/solar.json"],
      ["future", "Published", "2099-01-01", "content/insight-categories/solar.json"],
      ["undated", "Published", "", "content/insight-categories/solar.json"],
      ["bad-category", "Published", "2025-01-01", "content/insight-categories/missing.json"],
    ]) writeFileSync(path.join(root, "content", "insights", `${slug}.md`), `---\ntitle: ${slug}\nslug: ${slug}\nstatus: ${status}\npublishedDate: ${date}\ncategory: ${category}\n---\n\nExample article.`);
    process.chdir(root);
    const { publishedArticles, publicArticle } = await import("../src/lib/insights.ts");
    assert.deepEqual(publishedArticles(new Date("2026-12-01")).map((article) => article.slug), ["published"]);
    assert.equal(publicArticle("draft"), undefined);
    assert.equal(publicArticle("future"), undefined);
    assert.equal(publicArticle("bad-category"), undefined);
  } finally { process.chdir(previous); rmSync(root, { recursive: true, force: true }); }
});
