# SelvaraOS documentation source

## The shared source

The Markdown files in `content/` and `extra/` are the canonical article source for the website and the complete PDF manual. `build_docs.py` reads each article once, then generates its HTML page, search-index entry and PDF chapter. The generated website and PDF live under `_site/documentation/`; do not edit those generated files by hand.

The 34 English user guides in `content/` were imported from the Canopy source tree's `docs/guide/*.md` on 30 November 2026. Their article front matter records the upstream path, and the original guide text retains its operational instructions and cross-links. `extra/` contains the added source-based reference and developer chapters. When refreshing an imported guide, compare it with the current project source and re-check every implementation or status statement before updating this snapshot.

## Evidence labels

Guide articles are documentation snapshots, not verification records. The project-status chapters distinguish code presence, test evidence, VM evidence, physical-hardware evidence, provisional status, planned work and undocumented areas. Do not mark a whole product or package verified from a passing unit test or a package directory alone.

The edition currently describes the configured identity in the project source: SelvaraOS Canopy Beta 1, version `0.1.0~beta1`, channel `beta`. The source worktree used for research contained uncommitted changes. This identity does not prove that the exact source tree was built into a published image.

## Build

From the website repository root:

```bash
pip install -r requirements.txt
python build.py
```

The documentation build checks front matter, category IDs, unique article IDs, search coverage, section navigation, local article links and local heading anchors. It builds the PDF from the same article records and checks that the PDF is readable, has enough pages, contains title metadata, and exposes a clickable table of contents.

Other site checks confirm that image assets exist and have dimensions. The published documentation entry is `documentation/index.html`; its local PDF is `documentation/selvaraos-complete-manual.pdf`.

## Writing rules

- Write all public documentation in English.
- Keep one Markdown article per subject, with `title`, `category` and `keywords` in the YAML front matter.
- Add `source` when the article is based on a specific source file or specification.
- Link related articles using their Markdown filename, such as `[Network](wifi.md)`.
- Use fenced code blocks for commands and code; the PDF renderer formats them as monospaced blocks and wraps long lines.
- Include diagrams only when their boundaries and arrows are supported by the actual source tree. Store a shared diagram under `assets/` and reference it from the article so the website and PDF use the same diagram.
- Keep the note that separates documentation from test evidence. Update the version/status article only after checking the project README, branding, specifications and findings ledger.
