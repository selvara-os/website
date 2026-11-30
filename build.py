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
from PIL import Image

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
TESTER_FORM = SITE["links"]["tester_application"]
RELEASE_NAME = RELEASE["name"]
RELEASE_WINDOW = RELEASE["candidate_window"]
RELEASE_WINDOW_TITLE = RELEASE["candidate_window_title"]
PUBLIC_DOWNLOAD_STATUS = (
    "A public download is not available yet."
    if RELEASE["status"] == "planned" else "A public download is available."
)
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
NAV = [("features.html", "Features"), ("privacy.html", "Privacy"),
       ("screenshots.html", "Screenshots"), ("releases.html", "Releases"), ("news.html", "News"), ("documentation/index.html", "Documentation"), ("faq.html", "FAQ")]


def authored_navigation(file):
    links = []
    for href, label in NAV:
        if href == "privacy.html":
            href = "#privacy" if file == "index.html" else "index.html#privacy"
        active = ' aria-current="page"' if file == href else ""
        links.append(f'<a href="{href}"{active}>{label}</a>')
    links.append(f'<a href="{html.escape(GITHUB, quote=True)}" rel="noopener">GitHub</a>')
    return "\n".join(links)


def page(file, title, desc, body, current=None):
    # 404.html is served at any missing address, so it needs absolute paths
    base = "/" if file == "404.html" else "../" * file.count("/")
    current = current or file
    docs_search = file == "documentation/index.html"
    script_policy = "'self'" if docs_search else "'none'"
    docs_css = f'<link rel="stylesheet" href="{base}assets/documentation.css">' if file.startswith("documentation/") else ""
    search_script = f'<script src="{base}assets/documentation.js" defer></script>' if docs_search else ""
    nav = "".join(
        f'<a href="{base}{href}"{" aria-current=\"page\"" if href == current else ""}>{label}</a>'
        for href, label in NAV)
    foot = "".join(f'<li><a href="{base}{href}">{label}</a></li>' for href, label in NAV)
    doc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="color-scheme" content="light dark">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src {script_policy}; base-uri 'self'; form-action 'none'">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE_URL}assets/img/og.png">
<link rel="icon" href="{base}assets/img/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/atom+xml" title="SelvaraOS news" href="{base}feed.xml">
<link rel="preload" href="{base}assets/fonts/inter-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{base}assets/fonts/interdisplay-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{base}assets/style.css?v={STYLE_VERSION}">
{docs_css}
{search_script}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="{base}index.html" aria-label="SelvaraOS home">{LOGO}<span class="word">Selvara<span class="os">OS</span></span></a>
    <div class="head-right"><nav class="nav" aria-label="Main">{nav}</nav><div class="head-btns"><a class="btn btn-quiet btn-sm" href="{GITHUB}" rel="noopener">GitHub</a><a class="btn btn-primary btn-sm" href="{DISCORD}" rel="noopener">Discord</a></div></div>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="foot">
      <a class="brand" href="{base}index.html" aria-label="SelvaraOS home">{LOGO}<span>Selvara<span class="os">OS</span></span></a>
      <ul class="foot-nav">{foot}<li><a href="{GITHUB}" rel="noopener">GitHub</a></li><li><a href="{DISCORD}" rel="noopener">Discord</a></li></ul>
    </div>
    <div class="foot-note fine">
      <p>This website sets no cookies and uses no analytics or third-party resources. Documentation search runs locally in your browser.</p>
      <p>SelvaraOS is free software under the GPL-3.0 licence, built on Debian and KDE technologies. Debian is a registered trademark of Software in the Public Interest, Inc. SelvaraOS is an independent project and is not affiliated with Debian, KDE or Apple.</p>
      <p>Screenshots show development builds and will change.</p>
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

