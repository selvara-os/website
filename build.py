"""Build the static SelvaraOS site into _site/ from site metadata,
authored pages, Markdown news and the dated screenshot folders."""
import datetime
import hashlib
import html
import json
import math
import pathlib
import re
import shutil
import sys
from urllib.parse import unquote, urljoin
from xml.etree import ElementTree

import markdown
from PIL import Image, ImageDraw, ImageFilter

from documentation.build_docs import build_documentation

SRC = pathlib.Path(__file__).parent
OUT = SRC / "_site"
SITE = json.loads((SRC / "site.json").read_text(encoding="utf-8"))
if SITE.get("language") != "en":
    sys.exit("site.json: this website must be English-only (language must be 'en')")
RELEASE = SITE["release"]
if RELEASE.get("status") not in {"planned", "available"}:
    sys.exit("site.json: release.status must be 'planned' or 'available'")
if RELEASE["status"] == "available" and not RELEASE.get("download_url"):
    sys.exit("site.json: an available release needs a verified download_url")
if RELEASE["status"] == "planned" and RELEASE.get("download_url"):
    sys.exit("site.json: planned releases must not have a download_url")
SITE_URL = SITE["url"]
GITHUB = SITE["links"]["project"]
DISCORD = SITE["links"]["discord"]
TICKET = SITE["links"]["ticket"]
JOIN = SITE["links"]["discord_join"]
DISCORD_MARK = '<svg viewBox="13 17 38 30" aria-hidden="true"><path fill="currentColor" d="M 26.84 18.00 C 24.27 18.45 21.80 19.24 19.51 20.32 C 19.49 20.32 19.48 20.34 19.46 20.36 C 14.80 27.47 13.52 34.41 14.14 41.27 C 14.15 41.30 14.16 41.33 14.19 41.35 C 17.27 43.66 20.25 45.06 23.18 45.99 C 23.23 46.00 23.28 45.99 23.31 45.95 C 24.00 44.98 24.62 44.19 25.15 43.12 C 25.18 43.05 25.15 42.98 25.08 42.95 C 24.10 42.57 23.17 42.11 22.28 41.59 C 22.21 41.55 22.20 41.44 22.26 41.39 C 22.45 41.25 22.64 41.10 22.82 40.95 C 22.85 40.92 22.90 40.91 22.94 40.93 C 28.83 43.68 35.21 43.68 41.03 40.93 C 41.07 40.91 41.11 40.92 41.15 40.94 C 41.33 41.10 41.52 41.25 41.71 41.39 C 41.77 41.44 41.77 41.55 41.69 41.59 C 40.80 42.12 39.87 42.58 38.89 42.95 C 38.82 42.98 38.79 43.05 38.83 43.12 C 39.37 44.18 39.98 44.98 40.66 45.95 C 40.69 45.99 40.74 46.00 40.79 45.99 C 43.73 45.06 46.71 43.66 49.79 41.35 C 49.82 41.33 49.84 41.30 49.84 41.27 C 50.59 33.34 48.58 26.46 44.51 20.36 C 44.50 20.34 44.49 20.32 44.47 20.32 C 42.18 19.24 39.72 18.45 37.14 18.00 C 37.10 17.99 37.05 18.01 37.02 18.05 C 36.71 18.63 36.36 18.70 36.11 19.28 C 33.35 18.86 30.59 18.86 27.88 19.28 C 27.64 18.68 27.27 18.63 26.96 18.05 C 26.93 18.01 26.88 17.99 26.84 18.00 z M 25.49 31 C 27.46 31 29.03 32.58 29 34.5 C 29 36.42 27.44 38 25.49 38 C 23.57 38 22 36.42 22 34.5 C 22 32.57 23.54 31 25.49 31 z M 38.5 31 C 40.46 31 42.03 32.58 42 34.5 C 42.00 36.42 40.46 38 38.5 38 C 36.58 38 35 36.42 35 34.5 C 35 32.57 36.55 31 38.5 31 z"/></svg>'
TESTER_FORM = SITE["links"]["tester_application"]
RELEASE_NAME = RELEASE["name"]
RELEASE_WINDOW = RELEASE["candidate_window"]
RELEASE_WINDOW_TITLE = RELEASE["candidate_window_title"]
PUBLIC_DOWNLOAD_STATUS = (
    "The download link is being added."
    if RELEASE["status"] == "planned" else "A public download is available."
)
SHA256 = RELEASE.get("sha256")
if RELEASE["status"] == "available" and not re.fullmatch(r"[0-9a-f]{64}", SHA256 or ""):
    sys.exit("site.json: an available release needs release.sha256 (64 lowercase hex characters)")
DOWNLOAD_ACTION = (
    f'<a class="btn btn-main" href="{html.escape(RELEASE["download_url"], quote=True)}" rel="noopener">Download {html.escape(RELEASE_NAME)}</a>'
    if RELEASE["status"] == "available" else ""
)
POSTS_PER_PAGE = 10
CATEGORIES = {"Release": "release", "Announcement": "announcement",
              "Behind the scenes": "behind", "Changelog": "changelog"}

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(SRC / "assets", OUT / "assets")
if (SRC / "news/img").is_dir():
    shutil.copytree(SRC / "news/img", OUT / "news/img")


