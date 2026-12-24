"""Derive the public notebook index from the expanded navigation."""
import re
from pathlib import Path
from urllib.parse import quote

from zensical_document_dates.dates import resolve_document_dates


def _entries(items):
    for item in items:
        if isinstance(item, str):
            yield Path(item).stem, item
        else:
            for title, value in item.items():
                if isinstance(value, list):
                    yield from _entries(value)
                else:
                    yield title, value


def notebook_index(nav, docs_dir: Path, topics):
    notes = []
    counts = {topic["path"]: 0 for topic in topics}
    for title, path in _entries(nav):
        section = path.split("/")[0]
        if section not in counts or not path.endswith(".md") or path.endswith("/index.md"):
            continue
        dates = resolve_document_dates(docs_dir, path, {})
        if not dates:
            continue
        counts[section] += 1
        notes.append({
            "title": re.sub(r"^\d+-\s*", "", title),
            "section": section,
            "url": quote(path[:-3]) + "/",
            "updated": dates.updated.strftime("%Y-%m-%d"),
        })
    notes.sort(key=lambda note: note["updated"], reverse=True)
    return {"notes": notes, "counts": counts}
