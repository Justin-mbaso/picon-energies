import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import { test } from "node:test";
import { articleOutline } from "../src/lib/insights.ts";

test("article layout enables the table of contents only for multiple H2 headings", () => {
  const none = articleOutline("A paragraph without headings.");
  const one = articleOutline("## First\n\nA paragraph.");
  const multiple = articleOutline("## First\n\nA paragraph.\n\n## Second\n\nMore text.");
  assert.deepEqual(none, { headings: [], showToc: false });
  assert.equal(one.headings.length, 1);
  assert.equal(one.showToc, false);
  assert.deepEqual(multiple, {
    headings: [{ title: "First", id: "first" }, { title: "Second", id: "second" }],
    showToc: true,
  });
});

test("native Markdown links and formatting render without raw HTML", () => {
  const body = "## Details\n\nRead [Picon's guide](https://example.com/guide) with **bold** and *italic* text.\n\n- First item\n\n> A quotation.";
  assert.doesNotMatch(body, /<\/?[a-z][^>]*>/i);
  const html = renderToStaticMarkup(createElement(ReactMarkdown, { skipHtml: true }, body));
  assert.match(html, /<a href="https:\/\/example.com\/guide">Picon&#x27;s guide<\/a>/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<em>italic<\/em>/);
  assert.match(html, /<h2>Details<\/h2>/);
  assert.match(html, /<li>First item<\/li>/);
  assert.match(html, /<blockquote>/);
  assert.doesNotMatch(html, /&lt;[a-z]/i);
});

test("embedded HTML tags are ignored while Markdown link text remains readable", () => {
  const html = renderToStaticMarkup(createElement(ReactMarkdown, { skipHtml: true }, "[<u>Picon</u>](https://example.com)"));
  assert.match(html, /<a href="https:\/\/example.com">Picon<\/a>/);
  assert.doesNotMatch(html, /&lt;u&gt;|<u>/);
});