def rings(cls="", animated=False):
    g = (lambda n, body: f'<g class="ring r{n}">{body}</g>') if animated else (lambda n, body: body)
    return (f'<svg{f" class=\"{cls}\"" if cls else ""} viewBox="0 0 200 200" aria-hidden="true">'
            + g(1, '<circle cx="100" cy="100" r="70" fill="none" stroke="#2FAE85" stroke-width="10" stroke-linecap="round" stroke-dasharray="380 60" transform="rotate(-30 100 100)"/>')
            + g(2, '<circle cx="100" cy="100" r="52" fill="none" stroke="#2FAE85" stroke-width="10" stroke-linecap="round" stroke-dasharray="280 47" opacity="0.8" transform="rotate(60 100 100)"/>')
            + g(3, '<circle cx="100" cy="100" r="34" fill="none" stroke="#2FAE85" stroke-width="10" stroke-linecap="round" stroke-dasharray="180 34" opacity="0.6" transform="rotate(150 100 100)"/>')
            + '<circle class="core" cx="100" cy="100" r="12" fill="#8FD6B4"/></svg>')


LOGO = rings()
STYLE_VERSION = hashlib.sha256((SRC / "assets/style.css").read_bytes()).hexdigest()[:12]
JS_VERSION = hashlib.sha256((SRC / "assets/site.js").read_bytes()).hexdigest()[:12]
HOME_CSS_VERSION = hashlib.sha256((SRC / "assets/home.css").read_bytes()).hexdigest()[:12]
OS_CSS_VERSION = hashlib.sha256((SRC / "assets/os.css").read_bytes()).hexdigest()[:12]
APPS_JS_VERSION = hashlib.sha256((SRC / "assets/apps.js").read_bytes()).hexdigest()[:12]
OS_JS_VERSION = hashlib.sha256((SRC / "assets/os.js").read_bytes()).hexdigest()[:12]
HOME_JS_VERSION = hashlib.sha256((SRC / "assets/home.js").read_bytes()).hexdigest()[:12]
NAV = [("features.html", "Features"), ("screenshots.html", "Screenshots"),
       ("privacy.html", "Privacy"), ("documentation/index.html", "Docs")]
FOOTER = [
    ("SelvaraOS", [("features.html", "Features"), ("screenshots.html", "Screenshots"),
                   ("download.html", "Download"), ("releases.html", "Release notes")]),
    ("Help", [("documentation/index.html", "Documentation"), ("faq.html", "Questions"),
              ("documentation/troubleshooting.html", "Troubleshooting")]),
    ("Project", [("news.html", "News"), ("privacy.html", "Privacy"), (GITHUB, "GitHub"), (DISCORD, "Discord"), (TICKET, "Get help")]),
]


def page(file, title, desc, body, current=None, og_image="assets/img/og.png"):
    # 404.html is served at any missing address, so it needs absolute paths
    base = "/" if file == "404.html" else "../" * file.count("/")
    current = current or file
    docs_css = f'<link rel="stylesheet" href="{base}assets/documentation.css">' if file.startswith("documentation/") else ""
    search_script = f'<script src="{base}assets/documentation.js" defer></script>' if file == "documentation/index.html" else ""
    home = file == "index.html"
    home_css = f'<link rel="stylesheet" href="{base}assets/home.css?v={HOME_CSS_VERSION}"><link rel="stylesheet" href="{base}assets/os.css?v={OS_CSS_VERSION}">' if home else ""
    home_js = f'<script src="{base}assets/apps.js?v={APPS_JS_VERSION}" defer></script><script src="{base}assets/os.js?v={OS_JS_VERSION}" defer></script><script src="{base}assets/home.js?v={HOME_JS_VERSION}" defer></script>' if home else ""
    body_class = ' class="home"' if home else ""
    def nav_links(items):
        return "".join(f'<a href="{base}{href}"{" aria-current=\"page\"" if href == current else ""}>{label}</a>'
                       for href, label in items)

    links = nav_links(NAV)
    all_links = nav_links([NAV[0], NAV[1], ("download.html", "Download"), *NAV[2:]])
    foot = "".join(
        f'<div><h2>{title}</h2><ul>' + "".join(
            f'<li><a href="{href if href.startswith("https:") else base + href}"{" rel=\"noopener\"" if href.startswith("https:") else ""}>{label}</a></li>'
            for href, label in items) + "</ul></div>"
        for title, items in FOOTER)
    cta = f'<a class="btn btn-quiet btn-sm head-discord" href="{JOIN}" rel="noopener" aria-label="Join our Discord server">{DISCORD_MARK}<span>Discord</span></a><a class="btn btn-primary btn-sm head-cta" href="{base}download.html">Download</a>'
    doc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0a0f0c">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src 'self'; base-uri 'self'; form-action 'none'">
