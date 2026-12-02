export type StudioConnection<T> = {
  totalCount?: number;
  pageInfo?: { hasNextPage?: boolean; endCursor?: string };
  edges?: { node?: T }[];
};

export function openEditorialHome(location: Pick<Location, "pathname" | "search" | "hash" | "replace">) {
  if (/\/admin\/index\.html$/.test(location.pathname) && (!location.hash || location.hash === "#/")) {
    location.replace(`${location.pathname}${location.search}#/screens/editorial_overview`);
  }
}

export function articleEditUrl(article: { _sys?: { breadcrumbs?: string[] } }) {
  const breadcrumbs = article._sys?.breadcrumbs;
  if (!breadcrumbs?.length) throw new Error("Tina document path unavailable");
  return `/admin/index.html#/collections/edit/article/~/${breadcrumbs.map(encodeURIComponent).join("/")}`;
}

export async function loadConnectionPages<T>(fetchPage: (after?: string) => Promise<StudioConnection<T>>) {
  const edges: NonNullable<StudioConnection<T>["edges"]> = [];
  const seen = new Set<string>();
  let after: string | undefined;
  let totalCount = 0;
  do {
    const page = await fetchPage(after);
    edges.push(...page.edges || []);
    totalCount = page.totalCount || 0;
    if (!page.pageInfo?.hasNextPage) break;
    const next = page.pageInfo.endCursor;
    if (!next || seen.has(next)) throw new Error("Invalid Tina pagination cursor");
    seen.add(next);
    after = next;
  } while (after);
  return { edges, totalCount };
}
