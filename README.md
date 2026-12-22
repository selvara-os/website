# SelvaraOS website

English-only static website for SelvaraOS, published at <https://selvaraos.org/>. The site uses no cookies, analytics or third-party assets. A local script powers documentation search.

## Content sources

- `site.json` contains the site language, canonical address, project and community links, and the current release state. Keep a release marked `planned` until a real public download is available. The build rejects a planned release that has a download URL and an available release without one.
- `pages/*.html` are the authored pages. They pass through the same build and image checks as the generated pages.
- `build.py` creates the 404 page, the news index, article pages and the Atom feed.
- `news/*.md` contains news posts. A leading underscore keeps a post private; `draft: true` also excludes it.
- `screenshots/` holds dated Dark and Light screenshot folders. The build creates optimized WebP images and captions from their file names.
- `assets/` contains the site's local fonts, screenshots and styles.

## Writing a news post

1. Copy `news/_template.md` to `news/YYYY-MM-DD-short-name.md`.
2. Fill in the title, date and category fields. Remove `draft: true` when the post is ready.
3. Add optional cover art under `news/img/` and set its path in the post.

The build stops with a file-specific message if required fields, categories or cover images are invalid.

## Adding screenshots

Put the picture in `screenshots/` and describe it in `shots.json`: file, title, caption, alternative text and gallery group. The build writes WebP files in several widths. In a page, `{{shot:name}}` places a picture and `{{GALLERY}}` lists every picture that has a gallery group.

The wallpaper "Sentiero di luce" in the Beta 1 pictures is a photograph by John Towner, as credited in the system.

## Building and previewing

Install the requirements and build the site:

```
python3 -m pip install -r requirements.txt
python3 build.py
```

The site is written to `_site/`. For a local preview, run `python3 -m http.server 8000 --directory _site` and open <http://localhost:8000/>. Building does not publish or deploy the site.

## Licence

Code: GPL-3.0-or-later. Wallpapers: CC-BY-SA-4.0.

The feature guide reads its sections from `features.json`. The homepage shows the two latest news posts automatically. When retiring a news post, update the redirect list in `build.py` so old links keep working.

## Documentation and PDF

The site build generates the documentation pages, search index and downloadable PDF from the same Markdown articles. See [the documentation source guide](documentation/README.md) for editing and validation.