<link rel="canonical" href="{SITE_URL}{file}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SelvaraOS">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE_URL}{og_image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{base}assets/img/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/atom+xml" title="SelvaraOS news" href="{base}feed.xml">
<link rel="preload" href="{base}assets/fonts/Geist-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{base}assets/style.css?v={STYLE_VERSION}">
{docs_css}
{home_css}
<script src="{base}assets/js-on.js"></script>
<script src="{base}assets/site.js?v={JS_VERSION}" defer></script>
{search_script}
{home_js}
</head>
<body{body_class}>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="{base}index.html" aria-label="SelvaraOS home">{LOGO}<span class="word">Selvara<span class="os">OS</span></span></a>
    <nav class="nav" aria-label="Main">{links}</nav>
    <div class="head-right">{cta}
      <details class="mnav"><summary aria-label="Menu"><span></span><span></span></summary><nav aria-label="Menu">{all_links}<a href="{GITHUB}" rel="noopener">GitHub</a><a href="{JOIN}" rel="noopener">Discord</a></nav></details>
    </div>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="foot">
      <div class="foot-brand"><a class="brand" href="{base}index.html" aria-label="SelvaraOS home">{LOGO}<span class="word">Selvara<span class="os">OS</span></span></a>
      <p>A calm Linux desktop, built on Debian.</p></div>
      {foot}
    </div>
    <div class="foot-note">
      <p>No cookies, no analytics, nothing loaded from other companies.</p>
      <p>SelvaraOS is free software under the GPL-3.0 licence, built on Debian and KDE technologies. Debian is a registered trademark of Software in the Public Interest, Inc. SelvaraOS is an independent project, not affiliated with Debian, KDE or Apple. Wallpaper photographs from Unsplash: John Towner, Dejan Zakic, Marita Kavelashvili, Pine Watt, Rafi Ahamed and Roberto Shumski.</p>
    </div>
  </div>
</footer>
</body>
</html>
"""
    (OUT / file).parent.mkdir(parents=True, exist_ok=True)
    (OUT / file).write_text(doc)


def terms(items, one=False):
    rows = "".join(f"<div><dt>{t}</dt><dd>{d}</dd></div>" for t, d in items)
    return f'<dl class="terms{" terms-1" if one else ""}">{rows}</dl>'


# ------------------------------------------------------------------ news
def fail(path, msg):
    sys.exit(f"news/{path.name}: {msg}")


def read_post(path):
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    m = re.match(r"---\n(.*?)\n---\n(.*)", text, re.S)
    if not m:
        fail(path, "missing the --- block with title, date and category at the top")
    meta = {}
    for line in m.group(1).splitlines():
        if line.strip():
            key, sep, value = line.partition(":")
            if not sep:
                fail(path, f"this line needs 'name: value': {line!r}")
            meta[key.strip().lower()] = value.strip()
    if meta.get("draft", "").lower() in ("true", "yes"):
        return None
    for key in ("title", "date", "category"):
        if not meta.get(key):
            fail(path, f"'{key}' is missing")
    try:
        date = datetime.date.fromisoformat(meta["date"])
    except ValueError:
        fail(path, f"date must look like 2026-11-12, got {meta['date']!r}")
    if meta["category"] not in CATEGORIES:
        fail(path, f"category must be one of: {', '.join(CATEGORIES)}")
    cover = meta.get("cover")
    if cover and not (SRC / "news" / cover).is_file():
        fail(path, f"cover image not found: news/{cover}")
    body = markdown.markdown(m.group(2), extensions=["extra", "sane_lists", "smarty"])
    words = len(re.sub(r"<[^>]+>", " ", body).split())
    summary = meta.get("summary")
    if not summary:
        first = re.search(r"<p>(.*?)</p>", body, re.S)
        summary = re.sub(r"<[^>]+>", "", first.group(1)) if first else ""
        if len(summary) > 220:
            summary = summary[:217].rsplit(" ", 1)[0] + "…"
    else:
        summary = html.escape(summary)
    slug = re.sub(r"^\d{4}-\d{2}-\d{2}-", "", path.stem)
    return {
        "slug": slug, "url": f"news/{slug}.html", "title": html.escape(meta["title"]),
        "date": date, "nice_date": f"{date.day} {date:%B %Y}", "category": meta["category"],
        "author": html.escape(meta.get("author") or "SelvaraOS team"),
        "cover": cover, "cover_alt": html.escape(meta.get("cover_alt", "")),
        "summary": summary, "minutes": max(1, math.ceil(words / 220)), "body": body,
    }


POSTS = [p for p in (read_post(f) for f in sorted((SRC / "news").glob("*.md"))
                     if not f.name.startswith("_")) if p]
POSTS.sort(key=lambda p: (p["date"], p["slug"]), reverse=True)
_slugs = [p["slug"] for p in POSTS]
for s in set(_slugs):
    if _slugs.count(s) > 1:
        sys.exit(f"news: two posts would both be published as news/{s}.html; rename one file")


def meta_line(p):
    return (f'<p class="meta"><span class="cat cat-{CATEGORIES[p["category"]]}">{p["category"]}</span>'
            f'<time datetime="{p["date"].isoformat()}">{p["nice_date"]}</time>'
            f'<span>{p["minutes"]} min read</span></p>')


def news_item(p, base="", thumb=True):
    img = ""
    if thumb and p["cover"]:
        img = (f'<a class="thumb" href="{base}{p["url"]}" tabindex="-1" aria-hidden="true">'
               f'<img src="{base}news/{p["cover"]}" width="16" height="9" alt=""></a>')
    return (f'<li class="news-item{" has-thumb" if img else ""}">{img}<div class="txt">{meta_line(p)}'
            f'<h3><a href="{base}{p["url"]}">{p["title"]}</a></h3>'
            f'<p class="muted">{p["summary"]}</p></div></li>')


LATEST = ""
latest_story_link = ""
if POSTS:
    latest_post = POSTS[0]
    latest_story_link = (
        f'<a class="latest-story" href="{latest_post["url"]}">'
        f'<span>Latest update</span> {latest_post["title"]} <span aria-hidden="true">↗</span></a>'
    )
    cards = "".join(
        f'<article class="tour-card">{meta_line(post)}'
        f'<h3><a href="{post["url"]}">{post["title"]}</a></h3>'
        f'<p>{post["summary"]}</p></article>'
        for post in POSTS[:2]
    )
    LATEST = f"""
<section class="sec project-news">
  <div class="wrap">
    <h2 class="h2">Project news</h2>
    <div class="tour-grid">{cards}</div>
    <div class="actions"><a class="btn btn-soft" href="news.html">All news</a></div>
  </div>
</section>
"""

NOTFOUND = """
<section class="wrap page-head">
  <h1>This page doesn't exist</h1>
  <p class="lead">The address may be mistyped, or the page may have moved.</p>
  <div class="actions"><a class="btn btn-primary" href="index.html">Go to the home page</a></div>
</section>
"""


page("404.html", "Page not found, SelvaraOS", "This page doesn't exist.", NOTFOUND)

# ------------------------------------------------------------------ news pages
NEWS_HEAD = """
<section class="wrap page-head">
  <h1>News</h1>
  <p class="lead">Releases, announcements and notes from building SelvaraOS.</p>
  <p class="fine"><a href="feed.xml">Follow with RSS</a></p>
</section>
"""
pages = [POSTS[i:i + POSTS_PER_PAGE] for i in range(0, len(POSTS), POSTS_PER_PAGE)] or [[]]
for n, chunk in enumerate(pages, 1):
    name = "news.html" if n == 1 else f"news-{n}.html"
    items = "".join(news_item(p) for p in chunk) or '<li class="news-empty muted">No posts yet.</li>'
    pager = ""
    if len(pages) > 1:
        links = "".join(
            f'<a href="{"news.html" if k == 1 else f"news-{k}.html"}"'
            f'{" aria-current=\"page\"" if k == n else ""}>{k}</a>' for k in range(1, len(pages) + 1))
        pager = f'<nav class="pager" aria-label="News pages">{links}</nav>'
    title = "SelvaraOS news" if n == 1 else f"SelvaraOS news, page {n}"
    page(name, title, "Releases, announcements and notes from building SelvaraOS.",
         NEWS_HEAD + f'<section class="wrap news-page"><ol class="news-list">{items}</ol>{pager}</section>',
         current="news.html")

for p in POSTS:
    cover = ""
    if p["cover"]:
        cover = (f'<figure class="post-cover"><div class="frame"><img src="{p["cover"]}" width="16" height="9" '
                 f'alt="{p["cover_alt"]}"></div></figure>')
    body = f"""
<article class="wrap post">
  <header class="post-head">
    {meta_line(p)}
    <h1>{p["title"]}</h1>
    <p class="byline">{p["author"]}</p>
  </header>
  {cover}
  <div class="prose">{p["body"]}</div>
  <footer class="post-foot">
    <p class="muted">Questions or ideas about this post?</p>
    <div class="actions">
      <a class="btn btn-primary" href="{DISCORD}" rel="noopener">Discuss on Discord</a>
      <a class="btn btn-quiet" href="../news.html">All news</a>
    </div>
  </footer>
</article>
"""
    plain = re.sub(r"<[^>]+>", "", p["summary"])
    page(p["url"], f'{p["title"]}, SelvaraOS', plain, body, current="news.html")

# Atom feed, full content with absolute links
def absolute(content):
    return re.sub(r'(src|href)="(?![a-z]+:|#)([^"]+)"',
                  lambda m: f'{m.group(1)}="{urljoin(SITE_URL + "news/", m.group(2))}"', content)


updated = (POSTS[0]["date"] if POSTS else datetime.date.today()).isoformat()
entries = "".join(f"""
  <entry>
    <title type="html">{html.escape(p["title"])}</title>
    <link href="{SITE_URL}{p["url"]}"/>
    <id>{SITE_URL}{p["url"]}</id>
    <published>{p["date"].isoformat()}T00:00:00Z</published>
    <updated>{p["date"].isoformat()}T00:00:00Z</updated>
    <author><name>{p["author"]}</name></author>
    <category term="{p["category"]}"/>
    <summary type="html">{html.escape(p["summary"])}</summary>
    <content type="html">{html.escape(absolute(p["body"]))}</content>
  </entry>""" for p in POSTS[:20])
(OUT / "feed.xml").write_text(f"""<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>SelvaraOS news</title>
  <subtitle>Releases, announcements and notes from building SelvaraOS.</subtitle>
  <link href="{SITE_URL}feed.xml" rel="self"/>
  <link href="{SITE_URL}news.html"/>
  <id>{SITE_URL}news.html</id>
  <updated>{updated}T00:00:00Z</updated>{entries}
</feed>
""")



# ------------------------------------------------------------------ screenshots
# shots.json lists every picture: file under screenshots/, alt text, caption and
# gallery group. The build writes optimised WebP files in several widths.
SHOT_WIDTHS = (640, 1000, 1600, 2560, 3840)
SHOTS_META = json.loads((SRC / "shots.json").read_text(encoding="utf-8"))
(OUT / "assets/shots").mkdir(parents=True, exist_ok=True)
SHOT_SIZES = {}
# Encoding is slow, so finished pictures are kept in .cache, named after the
# content of their source and the settings. Deleting the folder is always safe.
CACHE = SRC / ".cache"
CACHE.mkdir(exist_ok=True)


def cached(target, source_id, make):
    """Write `target` from the cache, or call make(path) and remember the result."""
    kept = CACHE / f"{source_id}-{target.name}"
    if not kept.is_file():
        part = kept.with_name("part-" + kept.name)
        make(part)
        part.replace(kept)
    shutil.copyfile(kept, target)


for key, meta in SHOTS_META["images"].items():
    src = SRC / "screenshots" / meta["file"]
    if not src.is_file():
        sys.exit(f"shots.json: {key}: screenshots/{meta['file']} not found")
    if not meta.get("alt") or not meta.get("caption"):
        sys.exit(f"shots.json: {key}: alt and caption are required")
    source_id = hashlib.sha256(src.read_bytes() + b"q84m6").hexdigest()[:16]
    with Image.open(src) as im:
        made = []
        for w in SHOT_WIDTHS:
            if w > im.width and made:
                continue
            w = min(w, im.width)

            def make(path, im=im, w=w):
                rgb = im.convert("RGB")
                out = rgb if im.width == w else rgb.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
                out.save(path, quality=84, method=6)
            cached(OUT / "assets/shots" / f"{key}-{w}.webp", source_id, make)
            made.append(w)
        SHOT_SIZES[key] = (made, im.width, im.height)


def shot(key, cls="", eager=False, sizes="(min-width: 1100px) 1060px, 92vw", base=""):
    if key not in SHOT_SIZES:
        sys.exit(f"pages: unknown screenshot {key!r}")
    widths, w, h = SHOT_SIZES[key]
    meta = SHOTS_META["images"][key]
    srcset = ", ".join(f"{base}assets/shots/{key}-{x}.webp {x}w" for x in widths)
    mid = widths[min(1, len(widths) - 1)]
    load = 'fetchpriority="high"' if eager else 'loading="lazy" decoding="async"'
    return (f'<img class="shot {cls}" src="{base}assets/shots/{key}-{mid}.webp" srcset="{srcset}" sizes="{sizes}" '
            f'alt="{html.escape(meta["alt"], quote=True)}" {load}>')


def gallery():
    groups = {}
    for key, meta in SHOTS_META["images"].items():
        if meta.get("gallery"):
            groups.setdefault(meta["gallery"], []).append(key)
    chips = '<button type="button" class="chip" data-filter="all" aria-pressed="true">All</button>' + "".join(
        f'<button type="button" class="chip" data-filter="{html.escape(g, quote=True)}" aria-pressed="false">{html.escape(g)}</button>'
        for g in groups)
    figs = []
    for g, keys in groups.items():
        for k in keys:
            m = SHOTS_META["images"][k]
            figs.append(
                f'<figure class="gitem{" is-lead" if k == keys[0] else ""}" data-group="{html.escape(g, quote=True)}">'
                f'<a class="gframe" href="assets/shots/{k}-{SHOT_SIZES[k][0][-1]}.webp" data-full>'
                f'{shot(k, sizes="(min-width: 1296px) 1200px, 92vw" if k == keys[0] else "(min-width: 900px) 590px, 92vw")}</a>'
                f'<figcaption><strong>{html.escape(m["title"])}</strong> {html.escape(m["caption"])}</figcaption></figure>')
    return f'<div class="chips" role="group" aria-label="Filter screenshots">{chips}</div><div class="ggrid">{"".join(figs)}</div>'


# ------------------------------------------------------------------ desktop pieces
# Windows and panels cut out of the real screenshots, all taken with the same
# wallpaper: name -> (screenshot key, box in pixels of the 3840x2400 original,
# corner radius). They are written at two thirds of that size, corners clear.
DESK_CROPS = {
    "cal": ("desktop", (40, 36, 644, 1344), 0),
    "pad": ("desktop", (836, 36, 1344, 844), 0),
    "sbar": ("search", (970, 480, 2870, 630), 30),
    "sres": ("search", (970, 650, 2870, 2135), 30),
    "start": ("start", (308, 830, 1748, 2206), 30),
    "control": ("control", (2670, 1000, 3520, 2206), 30),
    "noti": ("notifications", (2640, 1243, 3533, 2206), 30),
    "files": ("files", (595, 275, 3245, 1926), 25),
    "pictures": ("pictures", (595, 275, 3245, 1926), 25),
    "store": ("store", (470, 150, 3370, 2101), 25),
    "term": ("terminal", (670, 250, 3170, 2001), 25),
    "calendar": ("calendar", (470, 175, 3370, 2076), 25),
    "editor": ("editor", (545, 225, 3295, 2026), 25),
    "settings": ("appearance", (570, 150, 3270, 2051), 25),
    "rings": ("rings", (570, 150, 3270, 2051), 25),
    "privacy": ("privacy", (570, 150, 3270, 2051), 25),
    "updates": ("updates", (570, 150, 3270, 2051), 25),
    "pill-timer": ("pill-timer", (900, 1260, 3640, 2400), 0),
    "pill-download": ("pill-download", (900, 1260, 3640, 2400), 0),
    "pill-record": ("pill-record", (900, 1260, 3640, 2400), 0),
    "pill-keep": ("pill-keep", (900, 1260, 3640, 2400), 0),
    "bar-left": ("bar-left", (0, 0, 2240, 2400), 0),
    "bar-weather": ("bar-weather", (1700, 1380, 3580, 2400), 0),
    "calc": ("windows", (2875, 200, 3700, 1568), 25),
}
DESK_SIZES = {}


def desk_images():
    def source_id(*parts):
        files = {k for part in parts for k in [part[0]]}
        blob = b"".join((SRC / "screenshots" / SHOTS_META["images"][k]["file"]).read_bytes() for k in sorted(files))
        return hashlib.sha256(blob + repr(parts).encode() + b"desk-2").hexdigest()[:16]

    def load(key):
        with Image.open(SRC / "screenshots" / SHOTS_META["images"][key]["file"]) as im:
            if im.size != (3840, 2400):
                sys.exit(f"desktop pieces: {key} must be 3840x2400, is {im.size[0]}x{im.size[1]}")
            return im.convert("RGB")

    def save(im, path, radius=0):
        size = (round(im.width * 2 / 3), round(im.height * 2 / 3))
        if radius:
            mask = Image.new("L", im.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius, fill=255)
            im = im.convert("RGBA")
            im.putalpha(mask)
        im.resize(size, Image.LANCZOS).save(path, quality=86, method=6)

    (OUT / "assets/desk").mkdir(parents=True, exist_ok=True)
    for name, (key, box, radius) in DESK_CROPS.items():
        cached(OUT / "assets/desk" / f"{name}.webp", source_id((key, box, radius)),
               lambda path: save(load(key).crop(box), path, radius))
        DESK_SIZES[name] = (round((box[2] - box[0]) * 2 / 3), round((box[3] - box[1]) * 2 / 3))

    # An empty desktop: the one with widgets, their corner taken from a shot without them.
    def empty():
        base, corner = load("desktop"), (0, 0, 1500, 1500)
        base.paste(load("notifications").crop(corner), corner)
        return base

    both = source_id(("desktop",), ("notifications",))
    cached(OUT / "assets/desk/base.webp", both, lambda path: save(empty(), path))
    # The light the screen throws on the page around it.
    cached(OUT / "assets/desk/ambient.webp", both, lambda path: empty().resize((48, 30), Image.LANCZOS).filter(
        ImageFilter.GaussianBlur(3)).save(path, quality=80))


desk_images()


def piece(name, alt, cls="", eager=False):
    if name not in DESK_SIZES:
        sys.exit(f"pages: unknown desktop piece {name!r}")
    w, h = DESK_SIZES[name]
    load = "" if eager else ' loading="lazy" decoding="async"'
    return (f'<img{f" class=\"{cls}\"" if cls else ""} src="assets/desk/{name}.webp" width="{w}" height="{h}" '
            f'alt="{html.escape(alt, quote=True)}"{load}>')


def scene(name, wall, alt):
    """A window on one of the wallpapers that come with the system."""
    if not (SRC / f"assets/wall/{wall}.webp").is_file():
        sys.exit(f"pages: unknown wallpaper {wall!r}")
    return (f'<div class="scene scene-{name}"><img class="scene-wall" src="assets/wall/{wall}.webp" width="1920" height="1080" alt="" loading="lazy" decoding="async">'
            f'{piece(name, alt, "scene-win")}</div>')


def tree_rings(count=19, marked=(18, 13, 9, 3)):
    """Growth rings of a trunk; the marked ones are the saved copies of the system."""
    points, out = 72, []
    for i in range(count):
        base = 34 + i * 25 + 5 * math.sin(i * 1.9) + 4 * math.sin(i * 0.7)
        pts = []
        for k in range(points):
            a = 2 * math.pi * k / points
            wobble = (0.045 * math.sin(2 * a + 0.7) + 0.026 * math.sin(3 * a + 2.1)
                      + 0.013 * math.sin(5 * a + i * 0.16) + 0.006 * math.sin(9 * a + i * 0.4))
            r = base * (1 + wobble)
            pts.append((520 + r * math.cos(a), 520 + r * math.sin(a)))
        mid = [((x + pts[(k + 1) % points][0]) / 2, (y + pts[(k + 1) % points][1]) / 2) for k, (x, y) in enumerate(pts)]
        d = f"M{mid[-1][0]:.1f} {mid[-1][1]:.1f}" + "".join(
            f"Q{x:.1f} {y:.1f} {m[0]:.1f} {m[1]:.1f}" for (x, y), m in zip(pts, mid)) + "Z"
        mark = f' data-ring="{marked.index(i)}"' if i in marked else ""
        out.append(f'<path d="{d}"{mark}/>')
    return ('<svg class="trunk" viewBox="0 0 1040 1040" aria-hidden="true">' + "".join(out)
            + '<circle cx="520" cy="520" r="9"/></svg>')


# ------------------------------------------------------------------ authored pages
AUTHORED_PAGES = {
    "index.html": ("Meet SelvaraOS, a calm Linux desktop",
                   "SelvaraOS Canopy Beta 2 is a beautiful, private Linux desktop for the computer you already have. Free, no telemetry, runs well on 4 GB."),
    "features.html": ("SelvaraOS features", "A tour of SelvaraOS Canopy Beta 2: the taskbar, Control Center, Search, Files, Store, Rings and the privacy tools."),
    "screenshots.html": ("SelvaraOS screenshots", "Real screenshots of SelvaraOS Canopy Beta 2: desktop, apps, Settings and privacy pages."),
    "download.html": ("Download SelvaraOS Canopy Beta 2", "Download SelvaraOS Canopy Beta 2, check the file, and install it step by step. Requirements, verification and known limits."),
    "releases.html": ("SelvaraOS Canopy Beta 2 release notes", "What is new in SelvaraOS Canopy Beta 2, what is not in it yet, and the road to Canopy 1.0."),
    "privacy.html": ("SelvaraOS privacy", "What SelvaraOS never sends, what can use the network, and how to see and control it."),
    "faq.html": ("SelvaraOS questions and answers", "Answers about SelvaraOS Canopy Beta 2: requirements, installing, privacy, apps and updates."),
}
pages_dir = SRC / "pages"
page_sources = {p.name for p in pages_dir.glob("*.html")}
if page_sources != set(AUTHORED_PAGES):
    sys.exit(f"pages/: expected {sorted(AUTHORED_PAGES)}, found {sorted(page_sources)}")

if RELEASE["status"] == "available":
    DOWNLOAD_BUTTON = (f'<a class="btn btn-primary btn-lg" href="{html.escape(RELEASE["download_url"], quote=True)}" rel="noopener">'
                       f'Download Beta 2</a>')
    DOWNLOAD_BLOCK = (f'<div class="dl-card"><div class="dl-main"><h3>{html.escape(RELEASE_NAME)}</h3>'
                      f'<p class="muted">{html.escape(RELEASE.get("file_note", ""))}</p>'
                      f'<p class="actions">{DOWNLOAD_BUTTON}</p></div>'
                      f'<dl class="dl-facts"><div><dt>File</dt><dd>{html.escape(RELEASE["filename"])}</dd></div>'
                      f'<div><dt>Size</dt><dd>{html.escape(RELEASE["size"])}</dd></div>'
                      f'<div><dt>SHA256</dt><dd><code class="hash">{SHA256}</code></dd></div></dl></div>')
else:
    DOWNLOAD_BUTTON = '<a class="btn btn-primary btn-lg" href="download.html#get">Download SelvaraOS Canopy Beta 2</a>'
    # Not published yet: the facts of the file are shown, the link is not.
    facts = "".join(f"<div><dt>{label}</dt><dd>{value}</dd></div>" for label, value in (
        ("File", html.escape(RELEASE.get("filename") or "")), ("Size", html.escape(RELEASE.get("size") or "")),
        ("SHA256", f'<code class="hash">{SHA256}</code>' if SHA256 else "")) if value)
    DOWNLOAD_BLOCK = (f'<div class="dl-card"><div class="dl-main"><h3>{html.escape(RELEASE_NAME)}</h3>'
                      '<p class="muted">The download opens on release day.</p>'
                      '<p class="actions"><span class="btn btn-primary btn-lg is-disabled" aria-disabled="true">Not available yet</span></p></div>'
                      f'<dl class="dl-facts">{facts}</dl></div>')
FILENAME = RELEASE.get("filename") or "selvaraos-canopy-beta-2-amd64.iso"
VERIFY_LINE = (f'echo "{SHA256}  {FILENAME}" | sha256sum -c -' if SHA256
               else f'echo "PLACEHOLDER-SHA256  {FILENAME}" | sha256sum -c -')

for name, (title, desc) in AUTHORED_PAGES.items():
    content = (pages_dir / name).read_text(encoding="utf-8")
    content = re.sub(r"\{\{scene:([a-z-]+):([a-z]+):([^}]+)\}\}", lambda m: scene(*m.groups()), content)
    content = re.sub(r"\{\{piece:([a-z-]+):([a-z0-9 -]*):([^}]*)\}\}", lambda m: piece(m.group(1), m.group(3), m.group(2), eager="now" in m.group(2)), content)
    content = content.replace("{{TREE_RINGS}}", tree_rings()).replace("{{MARK}}", LOGO)
    content = re.sub(r"\{\{shot:([a-z0-9-]+)(:eager)?\}\}", lambda m: shot(m.group(1), eager=bool(m.group(2))), content)
    reps = {
        "{{RELEASE_NAME}}": html.escape(RELEASE_NAME),
        "{{DOWNLOAD_BUTTON}}": DOWNLOAD_BUTTON,
        "{{DOWNLOAD_BLOCK}}": DOWNLOAD_BLOCK,
        "{{VERIFY_LINE}}": html.escape(VERIFY_LINE),
        "{{FILENAME}}": html.escape(FILENAME),
        "{{RELEASE_DATE}}": html.escape(RELEASE.get("date", "December 2026")),
        "{{PROJECT_URL}}": html.escape(GITHUB, quote=True),
        "{{DISCORD_URL}}": html.escape(DISCORD, quote=True),
        "{{TICKET_URL}}": html.escape(TICKET, quote=True),
        "{{TESTER_APPLICATION_URL}}": html.escape(TESTER_FORM, quote=True),
        "{{LATEST_NEWS}}": LATEST,
        "{{GALLERY}}": gallery() if "{{GALLERY}}" in content else "",
    }
    for token, value in reps.items():
        content = content.replace(token, value)
    if "{{" in content:
        sys.exit(f"pages/{name}: unresolved placeholder {content[content.index('{{'):][:60]!r}")
    og = "assets/img/og.png"
    page(name, title, desc, content, og_image=og)

# Feed and news generation share the configured canonical address.
docs = build_documentation(SRC, OUT, page, "22 December 2026")

# real image dimensions on every page
for f in OUT.rglob("*.html"):
    s = f.read_text()

    def fix(m, f=f):
        src = m.group(2)
        if re.match(r"[a-z]+:", src):
            return m.group(0)
        target = (f.parent / unquote(html.unescape(src))).resolve()
        if not target.is_file():
            sys.exit(f"{f.relative_to(OUT)}: image not found: {src}")
        if target.suffix.lower() == ".svg":
            svg = ElementTree.parse(target).getroot()
            w, h = (int(svg.attrib[key]) for key in ("width", "height"))
        else:
            with Image.open(target) as image:
                w, h = image.size
        tag = re.sub(r'\s(width|height)="\d+"', "", m.group(0))
        return tag.replace("<img ", f'<img width="{w}" height="{h}" ', 1)
    f.write_text(re.sub(r'<img ([^>]*?)src="([^"]+)"[^>]*>', fix, s))

(OUT / "assets/img/favicon.svg").write_text(
    LOGO.replace('<svg viewBox', '<svg xmlns="http://www.w3.org/2000/svg" viewBox').replace(' aria-hidden="true"', ''))
(OUT / ".nojekyll").write_text("")
# Static redirects keep old shared links useful.
REDIRECTS = {
    "news/welcome-to-selvaraos.html": "news/a-first-look-at-the-canopy-taskbar.html",
    "news/where-selvaraos-is-today.html": "news/canopy-beta-1-is-here.html",
    "news/straight-to-canopy-beta-1.html": "news/canopy-beta-1-is-here.html",
    "news/canopy-beta-release-status.html": "news/canopy-beta-1-is-here.html",
}
for old_route, destination in REDIRECTS.items():
    if (OUT / old_route).exists() or not (OUT / destination).is_file():
        sys.exit(f"Invalid redirect: {old_route} -> {destination}")
    target = "../" * old_route.count("/") + destination
    (OUT / old_route).write_text(
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<title>Page moved · SelvaraOS</title>'
        f'<meta http-equiv="refresh" content="0; url={target}">'
        f'<link rel="canonical" href="{SITE_URL}{destination}"></head>'
        f'<body><main><h1>Page moved</h1><p><a href="{target}">Open the updated page</a>'
        '</p></main></body></html>\n',
        encoding="utf-8",
    )
if RELEASE["status"] == "planned":
    print("WARNING: release.status is 'planned': the download page has no link yet.")
print(f'Documentation: {docs["articles"]} articles, PDF {docs["pages"]} pages ({docs["bytes"]:,} bytes).')
print(f"Built {len(list(OUT.rglob('*.html')))} HTML files, {len(POSTS)} news posts and {len(SHOT_SIZES)} screenshots.")
