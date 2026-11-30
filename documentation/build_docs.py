"""Build the SelvaraOS documentation pages and PDF from shared Markdown."""
from __future__ import annotations

import html
import json
import re
import shutil
import sys
import textwrap
from html.parser import HTMLParser
from pathlib import Path

import markdown

GROUPS = {
    "overview": "Overview",
    "getting-started": "Getting started",
    "apps": "Apps and desktop",
    "system": "System",
    "connections": "Connections",
    "personalisation": "Personalisation",
    "migration": "Migration",
    "privacy": "Privacy",
    "gaming": "Gaming",
    "troubleshooting": "Troubleshooting",
    "whats-new": "What’s new",
    "developers": "Developer guide",
    "project-status": "Project status and evidence",
    "reference": "Reference",
}
GROUP_ORDER = list(GROUPS)


def fail(message: str) -> None:
    raise SystemExit(f"documentation: {message}")


def frontmatter(path: Path) -> tuple[dict[str, str], str]:
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    match = re.match(r"---\n(.*?)\n---\n(.*)", text, re.S)
    if not match:
        fail(f"{path}: missing YAML front matter")
    meta = {}
    for line in match.group(1).splitlines():
        key, sep, value = line.partition(":")
        if sep:
            meta[key.strip().lower()] = value.strip()
    for key in ("title", "category", "keywords"):
        if not meta.get(key):
            fail(f"{path}: '{key}' is required")
    if meta["category"] not in GROUPS:
        fail(f"{path}: unknown category {meta['category']!r}")
    return meta, match.group(2).strip()


def keywords(meta: dict[str, str]) -> list[str]:
    value = meta.get("keywords", "").strip().strip("[]")
    return [part.strip().strip("'\"") for part in value.split(",") if part.strip()]


def slug(path: Path) -> str:
    return path.stem


def clean_body(body: str) -> str:
    body = re.sub(r"```steps\s*.*?```", "", body, flags=re.S)
    # Guide screenshots are filled by a separate VM walkthrough pipeline.
    body = re.sub(r"^\{\{screenshot: ([a-z0-9-]+)\}\}$",
                  "", body, flags=re.M)
    return body.strip()


def render_markdown(body: str) -> str:
    body = clean_body(body)
    # The article page supplies its title in the page header.
    body = re.sub(r"^# .+$\n?", "", body, count=1, flags=re.M)
    rendered = markdown.markdown(body, extensions=["extra", "sane_lists", "smarty", "toc"])

    def local_link(match: re.Match) -> str:
        href = match.group(2)
        if href.lower().endswith(".md"):
            target = Path(href).stem
            href = ("index.html" if target.lower() == "readme" else f"{target}.html")
        return f'{match.group(1)}="{html.escape(href, quote=True)}"'

    rendered = re.sub(r'(href|src)="([^"]+)"', local_link, rendered)
    return rendered


class IDParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.links: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if values.get("id"):
            self.ids.append(values["id"] or "")
        if values.get("href"):
            self.links.append(values["href"] or "")


