import assert from "node:assert/strict";
import test from "node:test";
import { articleEditUrl, loadConnectionPages, openEditorialHome } from "../tina/studio-helpers.ts";

test("admin entry and Tina auth return open Editorial Overview without dropping query parameters", () => {
  const routes = [];
  openEditorialHome({ pathname: "/admin/index.html", search: "?code=abc&state=xyz", hash: "", replace: (url) => routes.push(url) });
  openEditorialHome({ pathname: "/admin/index.html", search: "", hash: "#/collections/article/~", replace: (url) => routes.push(url) });
  assert.deepEqual(routes, ["/admin/index.html?code=abc&state=xyz#/screens/editorial_overview"]);
});

test("native Tina article editor uses the complete breadcrumb path", () => {
  assert.equal(articleEditUrl({ _sys: { breadcrumbs: ["2026", "Solar & Storage"] } }), "/admin/index.html#/collections/edit/article/~/2026/Solar%20%26%20Storage");
  assert.throws(() => articleEditUrl({}), /Tina document path unavailable/);
});

test("editorial lists include every page of Tina records", async () => {
  const cursors = [];
  const result = await loadConnectionPages(async (after) => {
    cursors.push(after);
    return after
      ? { totalCount: 2, edges: [{ node: { title: "Second" } }], pageInfo: { hasNextPage: false } }
      : { totalCount: 2, edges: [{ node: { title: "First" } }], pageInfo: { hasNextPage: true, endCursor: "cursor-1" } };
  });
  assert.deepEqual(cursors, [undefined, "cursor-1"]);
  assert.deepEqual(result.edges.map(({ node }) => node.title), ["First", "Second"]);
  assert.equal(result.totalCount, 2);
});

test("editorial list refuses a repeated Tina pagination cursor", async () => {
  await assert.rejects(() => loadConnectionPages(async () => ({ pageInfo: { hasNextPage: true, endCursor: "same" } })), /Invalid Tina pagination cursor/);
});
