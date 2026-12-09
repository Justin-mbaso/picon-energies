# Picon Insights editorial and SEO guidelines

These rules apply whenever a contributor writes, edits, proofreads or reviews content in `content/insights/`. Use the existing Content Studio frontmatter schema in `src/lib/studio/article.ts`. The public article template renders the frontmatter title as the page's only H1; do not add an H1 to the Markdown body.

## Audience and voice

Write for Nigerian homeowners, businesses, facility managers and energy professionals. Be professional, natural and useful to a reader without an engineering background. Explain terms when first used. Keep the commercial relevance clear without turning educational articles into sales pitches.

Remove filler, generic introductions, repetitive transitions, rhetorical questions, excessive em dashes, unnecessary bold text and artificial conclusions. Every paragraph should move the reader's understanding or decision forward. Present Picon as a growing Nigerian energy solutions company. Do not invent installations, customers, partnerships, certifications, savings, specifications, prices, warranties or nationwide coverage. Label hypothetical examples and distinguish general industry information from Picon's work.

## Structure and Markdown

- Set a specific, descriptive `title` in frontmatter. It is the H1 displayed by the page.
- Open with the problem, why it matters and the article's scope, normally in two or three concise paragraphs.
- Use H2 for major sections, H3 only for a useful subdivision and H4 only when structurally justified. Never skip heading levels.
- End with a practical takeaway and one relevant primary Picon CTA. Use a descriptive heading instead of "Final Thoughts" or a generic "Conclusion" when possible. Add a secondary link only when genuinely useful.
- Keep one blank line after headings; between paragraphs; and before and after lists, tables and blockquotes. Avoid consecutive blank lines, manual HTML breaks and raw HTML for ordinary formatting.
- Use numbered lists for a sequence, bullets for related items and tables only for comparisons that remain readable on mobile. Avoid a heading immediately followed by another heading without content.
- Keep paragraphs coherent and readable; avoid both walls of text and artificial one-sentence fragmentation.
- Review the rendered desktop and mobile article. Check title/H2/H3 hierarchy, margins, paragraphs, list indentation, tables and images.

## Search intent and metadata

Before drafting or revising, record one primary keyword, three to six related phrases, supporting questions and whether the intent is informational, commercial investigation or transactional. Satisfy that intent first.

Write a clear `seoTitle` with the topic near the beginning, aiming for roughly 50–60 characters when practical. Write a distinct `seoDescription` of roughly 140–160 characters that describes the actual value and naturally includes the main topic. Do not force character counts or keyword density. Align the frontmatter title, introduction, H2s, excerpt, image alt text and internal links with the real subject.

Preserve established slugs, canonical URLs, author names, attribution, publication dates and publication status. Update `updatedDate` when meaningfully revising content. Use only metadata fields supported by the current article schema. Confirm that the category JSON exists.

## Technical accuracy and sources

Verify electrical units and terminology; solar, inverter, battery and pump specifications; compatibility; EV connector and charging claims; calculations; financial assumptions; and applicable Nigerian rules. Prefer original manufacturer documents, official regulators and agencies, standards bodies, recognised research institutions and primary technical publications. Recheck time-sensitive regulations, prices, standards and market claims before publication.

Do not infer equipment compatibility from marketing language. State assumptions for examples and distinguish planning estimates from final engineering design. If a claim cannot be verified, qualify it, remove it or explain the uncertainty. Link authoritative sources near the claims they support; keep a short sources section when it helps readers.

## Links, images and attribution

Verify internal destinations before linking. Link naturally to relevant published Insights articles and existing Solar Calculator, solar solutions, EV charging and Contact routes. Use descriptive anchor text and avoid repeated links to the same destination.

Each genuine published article should have a relevant featured image with a descriptive filename and alt text that states what is visible. Use owned or clearly licensed imagery; do not present a stock or external project photograph as a Picon installation or as a Nigerian scene unless it is one. Record creator, source URL, licence, any required credit and changes in `docs/insights-image-attributions.md`. Optimise image dimensions and file size without changing what the image depicts.

## Length and review

Use the length needed to answer the subject: often 600–900 words for a short explainer, 900–1,500 for a standard article and 1,500–2,500 for a detailed guide. These are guides, not ranking targets; do not pad.

Before publication, complete three separate passes:

1. **Editorial:** grammar, natural voice, clarity, repetition, structure, heading hierarchy, spacing, Markdown and rendered readability.
2. **Technical:** units, arithmetic, product and compatibility claims, current Nigerian context, credible source support and no invented Picon claims.
3. **SEO and publishing:** intent, keyword use, title, description, slug, links, cover and attribution, alt text, category, author, CTA and publication metadata.

A failed critical check leaves the article in Draft. Never turn test, placeholder, diagnostic or internal verification records into public articles. For direct repository publishing, apply the same validation and public eligibility rules as Content Studio: valid slug and category, nonempty title, excerpt and Markdown body, Published status and valid publication date.
