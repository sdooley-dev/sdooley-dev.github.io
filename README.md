# Steve Dooley — portfolio site

A modular, client-side rebuild of the homepage at https://sdooley-dev.github.io/ using the navy/cyan/teal/gold visual system from Portfolio Return Lab. The main homepage now uses a documentation-style sidebar and inline article reading area; the previous card-based homepage is preserved separately. No backend, framework, or build step is needed to run it.

Source baseline: `sdooley-dev/sdooley-dev.github.io`, main commit `5c5f655b5ca2bff089fa6e11178feaa2db0ed581`.
Design reference: the latest saved version of Portfolio Return Lab (December 16, 2026).

## Run it

1. Extract the ZIP into a new folder.
2. Double-click `index.html` to preview the documentation-style homepage directly from disk. The generated workbook/content snapshot is used automatically.
   To open the unchanged card-based layout, double-click `cards-display.html` directly; it is no longer linked in the sidebar.
3. To test hosted behavior, from the extracted root run `python -m http.server 8000` and visit `http://localhost:8000/`. The app loads the actual Excel workbook and individual HTML fragments; it uses the snapshot if those files cannot be fetched.

Online links and embedded YouTube, Google Slides and Denser AI content require internet access. All primary portfolio cards, numbered articles, logos, Font Awesome icons, and the included video and screenshots are local.

## Structure

```
index.html                       Documentation-style homepage and article reader
cards-display.html               Exact copy of the previous card-based homepage HTML
content.html                     Generated, unlinked post reference and alphabetical tag counts
contents.html                    Compatibility redirect to content.html
posts/                           Generated crawlable article HTML for every published post
sitemap.xml                      Homepage + all published article canonical URLs
llms.txt                         Agent-readable index of the published articles
steve-dooley-web-resume-1220.pdf  Local PDF resume
robots.txt                       Crawler access and sitemap pointer
chatbot.html                     Existing standalone chatbot page (unlinked from footer)
sw.js                            Portfolio-specific network-first caching
css/
  style.css                      Shared theme, layout, cards, navigation and dialogs
  docs.css                       Documentation sidebar, reader, and animated logo banner
  contents.css                   Standalone reference table
  content.css                    Styles extracted from legacy article markup
  fontawesome.min.css            Local icon definitions
data/
  040625-skills.xlsx             Authoritative portfolio data (unchanged)
  portfolio-local.js             Generated offline snapshot
  seo-pilot.json                 Persistent slug registry (original pilot filename retained)
  seo-pages.js                   Generated lookup of crawlable post URLs
  layout-local.js                Generated shared header/footer fallback
js/
  model.js                       Pure route, filter, group, sort and data helpers
  data-source.js                 Workbook/content loading and local fallback
  navigation.js                  Shared header, footer, mobile menu and section anchors
  typing.js                      Rotating skills text
  cards.js                       Portfolio cards and organization sponsor logos
  detail.js                      Modal content, nested includes, tags and image lightbox
  app.js                         Archived card-view initialization and routing
  docs.js                        Documentation-view sidebar, search, routes, inline content, logos
  seo-page.js                    Progressive enhancement for standalone static articles
  static-page.js                 Shared navigation for secondary pages
content/
  header.html                    Shared header/navigation source
  footer.html                    Shared footer source
  items/                         65 original numbered HTML fragments, including inactive ones
img/                             Original images, profile photos, video
  logo/light/                    Unchanged original PNG logo assets
  logo/dark/                     Dark-compatible transparent SVG logo assets
  cards/dark/                    Non-destructive transparent credential badge SVGs
webfonts/                        Local Font Awesome fonts
vendor/                          SheetJS browser library
presentation/                    Existing AI presentation, using shared theme
finance/101126/                  Existing linked allocation dashboard, unchanged
tests/                           Model and Playwright regression checks
tools/                           Local-data refresh, SEO generator/templates and asset scripts
ADD-POST.md                      Step-by-step new-post workflow
```

## Two views, one data source

