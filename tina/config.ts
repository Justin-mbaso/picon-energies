import { defineConfig } from "tinacms";
import { Studio } from "./studio";
import { openEditorialHome } from "./studio-helpers";

export default defineConfig({
  branch: process.env.NEXT_PUBLIC_TINA_BRANCH || process.env.HEAD || "feature/picon-insights-cms",
  clientId: process.env.NEXT_PUBLIC_TINA_CLIENT_ID || null,
  token: process.env.TINA_TOKEN || null,
  build: { outputFolder: "admin", publicFolder: "public" },
  media: { tina: { publicFolder: "public", mediaRoot: "uploads/insights" } },
  cmsCallback: (cms) => {
    cms.screens.add({ __type: "screen", name: "Editorial Overview", layout: "fullscreen", navCategory: "Dashboard", Icon: () => "✦", Component: Studio });
    if (typeof window !== "undefined") openEditorialHome(window.location);
    return cms;
  },
  schema: { collections: [
    {
      name: "article", label: "Articles", path: "content/insights", format: "md",
      ui: { beforeSubmit: async ({ values }) => {
        if (values.status === "Published" && (!values.publishedDate || Number.isNaN(Date.parse(String(values.publishedDate))))) throw new Error("Set a valid publication date before publishing.");
        if (values.status === "Published" && values.coverImage && !String(values.imageAlt || "").trim()) throw new Error("Add alternative text for the cover image before publishing.");
        return values;
      } },
      fields: [
        { type: "string", name: "title", label: "Title", isTitle: true, required: true },
        { type: "string", name: "slug", label: "Slug", required: true },
        { type: "string", name: "excerpt", label: "Excerpt", required: true, ui: { component: "textarea" } },
        { type: "image", name: "coverImage", label: "Cover image" },
        { type: "string", name: "imageAlt", label: "Image alternative text" },
        { type: "reference", name: "category", label: "Category", collections: ["category"], required: true },
        { type: "string", name: "author", label: "Byline" },
        { type: "string", name: "status", label: "Status", required: true, options: ["Draft", "Published"] },
        { type: "datetime", name: "publishedDate", label: "Published date" },
        { type: "datetime", name: "updatedDate", label: "Updated date" },
        { type: "boolean", name: "featured", label: "Featured" },
        { type: "string", name: "tags", label: "Tags", list: true },
        { type: "string", name: "seoTitle", label: "SEO title" },
        { type: "string", name: "seoDescription", label: "SEO description", ui: { component: "textarea" } },
        { type: "rich-text", name: "body", label: "Article body", isBody: true },
      ],
    },
    { name: "category", label: "Categories", path: "content/insight-categories", format: "json", fields: [
      { type: "string", name: "name", label: "Name", isTitle: true, required: true },
      { type: "string", name: "slug", label: "Slug", required: true },
      { type: "string", name: "description", label: "Description", ui: { component: "textarea" } },
      { type: "image", name: "image", label: "Image" },
    ] },
  ] },
});