feature_groups = json.loads((SRC / "features.json").read_text(encoding="utf-8"))
FEATURE_GROUPS = "".join(
    f'<section class="fx10"><h2 class="fx11">{html.escape(group)}</h2>'
    f'<div class="fx12">{"".join(
        f'<article class="row fx13"><h3 class="fx15">{html.escape(name)}</h3>'
        f'<p class="fx17">{html.escape(description)}</p></article>'
        for name, description in entries
    )}</div></section>'
    for group, entries in feature_groups.items()
)

# ------------------------------------------------------------------ privacy
PRIVACY = f"""
<section class="wrap page-head">
  <h1>Privacy</h1>
  <p class="lead">Here are the privacy checks still open for Canopy Beta 1.</p>
</section>
<section class="wrap band-tight rule">
  {terms([
      ("Privacy goal", "SelvaraOS is designed without usage telemetry."),
      ("Release checks", "The current network audit and the check for listening services remain open."),
      ("Source code", f"Explore the project on <a href='{GITHUB}'>GitHub</a>."),
  ])}
</section>
<section class="band rule">
  <div class="wrap closing">
    <h2>This website follows the same rule.</h2>
    <p class="lead">This site uses no cookies, analytics or third-party resources. Documentation search runs in your browser.</p>
  </div>
</section>
"""

# ------------------------------------------------------------------ releases
RELEASES = f"""
<section class="wrap page-head">
  <h1>Releases</h1>
  <p class="lead">Every SelvaraOS release will be listed here, betas included. {PUBLIC_DOWNLOAD_STATUS} The release candidate for {RELEASE_NAME} will ship {RELEASE_WINDOW}; there is no fixed date.</p>
  <div class="actions">
    {DOWNLOAD_ACTION}
    <a class="btn btn-primary" href="{TESTER_FORM}" rel="noopener">Become a beta tester</a>
    <a class="btn btn-quiet" href="{DISCORD}" rel="noopener">Join the Discord</a>
    <a class="btn btn-quiet" href="news/canopy-beta-release-status.html">Read the release update</a>
  </div>
</section>
<section class="band rule">
  <div class="wrap">
    <div class="head"><h2>Release plan</h2><p class="lead">There is no fixed date. The first public build will ship when it is ready.</p></div>
    <ol class="timeline">
      <li class="now"><span class="when">Testing</span><h3>Nightly builds</h3><p>Nightly builds are available to approved testers.</p></li>
      <li><span class="when">{RELEASE_WINDOW_TITLE}</span><h3>{RELEASE_NAME} release candidate</h3><p>The first build everyone can download, for PCs with Intel or AMD processors.</p></li>
      <li><span class="when">After Beta 1</span><h3>Canopy Beta 2</h3><p>The next step toward a stable release.</p></li>
      <li><span class="when">When it's ready</span><h3>SelvaraOS Canopy 1.0</h3><p>The stable release, tested on real hardware by real people.</p></li>
    </ol>
  </div>
</section>
<section class="band rule">
  <div class="wrap">
    <div class="head"><h2>Become a beta tester</h2><p class="lead">Approved testers help try development builds and report problems before the public beta.</p></div>
    <div class="actions">
      <a class="btn btn-primary" href="{TESTER_FORM}" rel="noopener">Apply now</a>
    </div>
  </div>
</section>
<section class="band rule">
  <div class="wrap">
    <div class="head"><h2>What you'll need</h2><p class="lead">Expected requirements for the first release.</p></div>
    <dl class="reqs">
      <div><dt>Processor</dt><dd>64-bit Intel or AMD</dd></div>
      <div><dt>Memory</dt><dd>4 GB or more</dd></div>
      <div><dt>Storage</dt><dd>25 GB free</dd></div>
      <div><dt>To install</dt><dd>A USB stick, 8 GB</dd></div>
    </dl>
  </div>
</section>
<section class="band rule">
  <div class="wrap closing">
    <h2>Join the official Discord server for updates.</h2>
    <p class="lead">Be the first to hear about new builds, see previews and talk with the people making SelvaraOS.</p>
    <div class="actions">
      <a class="btn btn-primary" href="{DISCORD}" rel="noopener">Join the Discord</a>
      <a class="btn btn-quiet" href="{GITHUB}" rel="noopener">Open GitHub</a>
    </div>
  </div>
</section>
"""