def build_pdf(site_root: Path, entries: list[dict], output: Path, stamp: str) -> int:
    try:
        from reportlab.lib import colors
        from reportlab.lib.enums import TA_CENTER, TA_LEFT
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import mm
        from reportlab.platypus import (BaseDocTemplate, Frame, PageBreak, PageTemplate,
            Flowable, Paragraph, Preformatted, Spacer, Table, TableStyle, KeepTogether,
            CondPageBreak, LongTable)
        from reportlab.platypus.tableofcontents import TableOfContents
        from reportlab.graphics import renderPDF
        from pypdf import PdfReader
        from svglib.svglib import svg2rlg
    except ImportError as exc:
        fail(f"PDF dependencies are missing ({exc}); install requirements.txt")

    green = colors.HexColor("#2FAE85")
    ink = colors.HexColor("#18221F")
    muted = colors.HexColor("#60706A")
    pale = colors.HexColor("#F1F6F3")

    def pdf_text(value: str) -> str:
        # ReportLab's built-in Helvetica uses WinAnsi; normalize diagram glyphs
        # and Unicode dash variants so the exported book has no missing glyphs.
        for old, new in (("\u2010", "-"), ("\u2011", "-"), ("\u2012", "-"),
                         ("\u2013", "-"), ("\u2014", "-"), ("\u2212", "-"),
                         ("\u2192", "->"), ("\u2190", "<-"), ("\u2194", "<->"),
                         ("\u25ba", ">"), ("\u25bc", "v"), ("\u2500", "-"),
                         ("\u2502", "|"), ("\u251c", "+"), ("\u2514", "`"),
                         ("\u2022", "-"), ("\u00a0", " ")):
            value = value.replace(old, new)
        return value
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="CoverTitle", parent=styles["Title"], fontName="Helvetica-Bold",
        fontSize=30, leading=36, textColor=ink, alignment=TA_LEFT, spaceAfter=12))
    styles.add(ParagraphStyle(name="CoverSub", parent=styles["Normal"], fontSize=14, leading=20,
        textColor=muted, spaceAfter=10))
    styles.add(ParagraphStyle(name="ManualSection", parent=styles["Heading1"], fontSize=23,
        leading=28, textColor=ink, spaceBefore=8, spaceAfter=14, keepWithNext=True))
    styles.add(ParagraphStyle(name="ContentsTitle", parent=styles["ManualSection"]))
    styles.add(ParagraphStyle(name="ArticleTitle", parent=styles["Heading2"], fontSize=17,
        leading=22, textColor=ink, spaceBefore=2, spaceAfter=7, keepWithNext=True))
    styles.add(ParagraphStyle(name="DocH2", parent=styles["Heading2"], fontSize=15,
        leading=19, textColor=ink, spaceBefore=14, spaceAfter=6, keepWithNext=True))
    styles.add(ParagraphStyle(name="DocH3", parent=styles["Heading3"], fontSize=12,
        leading=16, textColor=ink, spaceBefore=10, spaceAfter=4, keepWithNext=True))
    styles.add(ParagraphStyle(name="DocBody", parent=styles["BodyText"], fontSize=9.4,
        leading=14, textColor=ink, spaceAfter=6, allowWidows=0, allowOrphans=0))
    styles.add(ParagraphStyle(name="DocBullet", parent=styles["DocBody"], leftIndent=12,
        firstLineIndent=-9, spaceAfter=4))
    styles.add(ParagraphStyle(name="DocCode", fontName="Courier", fontSize=7.6, leading=10,
        leftIndent=7, rightIndent=6, backColor=pale, borderColor=colors.HexColor("#DCE7E1"),
        borderWidth=0.5, borderPadding=7, spaceBefore=4, spaceAfter=8))
    styles.add(ParagraphStyle(name="DocCallout", parent=styles["DocBody"], backColor=pale,
        borderColor=green, borderWidth=0, borderPadding=8, leftIndent=7, rightIndent=7,
        spaceBefore=5, spaceAfter=9))
    styles.add(ParagraphStyle(name="DocCell", parent=styles["DocBody"], fontSize=8.1, leading=11,
        spaceAfter=1))
    styles.add(ParagraphStyle(name="DocCellHead", parent=styles["DocCell"], fontName="Helvetica-Bold",
        textColor=ink))
    styles.add(ParagraphStyle(name="Toc0", fontName="Helvetica-Bold", fontSize=11,
        leading=16, leftIndent=0, firstLineIndent=0, spaceBefore=5, textColor=ink))
    styles.add(ParagraphStyle(name="Toc1", fontSize=9, leading=12, leftIndent=15,
        firstLineIndent=0, textColor=muted))
    styles.add(ParagraphStyle(name="Toc2", fontSize=8, leading=10, leftIndent=30,
        firstLineIndent=0, textColor=muted))

    class ManualDoc(BaseDocTemplate):
        def __init__(self, filename: str):
            super().__init__(filename, pagesize=A4, leftMargin=19*mm, rightMargin=19*mm,
                topMargin=20*mm, bottomMargin=18*mm, title="SelvaraOS Complete Manual",
                author="SelvaraOS project documentation", subject="SelvaraOS documentation snapshot")
            frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height,
                          id="normal", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
            self.addPageTemplates(PageTemplate(id="manual", frames=[frame], onPage=self.decorate))
            self.current_slug = ""

        def decorate(self, canvas, doc):
            canvas.saveState()
            if doc.page == 1:
                canvas.setStrokeColor(green)
                canvas.setLineWidth(4)
                canvas.arc(A4[0]-67*mm, A4[1]-69*mm, A4[0]-15*mm, A4[1]-17*mm, 30, 285)
                canvas.setStrokeColor(colors.HexColor("#66C39E"))
                canvas.setLineWidth(3.2)
                canvas.arc(A4[0]-59*mm, A4[1]-61*mm, A4[0]-23*mm, A4[1]-25*mm, 60, 275)
                canvas.setStrokeColor(colors.HexColor("#A0DEC1"))
                canvas.setLineWidth(2.5)
                canvas.arc(A4[0]-51*mm, A4[1]-53*mm, A4[0]-31*mm, A4[1]-33*mm, 150, 280)
                canvas.setFillColor(green)
                canvas.circle(A4[0]-41*mm, A4[1]-43*mm, 3.2*mm, stroke=0, fill=1)
                canvas.setFillColor(muted)
                canvas.setFont("Helvetica-Bold", 8)
                canvas.drawString(self.leftMargin, A4[1]-17*mm, "SELVARAOS  /  TECHNICAL MANUAL")
            else:
                canvas.setStrokeColor(colors.HexColor("#DCE4E0"))
                canvas.line(self.leftMargin, 14*mm, A4[0]-self.rightMargin, 14*mm)
                canvas.setFont("Helvetica", 8)
                canvas.setFillColor(muted)
                canvas.drawString(self.leftMargin, 9.5*mm, "SelvaraOS - Documentation snapshot")
                canvas.drawRightString(A4[0]-self.rightMargin, 9.5*mm, f"{doc.page}")
            canvas.restoreState()

        def afterFlowable(self, flowable):
            if not isinstance(flowable, Paragraph):
                return
            style = flowable.style.name
            if style not in ("ManualSection", "ArticleTitle"):
                return
            title = flowable.getPlainText()
            if style == "ArticleTitle":
                key = getattr(flowable, "anchor_key", "")
                level, name = 1, title
            elif style == "ManualSection":
                key, level, name = "section-" + re.sub(r"\W+", "-", title.lower()), 0, title
            if key:
                try:
                    self.canv.bookmarkPage(key)
                    self.canv.addOutlineEntry(name, key, level=min(level, 2), closed=(level == 0))
                except (KeyError, ValueError):
                    pass
                self.notify("TOCEntry", (level, name, self.page, key))

    class LinkedArticleTitle(Paragraph):
        def __init__(self, text, style, key):
            super().__init__(text, style)
            self.anchor_key = key

    class SVGFlowable(Flowable):
        def __init__(self, drawing, max_width, max_height):
            super().__init__()
            self.drawing = drawing
            self.scale_factor = min(max_width / drawing.width, max_height / drawing.height)
            self.width = drawing.width * self.scale_factor
            self.height = drawing.height * self.scale_factor

        def wrap(self, avail_width, avail_height):
            return self.width, self.height

        def draw(self):
            self.canv.saveState()
            self.canv.scale(self.scale_factor, self.scale_factor)
            renderPDF.draw(self.drawing, self.canv, 0, 0)
            self.canv.restoreState()

    class ChapterTOC(TableOfContents):
        def __init__(self):
            super().__init__()
            self.levelStyles = [styles["Toc0"], styles["Toc1"], styles["Toc2"]]
            self.dotsMinLevel = 0
            self.tableStyle = TableStyle([
                ("VALIGN", (0,0), (-1,-1), "TOP"),
                ("LEFTPADDING", (0,0), (-1,-1), 0), ("RIGHTPADDING", (0,0), (-1,-1), 0),
            ])

    story = [Spacer(1, 38*mm), Paragraph("SelvaraOS", styles["CoverTitle"]),
        Paragraph("Complete Manual", styles["CoverTitle"]),
        Paragraph("A source-based guide to using SelvaraOS and understanding its project structure.", styles["CoverSub"]),
        Spacer(1, 7*mm), Paragraph(f"Documentation snapshot - {stamp}", styles["DocBody"]),
        Paragraph("Configured system context: SelvaraOS Canopy Beta 1, version 0.1.0~beta1, beta channel (branding.env). The reviewed working tree contained uncommitted changes; this label does not identify a released ISO.", styles["DocBody"]),
        Spacer(1, 4*mm), Paragraph("Status: the project README identifies Canopy Beta 1 as a beta; the release ledger marks the Beta 1 release candidate not ready. Guide content is not proof of verification.", styles["DocCallout"]),
        Paragraph("This manual and the website are built from the same Markdown articles. The imported user guides are snapshots of the project’s English guide set. Check the source checkout, tests and findings ledger for current implementation and evidence.", styles["DocBody"]),
        PageBreak(), Paragraph("Contents", styles["ContentsTitle"])]
    toc = ChapterTOC()
    story.extend([toc, PageBreak()])

    def para(text: str, style="DocBody", bullet_text=None) -> Paragraph:
        text = html.escape(pdf_text(text), quote=False)
        text = re.sub(r"`([^`]+)`", r'<font name="Courier">\1</font>', text)
        text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
        text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<i>\1</i>", text)
        text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)",
                      lambda m: f'<link href="{html.escape("#" + Path(m.group(2)).stem if m.group(2).endswith((".md", ".html")) else m.group(2), quote=True)}" color="#156F53"><u>{m.group(1)}</u></link>', text)
        return Paragraph(text, styles[style], bulletText=bullet_text)

    current_group = None
    for entry in entries:
        group = entry["group"]
        if group != current_group:
            if current_group is not None:
                story.append(PageBreak())
            story.append(Paragraph(html.escape(group), styles["ManualSection"]))
            current_group = group
        story.append(CondPageBreak(28*mm))
        title = LinkedArticleTitle(html.escape(pdf_text(entry["title"])), styles["ArticleTitle"], entry["slug"])
        story.extend([title, Paragraph(f"<font color='#60706A'>Document source: {html.escape(entry['source'])}. Testing and release readiness are tracked separately.</font>", styles["DocBody"])])
        body = clean_body(entry["body"])
        body = re.sub(r"^# .+$\n?", "", body, count=1, flags=re.M)
        lines = body.splitlines()
        i = 0
        paragraph_lines: list[str] = []
        def flush_paragraph():
            if paragraph_lines:
                story.append(para(" ".join(s.strip() for s in paragraph_lines)))
                paragraph_lines.clear()
        while i < len(lines):
            line = lines[i].rstrip()
            if not line.strip():
                flush_paragraph(); i += 1; continue
            if line.startswith("# "):
                flush_paragraph(); story.append(para(line[2:].strip(), "ArticleTitle")); i += 1; continue
            if line.startswith("## "):
                flush_paragraph(); story.append(para(line[3:].strip(), "DocH2")); i += 1; continue
            if line.startswith("### "):
                flush_paragraph(); story.append(para(line[4:].strip(), "DocH3")); i += 1; continue
            if line.startswith("```"):
                flush_paragraph(); code = []; i += 1
                while i < len(lines) and not lines[i].startswith("```"):
                    code.append(lines[i]); i += 1
                i += 1
                code_lines = [wrapped for line in (pdf_text(s) for s in code) for wrapped in (
                    textwrap.wrap(line, width=92, subsequent_indent="    ",
                        replace_whitespace=False, drop_whitespace=False) if len(line) > 92 else [line])]
                code_text = "\n".join(code_lines)
                # Keep ordinary examples intact instead of leaving a short
                # tail at the top of the following page. Long listings still
                # flow line by line when they exceed a complete page.
                code_height = len(code_lines) * styles["DocCode"].leading + 22
                code_block = Preformatted(code_text, styles["DocCode"], maxLineLength=93)
                frame_height = A4[1] - 38*mm
                if code_height <= frame_height:
                    # Keep the short introductory sentence with its example,
                    # so a page break does not strand a heading by itself.
                    if story and isinstance(story[-1], Paragraph):
                        lead = story[-1]
                        lead.wrap(A4[0] - 38*mm, frame_height)
                        if lead.height + code_height <= frame_height:
                            story.pop()
                            story.append(KeepTogether([lead, code_block]))
                        else:
                            story.append(CondPageBreak(code_height))
                            story.append(code_block)
                    else:
                        story.append(CondPageBreak(code_height))
                        story.append(code_block)
                else:
                    story.append(code_block)
                continue
            if line.startswith("{{screenshot:"):
                flush_paragraph(); story.append(para("Illustration placeholder in source guide; image not included.", "DocCallout")); i += 1; continue
            diagram = re.match(r"^!\[[^\]]*\]\(([^)]+\.svg)\)$", line)
            if diagram:
                flush_paragraph()
                svg_path = site_root / "documentation" / diagram.group(1)
                if not svg_path.is_file():
                    fail(f"{entry['path']}: diagram not found: {diagram.group(1)}")
                drawing = svg2rlg(str(svg_path))
                if drawing is None or not drawing.width or not drawing.height:
                    fail(f"{entry['path']}: diagram could not be read: {diagram.group(1)}")
                story.extend([Spacer(1,4), SVGFlowable(drawing, A4[0]-38*mm, 145*mm), Spacer(1,8)])
                i += 1; continue
            if line.startswith("|"):
                flush_paragraph(); rows=[]
                while i < len(lines) and lines[i].strip().startswith("|"):
                    cells=[c.strip() for c in lines[i].strip().strip("|").split("|")]
                    if not all(re.fullmatch(r"[-: ]+", c or " ") for c in cells):
                        rows.append(cells)
                    i += 1
                if rows:
                    width=max(len(row) for row in rows)
                    data=[]
                    for ri,row in enumerate(rows):
                        row=row+[""]*(width-len(row))
                        data.append([para(cell, "DocCellHead" if ri==0 else "DocCell") for cell in row])
                    table=LongTable(data, repeatRows=1, hAlign="LEFT",
                        colWidths=[(A4[0]-38*mm)/width]*width)
                    table.setStyle(TableStyle([
                        ("BACKGROUND", (0,0), (-1,0), pale), ("GRID", (0,0), (-1,-1), .35, colors.HexColor("#DCE4E0")),
                        ("VALIGN", (0,0), (-1,-1), "TOP"), ("LEFTPADDING", (0,0), (-1,-1), 5),
                        ("RIGHTPADDING", (0,0), (-1,-1), 5), ("TOPPADDING", (0,0), (-1,-1), 4),
                        ("BOTTOMPADDING", (0,0), (-1,-1), 4),
                    ]))
                    story.extend([Spacer(1,4), table, Spacer(1,6)])
                continue
            if line.startswith("> "):
                flush_paragraph(); story.append(para(line[2:].strip(), "DocCallout")); i += 1; continue
            if re.match(r"^\s*(?:[-*+] |\d+\. )", line):
                flush_paragraph()
                m=re.match(r"^\s*(?:([-*+])|(\d+)\.)\s+(.*)$", line)
                mark="-" if m.group(1) else f"{m.group(2)}."
                story.append(para(m.group(3), "DocBullet", bullet_text=mark)); i += 1; continue
            paragraph_lines.append(line); i += 1
        flush_paragraph()
        story.append(Spacer(1, 4*mm))

    doc = ManualDoc(str(output))
    doc.multiBuild(story, maxPasses=5)
    if not output.is_file() or output.stat().st_size < 5000:
        fail("PDF output is missing or unexpectedly small")
    reader = PdfReader(str(output))
    if len(reader.pages) < 10:
        fail(f"manual PDF unexpectedly short: {len(reader.pages)} pages")
    if "SelvaraOS Complete Manual" not in (reader.metadata.title or ""):
        fail("manual PDF title metadata is missing")
    toc_link_count = 0
    for toc_page in reader.pages[1:5]:
        for annotation_ref in toc_page.get("/Annots", []):
            annotation = annotation_ref.get_object()
            if annotation.get("/Subtype") == "/Link" and annotation.get("/Dest"):
                toc_link_count += 1
    if toc_link_count < len(entries):
        fail(f"PDF table of contents is not fully clickable ({toc_link_count}/{len(entries)} links)")
    return len(reader.pages)


