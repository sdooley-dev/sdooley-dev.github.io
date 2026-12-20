# Adding a new portfolio post

The Excel workbook is the authoritative index. The numbered HTML fragment is the article body. Both portfolio views and the contents reference use the same source data.

## 1. Add the workbook row

Open `data/040625-skills.xlsx` and add a row to the first worksheet. Copy an existing row of a similar type if that helps, but give your new post a unique numeric ID. As of this release the highest existing ID is 86, so 87 is the next example; check that it is still unused before creating it.

| Workbook field | Example | What it does |
|---|---|---|
| `e_id` | `87` | Unique, permanent numeric ID. Never renumber existing posts. |
| `e_title` | `My New Case Study` | Article title, menu entry and contents-table link. |
| `e_type` | `07 Case Study` | Controls its sidebar category. Copy a value from an existing row. |
| `e_desc` | `[inc]` | Loads `content/items/87.html`. For a very short post, enter the description itself instead. |
| `e_date` | Actual article date | Date shown with the article. |
| `tag1` through `tag5` | `artificial intelligence`, `data engineering`, etc. | Up to five search and tag-filter terms. Reuse existing tag spellings when possible. |
| `e_sponsoring` | `Booz Allen` | Optional organization. Existing logo mappings are in `js/model.js`; unmapped names display as text. |
| `e_url` | A source or verification URL | Optional Verify link, opens a new tab. |
| `e_image` | `87.png` | Optional image above the body, stored under `img/cards/`. Leave blank when using an image in the body instead. |
| `featured_top` | `yes` | Optional: also include this post in Featured. |
| `sort_order` | A number | Optional custom order within categories; otherwise title order applies. |
| `icon_item` | Existing icon or skill value | Optional, mostly for the archived card view. |

Leave other unused columns blank or keep the workbook's existing conventions.

## 2. Create the article fragment

In `content/items/`, create `87.html` (use the same exact numeric ID as the workbook).

Example:

```html
<p>A short overview of the problem and what I accomplished.</p>

<h2>Approach</h2>
<p>Describe the solution, tools, and workflow.</p>

<h2>Results</h2>
<p>Document the outcome and what I learned.</p>

<p><a href="https://example.com/" target="_blank" rel="noopener noreferrer">Source documentation</a></p>
```

Do not include a full HTML document, an additional page title, inline scripts, or stylesheet links. The site supplies the layout, title, metadata, tags and navigation.

Optional images:

- `[image]` loads `img/cards/87.png`.
- `[image-workflow-example.png]` loads `img/cards/workflow-example.png`.
- A normal image tag can also use `src="img/cards/workflow-example.png"` with descriptive alt text.
- `[64.html]` embeds another numbered article fragment if you need reusable content.

## 3. Refresh the derived files

Save and close the workbook. In Cursor's terminal, from the repository root:

```powershell
python -m pip install openpyxl
python tools/update-local-data.py
```

Install openpyxl only once. On Windows, use `py` if `python` is not available.

The script refreshes the generated outputs:

- `data/portfolio-local.js` (for offline preview).
- `data/layout-local.js` (shared header and footer fallback).
- `content.html` (all published post IDs, titles, types, tags, sponsors and links, in numeric ID order, followed by alphabetical tag counts).
- `posts/` static articles, `data/seo-pages.js`, the persistent slug registry `data/seo-pilot.json`, `sitemap.xml`, `robots.txt`, `llms.txt`, and the initial navigation anchors in `index.html`.

All published posts automatically receive a standalone SEO page with a stable ID-prefixed filename, searchable article text, individual metadata and canonical URL. The same refresh command updates the sitemap and agent-readable index. Existing slugs in `data/seo-pilot.json` are preserved when titles change; do not rename a published slug without a compatibility plan. If you unpublish a post, remove its previously generated HTML from the deployment. Preview the new page and check images/links before deploying.

Do not edit these generated files by hand. The script checks for duplicate published IDs, missing titles, and missing HTML fragments for rows using `[inc]`.

## 4. Preview and publish

Open `index.html#item/87` or use `content.html` to find your new post. Check its title, body, images, sidebar category, tags and verification link. Click a tag to verify that all related posts are listed. If you use a hosted preview, run `python -m http.server 8000` and open `http://localhost:8000/index.html#item/87`.

Commit the workbook, new article, any images, and regenerated files to your GitHub repository. Advance the cache version in `sw.js` when publishing a release, then push through your usual GitHub Pages workflow.

Once deployed, share `https://sdooley-dev.github.io/#item/87` (replace 87 with your actual ID), or the clean generated URL from the reference page. Do not create a separate manual navigation entry. The sidebar, tag list, contents page and card archive are built from the workbook.

`content.html` is deliberately unlinked and marked noindex for personal reference. It is still publicly accessible on a public GitHub Pages site; do not put private or unpublished data in it.
