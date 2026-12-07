import assert from "node:assert/strict";
import { test } from "node:test";
import { siteUrl } from "../src/lib/insights.ts";

const fallback = "https://piconenergies.com.ng";

test("Insights site URL accepts an HTTPS origin and removes paths and queries", () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com/insights?preview=1#article";
    assert.equal(siteUrl(), "https://example.com");
    assert.equal(new URL("/uploads/insights/cover.png", siteUrl()).toString(), "https://example.com/uploads/insights/cover.png");
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test("Insights site URL falls back when missing or invalid", () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  const previousWarn = console.warn;
  const warnings = [];
  try {
    console.warn = (message) => warnings.push(message);
    delete process.env.NEXT_PUBLIC_SITE_URL;
    assert.equal(siteUrl(), fallback);
    for (const value of ["not a URL", "piconenergies.com.ng", "ftp://example.com"]) {
      process.env.NEXT_PUBLIC_SITE_URL = value;
      assert.equal(siteUrl(), fallback);
    }
    assert.equal(warnings.length, 3);
    assert.ok(warnings.every((message) => message.includes("NEXT_PUBLIC_SITE_URL") && !message.includes("not a URL") && !message.includes("ftp://")));
  } finally {
    console.warn = previousWarn;
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});