# ------------------------------------------------------------------ screenshots
# Layout: screenshots/<Dark|Light>/<YYYY-MM-DD>/<NN-name>.<png|jpg|webp>
# The date folder is the day the screenshots were taken; newest first on the page.
# Inside a day they are sorted by file name. The caption comes from the name:
# "03-control-center.png" becomes "Control Center".
SHOT_EXT = {".png", ".jpg", ".jpeg", ".webp"}
SHOT_FULL, SHOT_THUMB = 1920, 800
SHOT_THEMES = ("Dark", "Light")
MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]


def shot_caption(stem):
    words = re.sub(r"^\d+[-_ ]*", "", stem).replace("_", " ").replace("-", " ").split()
    return html.escape(" ".join(w[:1].upper() + w[1:] for w in words) if words else stem)


def shot_date(name, where):
    m = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", name)
    if not m or not (1 <= int(m.group(2)) <= 12 and 1 <= int(m.group(3)) <= 31):
        sys.exit(f"{where}: date folders must be named YYYY-MM-DD, like 2026-11-15")
    y, mo, d = (int(x) for x in m.groups())
    return f"{d} {MONTHS[mo - 1]} {y}"


shot_root = SRC / "screenshots"
(OUT / "screenshots").mkdir(parents=True, exist_ok=True)
for f in sorted(shot_root.glob("*")) if shot_root.exists() else []:
    if f.name.startswith(".") or f.name.lower() == "readme.md":
        continue
    if not (f.is_dir() and f.name.lower() in ("dark", "light")):
        sys.exit(f"screenshots/{f.name}: put screenshots in screenshots/Dark/<date>/ or screenshots/Light/<date>/")

shot_sections, shot_total = [], 0
for theme in SHOT_THEMES:
    tdir = next((d for d in shot_root.glob("*") if d.is_dir() and d.name.lower() == theme.lower()), None) if shot_root.exists() else None
    if tdir is None:
        continue
    days = []
    for ddir in sorted((d for d in tdir.iterdir() if not d.name.startswith(".")), key=lambda d: d.name, reverse=True):
        where = f"screenshots/{tdir.name}/{ddir.name}"
        if not ddir.is_dir():
            sys.exit(f"{where}: put screenshots inside a date folder, like screenshots/{tdir.name}/2026-11-15/")
        nice = shot_date(ddir.name, where)
        items = []
        for f in sorted(ddir.iterdir(), key=lambda x: x.name.lower()):
            if f.name.startswith(".") or f.suffix.lower() not in SHOT_EXT:
                continue
            try:
                im = Image.open(f)
                im.load()
            except Exception:
                sys.exit(f"{where}/{f.name}: this file can't be opened as an image")
            im = im.convert("RGB")
            stem = re.sub(r"[^a-z0-9]+", "-", f.stem.lower()).strip("-") or "screenshot"
            slug = f"{theme.lower()}-{ddir.name}-{stem}"
            for width, name in ((SHOT_FULL, f"{slug}.webp"), (SHOT_THUMB, f"{slug}-sm.webp")):
                out = im if im.width <= width else im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
                out.save(OUT / "screenshots" / name, quality=86, method=6)
            cap = shot_caption(f.stem)
            items.append(
                f'<figure><a class="frame" href="screenshots/{slug}.webp">'
                f'<img src="screenshots/{slug}-sm.webp" alt="{cap}, {theme.lower()} theme, {nice}" loading="lazy"></a>'
                f'<figcaption>{cap} <span class="shot-date">{nice}</span></figcaption></figure>')
        if items:
            shot_total += len(items)
            days.append(f'<h3 class="shot-day">Taken {nice}</h3><div class="shots">{"".join(items)}</div>')
    if days:
        shot_sections.append(f'<section class="band" id="{theme.lower()}"><div class="wrap">'
                             f'<h2 class="shot-theme">{theme}</h2>{"".join(days)}</div></section>')

