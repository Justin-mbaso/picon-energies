# Picon Content Studio

The custom Studio is at `/admin`. It reads and writes the existing `content/insights/*.md` and `content/insight-categories/*.json` format. The public Insights pages continue to use the same Markdown and frontmatter parser. Drafts do not appear on public pages, sitemap, or RSS.

## Configuration

Set the server-side variables shown in `.env.example` in the relevant Netlify deploy context. Never use `NEXT_PUBLIC_` for Studio credentials.

1. Register a GitHub App for `Justin-mbaso/picon-energies` with **Contents: write** repository permission. Install it only on this repository. Supply its App ID, client ID, client secret, installation ID, and PEM private key through `GITHUB_APP_*` variables. The private key may use escaped `\\n` sequences in environment configuration.
2. Configure the GitHub App callback URL to match `PICON_STUDIO_CALLBACK_URL`, ending in `/api/studio/auth/callback`. Add the exact preview and eventual production callback URLs in the App settings.
3. Put approved editors' immutable numeric GitHub user IDs in `PICON_STUDIO_ALLOWED_GITHUB_IDS`, comma separated. Generate `PICON_STUDIO_SESSION_SECRET` as a random secret of at least 32 characters.
4. Set `PICON_CONTENT_BRANCH=feature/picon-insights-cms` for development. The code refuses writes to `master` unless `PICON_ALLOW_PRODUCTION_PUBLISHING=true` is explicitly set after approval.
5. Set `NETLIFY_SITE_ID` and `NETLIFY_API_TOKEN` so the Studio can match the GitHub commit to a Netlify deployment. The API token needs read access to site deploys. Without these variables, saving can work but deployment state remains **unconfigured** and no live article link is shown.

## Editorial workflow

Sign in with an allowed GitHub account, select **Write New Article**, fill the required fields, and save a draft. The preview renders unsaved editor content using the public article design. The WYSIWYG editor stores Markdown. Images attached while writing are committed with the article to `public/uploads/insights/`; the Media Library also supports separate image uploads and reuse of existing image paths.

Publishing changes the article frontmatter status to `Published` and commits it to the configured branch. A matching Netlify deploy must reach `ready` before a deployed article link is shown. A future publication date is retained but no public link is displayed until that date. To unpublish, open the article and **Save Draft**. The public pages filter by status, valid publication date, and category at build time.

An editor cannot change the slug of an existing article. Create a new article if a new URL is needed. This prevents accidental URL changes and duplicate slug overwrites. Concurrent edits return a conflict rather than overwriting newer content; reload the article before retrying.

## Local review

Run `npm run dev`, then visit `/admin`. Without credentials, the sign-in screen states that Studio auth is unconfigured. With credentials, verify GitHub login, draft save, image upload, article preview, publish, Netlify status, and unpublish on the feature branch. No automated test sends GitHub writes or triggers a Netlify deploy.

## Deployment notes

The Studio only reads the branch configured in `PICON_CONTENT_BRANCH`. Netlify must build that branch for the public site to reflect commits. This branch's PR Deploy Preview may use a preview URL; the Studio uses the matching Netlify deploy URL rather than assuming the production hostname. For production publishing after approval, set the content branch and explicit master flag in the production context, then verify the Netlify production branch and GitHub App installation permissions before enabling editors.
