# Picon Insights setup

The public Insights pages read Markdown articles from `content/insights` and categories from `content/insight-categories`. Only articles marked `Published` with a valid category and a publication date at or before the current time appear on the public site, sitemap, and RSS feed. Drafts are never available at public article URLs.

Editors manage this content through the native Picon Content Studio at `/admin`. For GitHub App authentication, branch-scoped content publishing, media uploads, and Netlify deployment verification, see [Content Studio](content-studio.md).

Run `npm run dev` for local review. The development script uses Webpack for compatibility with the current Windows setup. Check `/admin`, `/insights`, a draft article URL (404), `/sitemap.xml`, and `/insights/rss.xml`. Credentials are required to verify authenticated editing and a real deployment; no automated test writes to GitHub or Netlify.
