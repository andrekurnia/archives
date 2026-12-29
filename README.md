# archives.andrekurnia.com

The photo archive for [andrekurnia.com](https://andrekurnia.com) — twelve square frames from Ranu Kumbolo and Bromo Tengger Semeru, East Java, 2026.

Static site, no build step, no dependencies. Served by GitHub Pages at `https://archives.andrekurnia.com` (see `CNAME`).

## Structure

```
index.html        Page shell: hero, ticker, index grid (12 static tiles), places, footer, viewer dialog
archive.css       All styles (light + dark tokens, cursor, layout, viewer, 404)
archive.js        Cursor, theme, reveal, counters, scroll hairline, series filter, lightbox viewer
photos.js         Photo manifest (titles, places, alt text, captions) read by the viewer
photos/           Responsive WebP renditions: <slug>-640|1080|1600|2160.webp
assets/           favicon.svg, apple-touch-icon.png, og-card.jpg
fonts/            Montserrat (variable) + IBM Plex Mono 400/500/600, latin subsets (OFL)
404.html          Not-found page
robots.txt        Crawl rules + sitemap reference
sitemap.xml       Single URL with all 12 images
src-img/          Local originals (git-ignored, never deployed)
```

## How it works

- **No-JS friendly.** Every tile is real HTML with `srcset`, `sizes`, `alt`, inline LQIP background and a `#p-NN` link. JavaScript only enhances: the lightbox is a native `<dialog>` opened from those links, and `#p-NN` deep links, browser back/forward and `Esc` all work through the History API.
- **One inline script only.** The theme bootstrap snippet in `<head>` must stay byte-for-byte identical to the main site's — the live Content-Security-Policy allows exactly that hash (`sha256-kTjs36qSGlqjAuUaPGw09rcbkVsGKomxi471kv7EZTs=`). All other JS is external and same-origin.
- **Theme** shares the `ak-theme` localStorage key with the main site (per-origin, so the subdomain keeps its own choice).
- **Viewer** keys: `←` `→` browse, `Home` `End` jump, `Esc` close; swipe on touch; click the empty stage to close. Respects `prefers-reduced-motion`.

## Adding or replacing photos

1. Drop the original square JPEG in `src-img/raw/` as `YYYY_NN.jpg`.
2. Add a `photos/<slug>-{640,1080,1600,2160}.webp` set. Quality used: 640 → 0.78, 1080/1600 → 0.80, 2160 → 0.82, resized with high-quality bitmap resize from the 2160 px master.
3. Add the tile `<a class="frame rv" id="p-NN" …>` to `index.html` (keep `data-id`, `data-series`, `srcset`, `alt`, LQIP background) and the matching entry to `photos.js` (same `id`, `slug`, `title`, `series`, `time`, `alt`, `desc`).
4. Update counts in the chips, stats, places, marquee, sitemap and JSON-LD if the totals change.

## Local preview

Serve the `archives/` folder as the web root (the page uses root-absolute paths):

```
npx serve archives
```

## Deploying

Push to `main` of the `archives` repository — GitHub Pages publishes the root. DNS: `CNAME archives → andrekurnia.github.io` on Cloudflare.