def build_documentation(site_root: Path, output_root: Path, page_function, stamp: str) -> dict:
    content_dirs = [site_root / "documentation" / "content", site_root / "documentation" / "extra"]
    sources = sorted(p for directory in content_dirs for p in directory.glob("*.md"))
    if not sources:
        fail("no Markdown articles found")
    entries = []
    for path in sources:
        meta, body = frontmatter(path)
        title = meta["title"]
        if not body.startswith("# "):
            fail(f"{path}: visible body must start with an H1 title")
        entries.append({"path": path, "slug": slug(path), "title": title,
            "category": meta["category"], "group": GROUPS[meta["category"]],
            "keywords": keywords(meta), "source": meta.get("source", f"docs/guide/{path.name}"),
            "body": body})
    ids = [e["slug"] for e in entries]
    if len(ids) != len(set(ids)):
        fail("article IDs must be unique")
    entries.sort(key=lambda e: (GROUP_ORDER.index(e["category"]), e["title"].casefold()))
    by_id = {e["slug"]: e for e in entries}
    search_index = [{"id": e["slug"], "title": e["title"], "section": e["group"],
        "href": f"{e['slug']}.html", "keywords": e["keywords"],
        "text": re.sub(r"\s+", " ", re.sub(r"[`*_#>|]", "", clean_body(e["body"]))) }
        for e in entries]
    docs_out = output_root / "documentation"
    docs_out.mkdir(parents=True, exist_ok=True)
    diagram_sources = site_root / "documentation" / "assets"
    if diagram_sources.is_dir():
        shutil.copytree(diagram_sources, docs_out / "assets", dirs_exist_ok=True)

    group_nav = []
    for group_id in GROUP_ORDER:
        group_items = [e for e in entries if e["category"] == group_id]
        if group_items:
            group_nav.append((GROUPS[group_id], group_items))

    article_nav = "".join(f'<details class="docs-nav-group"><summary>{html.escape(label)} <span>{len(items)}</span></summary><ul>' +
        "".join(f'<li><a href="{e["slug"]}.html">{html.escape(e["title"])}</a></li>' for e in items) +
        "</ul></details>" for label, items in group_nav)
    search_box = '''<form class="docs-search" role="search" action="#">
<label for="docs-search-input">Search all documentation</label>
<input id="docs-search-input" type="search" autocomplete="off" aria-controls="docs-search-results" placeholder="Search topics, components, and guides">
<span class="search-hint">Press Ctrl+K or ⌘K to focus</span><ol id="docs-search-results" class="docs-search-results" aria-live="polite" hidden></ol>
</form>'''
    download = '<a class="btn btn-primary" href="selvaraos-complete-manual.pdf" download>Download the complete PDF manual</a>'
    topics = "".join(
        f'<section aria-labelledby="section-{i}"><h2 id="section-{i}">{html.escape(label)}</h2><ul>'
        + "".join(f'<li><a href="{entry["slug"]}.html">{html.escape(entry["title"])}</a></li>' for entry in items)
        + "</ul></section>"
        for i, (label, items) in enumerate(group_nav)
    )
    index_body = f'''<section class="wrap docs-home">
<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a><span aria-hidden="true">/</span><span aria-current="page">Documentation</span></nav>
<header class="docs-title">
<h1>SelvaraOS documentation</h1>
<p class="lead">Learn to use the Canopy desktop, troubleshoot a problem, or build SelvaraOS from source.</p>
<p class="fine">Canopy Beta 1 · {stamp} · {len(entries)} articles</p>
<div class="docs-download">{download}</div>
</header>
{search_box}
<div class="docs-layout"><aside class="docs-sidebar" aria-label="Documentation sections"><h2>Browse by section</h2>{article_nav}</aside>
<div class="docs-index-main">
<nav class="docs-card-grid docs-shortcuts" aria-label="Popular starting points">
<a class="docs-card" href="desktop.html"><strong>Using Canopy</strong><span>Taskbar, apps and desktop layouts</span></a>
<a class="docs-card" href="troubleshooting.html"><strong>Troubleshooting</strong><span>Find a fix or report an issue</span></a>
<a class="docs-card" href="development-and-build.html"><strong>Developer guide</strong><span>Source tree, builds and tests</span></a>
<a class="docs-card" href="release-status-and-evidence.html"><strong>Release status</strong><span>Build context and verification</span></a>
</nav>
<div class="docs-topics">{topics}</div>
</div></div></section>'''
    page_function("documentation/index.html", "SelvaraOS Documentation",
        "English SelvaraOS user and developer documentation with local search and a complete downloadable manual.", index_body,
        current="documentation/index.html")

    for pos, entry in enumerate(entries):
        rendered = render_markdown(entry["body"])
        # Ensure article links point to the generated HTML route, not source Markdown.
        parsed = IDParser(); parsed.feed(rendered)
        if len(parsed.ids) != len(set(parsed.ids)):
            fail(f"{entry['path']}: duplicate HTML heading IDs")
        for href in parsed.links:
            if href.startswith(("http://", "https://", "mailto:", "tel:")) or href.startswith("data:"):
                continue
            target = href.split("#",1)[0]
            if target and target not in ("index.html",) and not target.startswith("/"):
                target_slug = Path(target).stem
                if target_slug not in by_id:
                    fail(f"{entry['path']}: link target {href!r} has no article")
            if "#" in href and href.split("#",1)[1] and target:
                # The target page is generated below; anchors are checked after all pages exist.
                pass
        section_nav = ''.join(f'<a href="{html.escape(e["slug"])}.html"{" aria-current=\"page\"" if e["slug"] == entry["slug"] else ""}>{html.escape(e["title"])}</a>' for e in entries if e["category"] == entry["category"])
        prev_entry = entries[pos-1] if pos else None
        next_entry = entries[pos+1] if pos+1 < len(entries) else None
        pager = '<nav class="docs-pager" aria-label="Article navigation">'
        pager += f'<a rel="prev" href="{prev_entry["slug"]}.html"><span>Previous</span><strong>{html.escape(prev_entry["title"])}</strong></a>' if prev_entry else '<span></span>'
        pager += f'<a rel="next" href="{next_entry["slug"]}.html"><span>Next</span><strong>{html.escape(next_entry["title"])}</strong></a>' if next_entry else '<span></span>'
        pager += '</nav>'
        status = ('Project-status article, source checked for this edition.' if entry["category"] == "project-status" else
                  'Guide text is a documentation snapshot; it does not by itself establish that the behavior is verified or release-ready.')
        article_body = f'''<section class="wrap docs-article-wrap"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a><span aria-hidden="true">/</span><a href="index.html">Documentation</a><span aria-hidden="true">/</span><span aria-current="page">{html.escape(entry["title"])}</span></nav>
<div class="docs-layout"><aside class="docs-sidebar" aria-label="Documentation sections"><a class="docs-home-link" href="index.html">← All documentation</a><h2>{html.escape(entry["group"])}</h2><nav aria-label="Articles in this section">{section_nav}</nav><div class="docs-side-download">{download}</div></aside>
<article class="docs-article"><header class="docs-article-head"><p class="eyebrow">{html.escape(entry["group"])}</p><h1>{html.escape(entry["title"])}</h1><p class="fine">Source: <code>{html.escape(entry["source"])}</code></p><p class="docs-evidence">{status}</p></header><div class="prose docs-prose">{rendered}</div>{pager}</article></div></section>'''
        page_function(f"documentation/{entry['slug']}.html", f'{entry["title"]} · SelvaraOS Documentation',
            f'{entry["title"]}: SelvaraOS documentation.', article_body, current="documentation/index.html")

    js = '''(() => {
  const input = document.getElementById('docs-search-input');
  const form = input && input.closest('form');
  const results = document.getElementById('docs-search-results');
  if (!input || !results) return;
  let items = [];
  fetch('search-index.json').then(r => { if (!r.ok) throw new Error('index unavailable'); return r.json(); })
    .then(data => { items = data; search(); }).catch(() => { results.hidden = false; results.textContent = 'Search is temporarily unavailable.'; });
  const normal = s => s.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase();
  function search() {
    const query = normal(input.value.trim()); results.replaceChildren();
    if (!query) { results.hidden = true; return; }
    const terms = query.split(/\\s+/).filter(Boolean);
    const found = items.map(item => {
      const hay = normal([item.title, item.section, ...(item.keywords || []), item.text].join(' '));
      const matches = terms.every(term => hay.includes(term));
      const title = normal(item.title);
      return { item, matches, score: (title.includes(query) ? 10 : 0) + terms.filter(term => title.includes(term)).length };
    }).filter(row => row.matches).sort((a,b) => b.score-a.score || a.item.title.localeCompare(b.item.title)).slice(0,12);
    results.hidden = false;
    const frag = document.createDocumentFragment();
    found.forEach(({item}) => { const li=document.createElement('li'), a=document.createElement('a'), title=document.createElement('strong'), section=document.createElement('span');
      a.href=item.href; title.textContent=item.title; section.textContent=item.section; a.append(title,section); li.append(a); frag.append(li); });
    if (!found.length) { const li=document.createElement('li'); li.textContent='No matching articles. Try a broader search term.'; frag.append(li); }
    results.append(frag);
  }
  input.addEventListener('input', search);
  if (form) form.addEventListener('submit', event => { event.preventDefault(); const first = results.querySelector('a'); if (first) location.href = first.href; });
  document.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); input.focus(); input.select(); } if (event.key === 'Escape' && document.activeElement === input) { input.value=''; search(); input.blur(); } });
})();
'''
    js_path = output_root / "assets" / "documentation.js"
    js_path.write_text(js, encoding="utf-8")
    (docs_out / "search-index.json").write_text(json.dumps(search_index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Validate generated article IDs, every local article link and the navigation/search coverage.
    for entry in entries:
        file = docs_out / f"{entry['slug']}.html"
        content = file.read_text(encoding="utf-8")
        parser = IDParser(); parser.feed(content)
        if len(parser.ids) != len(set(parser.ids)):
            fail(f"{file.name}: duplicate IDs")
        for href in parser.links:
            if href.startswith(("http://", "https://", "mailto:", "tel:", "#")):
                if href.startswith("#") and href[1:] not in parser.ids:
                    fail(f"{file.name}: missing local anchor {href}")
                continue
            path_part, _, anchor = href.partition("#")
            if not path_part:
                continue
            if path_part.endswith(".html"):
                target_file = file.parent / path_part
                if not target_file.is_file():
                    fail(f"{file.name}: local link target not generated: {href}")
                if anchor:
                    target_parser=IDParser(); target_parser.feed(target_file.read_text(encoding="utf-8"))
                    if anchor not in target_parser.ids:
                        fail(f"{file.name}: target anchor missing: {href}")
    if {item["id"] for item in search_index} != set(by_id) or len(search_index) != len(entries):
        fail("search index does not cover every article exactly once")
    for entry in entries:
        if f'<a href="{entry["slug"]}.html">' not in article_nav and entry["slug"] != "index":
            fail(f"navigation is missing {entry['slug']}")

    pdf_path = docs_out / "selvaraos-complete-manual.pdf"
    pages = build_pdf(site_root, entries, pdf_path, stamp)
    return {"articles": len(entries), "pdf": pdf_path, "pages": pages, "bytes": pdf_path.stat().st_size}
