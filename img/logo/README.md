# Portfolio logo assets

- `light/`: exact, unchanged copies of the original PNGs; existing root PNG paths are also retained for backwards compatibility.
- `dark/`: twelve standalone SVG image assets for the eleven organizations displayed on the dark-themed site. Databricks has both horizontal and stacked versions.
- These are local dark-theme adaptations of the supplied artwork, not newly drawn or verified official dark-mode logo files. The embedded PNGs retain the original wordmark geometry and proportions. SVG filters adapt foreground colors and mask background pixels, and the Department of Defense seal is clipped to its circular edge. Salesforce uses the already-transparent source, and Lockheed Martin uses the alternative transparent stacked logo from the original site.
- White/light neutral lettering is used for Booz Allen, Palantir, AWS, Databricks, and Accenture; the AWS smile, Databricks symbol, Accenture accent, IBM stripes, and Lockheed star retain recognizable color accents (some are lightened for contrast). The DoD seal and Salesforce cloud retain their original colors.
- No third-party requests are needed to render these assets.

## Usage

```html
<img src="img/logo/dark/booz-allen-hamilton.svg" alt="Booz Allen Hamilton">
```

Use the appropriate dark SVG in `js/model.js` (sponsor mapping) and `js/docs.js` (scrolling homepage logos; `js/app.js` is the archived card view). Both renderers use the shared `logoPath()` helper in `js/model.js`. The shared logo container styles live in `css/style.css`. Do not give dark logo containers a white background.

The original ten adapted SVGs are self-contained containers for the raster source artwork, not true vector-traced logos. The two new marks use source SVG paths. To change a color treatment or replace an original, edit the local generation script (`tools/build-dark-logos.js`) and run `node tools/build-dark-logos.js` from the project root. If official brand-approved dark logo assets become available, substitute them and preserve the filename references.

## ServiceNow and Moveworks
- Moveworks: the web site's own white/black logo lockups, sourced from https://www.moveworks.com/content/dam/images/internal/logos/moveworks-logo-lockup-white.svg and https://www.moveworks.com/content/dam/images/internal/logos/moveworks-logo-lockup-black.svg.
- ServiceNow: source vector from https://commons.wikimedia.org/wiki/File:ServiceNow_logo.svg; the dark variant retains its path geometry and green accent, with lighter lettering. This is an adapted asset rather than an official current-brand dark logo.