- `index.html` is the documentation-style home. Browse collapsible category groups or search titles, tags, and sponsoring organizations in the left navigation. Selecting a record loads its existing content directly in the center reading pane. Existing `#item/ID`, `#tag-name`, and `?ids=...` deep links still work. Tag landing pages are plain lists of article links, not cards. The animated organization banner displays eleven dark-theme organization logos (including ServiceNow and Moveworks), supports pause/resume, and respects reduced-motion preferences.
- `cards-display.html` is an exact HTML copy of the prior version. It still uses `js/app.js`, `js/cards.js`, and the original modal details flow. Its shared navigation and clear-filter link resolve to the card-view page so it remains independently usable.
- Both views share the workbook, offline content snapshot, individual HTML fragments, dark logos, and existing parsing helpers. Edit the source data or article file only once.

## Existing functionality

- 74 workbook records, six ordinary category groups, and 19 featured records also displayed in their original groups.
- 5 tag fields per record, case-insensitive substring matching, and ID query filtering; hidden and sentinel ID 999 records excluded.
- Direct links such as `index.html#Salesforce`, `index.html#item/53`, and `index.html?ids=46,34`. The documentation reader uses the actual e_type category and sidebar sort order for Previous/Next; unavailable directions are omitted at category boundaries. Filtered tag/ID views stay within their filtered category. The archived card modal retains its original workbook-order wraparound. A detail link opened from a tag view stores the return tag in the hash.
- Shared navigation showing Steve Dooley, MBA: Home, Endorsements, Topics, About, Resume, LinkedIn and Contact; mobile menu; original profile photo, organization logos, rotating skills.
- Original individual content, verification links, related tech tags, included screenshots and video, nested HTML includes, and clickable image expansion. Nested `[image]` markers now use their own item ID rather than the parent's ID.
- Original chatbot page and AI productivity presentation remain at their existing page paths. The chatbot is no longer linked from the shared footer.
- The separate investment allocation dashboard and its link are retained. The copied dashboard is unchanged and is not part of this homepage restyle.
- Simple Analytics is loaded when deployed on the original GitHub Pages hostname; it is not loaded in local previews.

## Logo assets

Both homepages and all portfolio sponsor labels use the separate transparent asset set under `img/logo/dark/`. Original PNGs are preserved under `img/logo/light/` and at their previous paths. The dark SVGs embed the supplied artwork and use SVG rendering filters to adjust contrast while preserving shapes. See [the logo asset README](img/logo/README.md) for file conventions and regeneration instructions.

## Dark-theme badge artwork

The original PNGs in `img/cards/` remain unchanged. Items 14, 16, 27, 28, 31, 32, 33, 34, 35, 38 and 49 use transparent SVG wrappers in `img/cards/dark/` for their badge silhouettes. Only exterior white/gray margins and screenshot borders were clipped; enclosed artwork, lettering and colors are preserved. Full certificates, screenshots and illustrations retain their original appearance. The wrappers are prebuilt; to regenerate them, run `node tools/build-dark-badges.js` with ImageMagick (convert) installed.

## Update data or articles

Edit `data/040625-skills.xlsx` and `content/items/<item ID>.html`. Shared navigation and footer markup live in `content/header.html` and `content/footer.html`. Keep item IDs stable so saved links still work. A description of `[inc]` loads the matching HTML file. Within a fragment, `[e_title]`, `[image]`, `[image-filename.png]`, and `[NN.html]` are supported. Image filenames resolve under `img/cards/`. If creating new fragments, use CSS classes rather than inline styles or event handlers.

See [ADD-POST.md](ADD-POST.md) for the complete workbook and article workflow, including a sample post. Regenerate the snapshot and contents reference after changing the workbook or content:

```sh
python -m pip install openpyxl
python tools/update-local-data.py
```

The refresh script also generates the standalone, unlinked `content.html`, ordered by numeric E ID. The reference includes published entries only and has a noindex directive (not access control). Do not edit generated files directly. On GitHub Pages the live workbook is fetched automatically. `?sv=3` and `?nocache` remain available to control workbook refresh. Browser cache version is in `sw.js`; increment it when publishing an updated bundle. The service worker only handles this app's primary URLs/assets and removes the old site's named cache.