SHOTS = f"""
<section class="wrap page-head">
  <h1>Canopy screenshots</h1>
  <p class="lead">Explore the default taskbar, the app launcher, desktop widgets and apps from recent Canopy development builds. Select a screenshot to see it larger.</p>
</section>
{"".join(shot_sections) if shot_total else '<section class="band"><div class="wrap"><p class="lead">No screenshots yet. Check back soon.</p></div></section>'}
{'<section class="wrap"><p class="fine">Screenshots show development builds. Details may change before release.</p></section>' if shot_total else ''}
"""

# ------------------------------------------------------------------ faq
QA = [
    ("Is SelvaraOS free?", "Yes. It is free to download and use, and everything we write is free software under the GPL-3.0 licence."),
    ("Do I need to know Linux?", "No. SelvaraOS is designed for people who have never used Linux. The app menu and Settings provide a graphical way to start."),
    ("Will it run on my old computer?", "If it has a 64-bit Intel or AMD processor and at least 4 GB of memory, it meets the published target requirements, but compatibility and performance depend on the exact hardware."),
    ("Is it a copy of macOS?", "No. The design and the code are our own. If you come from a Mac, the layout and the shortcuts will feel familiar, which makes switching easier."),
    ("What is it built on?", "Debian 13, one of the most stable Linux distributions, and the KWin compositor. The desktop, the settings and the system apps are written by us."),
    ("Does it collect any data?", "SelvaraOS is designed without usage telemetry. The current network audit remains open."),
    ("Can I install the apps I use?", "Availability varies by app. Debian and Flathub are sources for Linux apps."),
    ("Can I keep Windows next to it?", "Dual boot depends on your disk setup. Check the installation guidance when the public build is available."),
    ("When will it be released?", f"The release candidate of {RELEASE_NAME} will ship {RELEASE_WINDOW}; there is no fixed date. Approved beta testers get nightly builds before the public release. {PUBLIC_DOWNLOAD_STATUS}"),
    ("How do I become a beta tester?", f'Fill in the <a href="{TESTER_FORM}" rel="noopener">beta tester application</a>. We review every application and email you if you are in.'),
    ("Will it run on a Mac?", "The first public Canopy build is planned for PCs with 64-bit Intel or AMD processors."),
]
FAQ = f"""
<section class="wrap page-head"><h1>Questions and answers</h1></section>
<section class="wrap faq">
  {"".join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in QA)}
</section>
"""

NOTFOUND = """
<section class="wrap page-head">
  <h1>This page doesn't exist</h1>
  <p class="lead">The address may be mistyped, or the page may have moved.</p>
  <div class="actions"><a class="btn btn-primary" href="index.html">Go to the home page</a></div>
</section>
"""

page("privacy.html", "SelvaraOS privacy",
     "Privacy goals, the latest published network test and current verification status for SelvaraOS.", PRIVACY)
page("releases.html", "SelvaraOS releases",
     "Every SelvaraOS release, the release plan and how to become a beta tester.", RELEASES)
page("screenshots.html", "SelvaraOS screenshots",
     "Screenshots of SelvaraOS from current development builds.", SHOTS)
page("faq.html", "SelvaraOS questions and answers",
     "Frequently asked questions about SelvaraOS.", FAQ)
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

