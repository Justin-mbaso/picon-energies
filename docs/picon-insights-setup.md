# Picon Insights setup

The public Insights pages read articles from `content/insights` and categories from `content/insight-categories`. TinaCMS edits these repository files. The public reader includes only articles with `status: Published`, a valid publication date at or before the current time, and a valid category reference. A draft can be saved without being exposed at its URL.

## Netlify and TinaCloud

1. Create a TinaCloud project connected to `Justin-mbaso/picon-energies`. The Tina project must index the branch that Netlify builds. Confirm the production branch in the Netlify dashboard before deployment; do not infer it from GitHub's default branch.
2. Add the site's production URL and intended preview URLs to the TinaCloud project. Configure the repository media provider and sync media.
3. Set `NEXT_PUBLIC_TINA_CLIENT_ID` and `TINA_TOKEN` in the Netlify build environment. The former is a public client identifier; the latter is a private read-only build token. Set `NEXT_PUBLIC_SITE_URL=https://piconenergies.com.ng`. `NEXT_PUBLIC_TINA_BRANCH` is optional and should be set to the branch being tested in a preview context; otherwise Tina uses Netlify's `HEAD` branch name. Do not place a token in any `NEXT_PUBLIC_` variable.
4. Use the repository `npm run build` script so Tina builds `/public/admin` before Next.js. A full local Tina build requires real TinaCloud credentials. In production, `/admin` redirects to `/admin/index.html`.
5. Add each editor to the TinaCloud organisation as needed, then add them as a collaborator on this project. Project Admins can manage collaborators and configuration; Project Editors can edit and publish content. Organisation membership alone does not grant editing access.

## Publishing

Editors open `/admin` and select **Editorial Overview** for the Picon Insights Studio. Create an article as Draft, add a category, excerpt, cover alt text, body and SEO information, then set a valid publication date and change status to Published. TinaCloud writes the change to the selected GitHub branch. The corresponding Netlify build must complete before the new article is visible in the deployed site's static output. For a future publication date, trigger a new deployment once the date is reached.

The Studio now has All Articles, Drafts and Published views with title search, category filtering and date sorting. **Write New Article** opens Tina's native document form; **Media Library** opens Tina's native media manager. After saving an article, return to the Studio and refresh to use **Preview saved**. This preview stays inside the authenticated Tina screen and uses the public article styles. It shows the last saved record, not unsaved form edits. **View live** is offered only for published articles; a public draft URL remains unavailable.

The Studio uses TinaCMS's screen extension. It has no separate login and no public dashboard route. The draft record in this branch is only for testing and should remain a draft.

## Local checks

Run `npm run dev` to use Tina's local editing mode. On Windows, where Next's native Turbopack binding is unavailable, run `npx tinacms dev -c "next dev --webpack"` for development. Check `/admin/index.html`, `/insights`, a draft article URL (404), `/sitemap.xml`, and `/insights/rss.xml`.

The TinaCloud login, multi-user permissions, GitHub saves, media uploads and Netlify preview require the owner's TinaCloud project and deployment configuration. They cannot be verified by local build or unit tests alone.