## SEO and agent discovery: static HTML for every post

Every published workbook row now receives a static HTML article in `posts/`. The original three pilot URLs remain unchanged. Each article includes the resolved source content, including nested fragments and images, individual page title and description, self-referencing canonical URL, category-specific previous/next navigation, and shared styles. The initial homepage contains real links to every post even without JavaScript. The existing tag-filter and ID-query routes retain their hash-based context, and all legacy hash URLs continue to work.

`python tools/update-local-data.py` automatically generates every published article, the homepage's crawlable navigation, the URL lookup, the personal reference `content.html`, `sitemap.xml`, `robots.txt`, and `llms.txt`. The generator automatically assigns a lowercase, hyphenated filename beginning with the post ID. The registry `data/seo-pilot.json` retains existing filenames when titles change. Do not change published slugs without planning URL compatibility. If unpublishing a post, remove the old static HTML from the deployment as well.

The reference page is deliberately unlinked and noindex, and now has an alphabetical tag frequency section counting distinct published posts per tag (case-insensitive). The historic `contents.html` URL redirects to `content.html`.

`llms.txt` is an initial Markdown index for AI agents, grouped by article category, with absolute canonical links and short descriptions drawn from the articles. It follows the proposed format at https://llmstxt.org/. It is not a guaranteed mechanism for AI discovery or citation. No duplicate Markdown article files are required for this initial release.

The attached `steve-dooley-web-resume-1220.pdf` is in the site root and both shared resume links open it in the same tab.

After deploying, submit `https://sdooley-dev.github.io/sitemap.xml` in Google Search Console. Use URL Inspection for new canonical articles. The sitemap contains 75 URLs: 74 published posts plus the homepage. This aids discovery but does not guarantee indexing or a ranking change. If your existing GitHub repository has additional sitemap URLs or robots directives not included in this bundle, merge them instead of overwriting them.

Google guidance: https://developers.google.com/search/docs/crawling-indexing/url-structure and https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap.

## Test

```sh
node --test tests/model.test.js
python -m pip install playwright
python -m playwright install chromium
python tests/browser.test.py
python tests/docs-browser.test.py
python tests/contents.test.py
python tests/add-post.test.py
python tests/seo.test.py
```

The original browser tests target the preserved card page; the documentation browser tests cover sidebar navigation, search, inline article loading, the logo banner and pause control, deep links, tag/ID filters, responsive layout, and reduced motion. The SEO test verifies all published standalone pages with JavaScript disabled and enabled, including canonical URLs, sitemap, navigation, tags, legacy deep links and mobile behavior. The contents test validates every published workbook row in the static reference. The add-post test exercises the full documented workflow using a temporary workbook and article, leaving all real project content unchanged. Optional environment variable `CHROMIUM_PATH` points to an installed Chromium binary; `SCREENSHOT_DIR` saves preview screenshots during browser tests.

## Deploy safely

This is a self-contained rebuild of the main portfolio and its directly linked secondary pages, not a destructive replacement of the whole existing Git repository. Review in a new branch or local folder. Overlay these files on a copy of your existing site repository, preserving historical pages, resumes, unrelated projects, legacy `drs/` paths and downloads that other old pages may reference. Once the new version is verified, deploy through the existing GitHub Pages workflow. Nothing has been published or committed automatically.

Do not delete the original `drs/` directories or older root files until separate pages that use them have been audited. The main application no longer relies on them. The previous homepage's archive files and unrelated projects are deliberately not duplicated in this ZIP. In the source snapshot, item 47 has an old HTML fragment but no workbook row, so filtering by `?ids=47,46,34` correctly returns two items.

## Third-party assets

- SheetJS Community Edition 0.20.3, https://sheetjs.com/ (Apache 2.0).
- Font Awesome Free 6.5.1, https://fontawesome.com/license/free (icons CC BY 4.0; fonts SIL OFL 1.1; code MIT). Original copyright headers are retained.
- All personal portfolio content and images are copied from the user's original repository; the repository license is included.