# These authored pages are the sole source for the landing page and feature list.
# All routes still pass through this build, so image dimensions and link checks
# apply to them alongside the generated pages.
AUTHORED_PAGES = {"index.html", "features.html"}
pages_dir = SRC / "pages"
page_sources = {p.name for p in pages_dir.glob("*.html")} if pages_dir.is_dir() else set()
if page_sources != AUTHORED_PAGES:
    missing = ", ".join(sorted(AUTHORED_PAGES - page_sources)) or "none"
    unexpected = ", ".join(sorted(page_sources - AUTHORED_PAGES)) or "none"
    sys.exit(f"pages/: expected authored pages {sorted(AUTHORED_PAGES)}; missing: {missing}; unexpected: {unexpected}")
for name in sorted(AUTHORED_PAGES):
    shutil.copy2(pages_dir / name, OUT / name)

# Replace the release facts from one small content file. This makes an upcoming
# release visible without adding a made-up public download destination.
replacements = {
    "{{HOME_CSS_VERSION}}": hashlib.sha256((SRC / "assets/home.css").read_bytes()).hexdigest()[:12],
    "{{RELEASE_NAME}}": RELEASE_NAME,
    "{{RELEASE_WINDOW}}": RELEASE_WINDOW,
    "{{RELEASE_WINDOW_TITLE}}": RELEASE_WINDOW_TITLE,
    "{{PUBLIC_DOWNLOAD_STATUS}}": PUBLIC_DOWNLOAD_STATUS,
    "{{PROJECT_URL}}": GITHUB,
    "{{DISCORD_URL}}": DISCORD,
    "{{TESTER_APPLICATION_URL}}": TESTER_FORM,
}
for name in sorted(AUTHORED_PAGES):
    authored = OUT / name
    content = authored.read_text(encoding="utf-8")
    for token, value in replacements.items():
        content = content.replace(token, html.escape(value))
    content = content.replace("{{DOWNLOAD_ACTION}}", DOWNLOAD_ACTION)
    content = content.replace("{{LATEST_STORY_LINK}}", latest_story_link)
    content = content.replace("{{LATEST_NEWS}}", LATEST)
    content = content.replace("{{FEATURE_GROUPS}}", FEATURE_GROUPS)
    content = content.replace("{{MAIN_NAV}}", authored_navigation(name))
    content = content.replace("{{FOOTER_NAV}}", "\n".join(
        [f'<a href="{href}">{label}</a>' for href, label in NAV]
        + [f'<a href="{html.escape(GITHUB, quote=True)}" rel="noopener">GitHub</a>',
           f'<a href="{html.escape(DISCORD, quote=True)}" rel="noopener">Discord</a>']))
    content = content.replace("{{COMMUNITY_CTA}}", f'<a href="{html.escape(DISCORD, quote=True)}" class="cta-sm" rel="noopener">Join on Discord</a>')
    if re.search(r"\{\{[A-Z_]+\}\}", content):
        sys.exit(f"pages/{name}: unresolved content placeholder")
    authored.write_text(content, encoding="utf-8")

# Feed and news generation share the configured canonical address; authored
# pages use the same source through placeholders above.

docs = build_documentation(SRC, OUT, page, "30 November 2026")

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
# Static redirects keep old shared links useful without including superseded articles.
REDIRECTS = {
    "download.html": "releases.html",
    "news/welcome-to-selvaraos.html": "news/a-first-look-at-the-canopy-taskbar.html",
    "news/where-selvaraos-is-today.html": "news/canopy-beta-release-status.html",
    "news/straight-to-canopy-beta-1.html": "news/canopy-beta-release-status.html",
}
for old_route, destination in REDIRECTS.items():
    if (OUT / old_route).exists() or not (OUT / destination).is_file():
        sys.exit(f"Invalid redirect: {old_route} → {destination}")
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
print(f'Documentation: {docs["articles"]} articles, PDF {docs["pages"]} pages ({docs["bytes"]:,} bytes).')
print(f"Built {len(list(OUT.rglob('*.html')))} HTML files, {len(POSTS)} news posts and {shot_total} screenshots.")
