#!/usr/bin/env python3
"""Check the shape and integrity of the curated supplemental bank."""
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = ("geo", "his", "art", "sci", "ent", "dep")
base = json.loads((ROOT / "data/questions.json").read_text(encoding="utf-8"))
extra = json.loads((ROOT / "data/extra-questions.json").read_text(encoding="utf-8"))
script = (ROOT / "data/extra-questions.js").read_text(encoding="utf-8").strip()
assert script.startswith("window.TRIVIA_EXTRA = ") and script.endswith(";")
assert json.loads(script[len("window.TRIVIA_EXTRA = "):-1]) == extra
assert tuple(extra) == CATEGORIES

def normalize(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]", "", text.casefold())

ids = {q["id"] for rows in base.values() for q in rows}
prompts = {normalize(q["q"]) for rows in base.values() for q in rows}
year_prompt = re.compile(r"¿\s*(?:en qué año|qué año|cuándo (?:nació|murió|se estrenó|se fundó))", re.I)
year_list = re.compile(r"^(?:\d{3,4}|\d{3,4}\s*(?:a\.?\s*C\.?|d\.?\s*C\.?))$")
sources = Counter()
for cat, rows in extra.items():
    assert rows, cat
    for q in rows:
        assert set(q) == {"id", "q", "o", "a", "src", "topic", "pop", "sourceUrl"}, q
        assert q["id"].startswith("extra-" + cat + "-") and q["id"] not in ids, q
        ids.add(q["id"])
        normalized = normalize(q["q"])
        assert normalized and normalized not in prompts, q
        prompts.add(normalized)
        assert not year_prompt.search(q["q"]), q
        assert len(q["o"]) == 4 and len({normalize(o) for o in q["o"]}) == 4, q
        assert all(isinstance(o, str) and o.strip() for o in q["o"]), q
        # Numeric scores/distances are not dates (e.g. maximum 300 in bowling).
        assert not (re.search(r"\bcu[aá]ndo\b", q["q"], re.I) and all(year_list.fullmatch(o.strip()) for o in q["o"])), q
        assert isinstance(q["a"], int) and 0 <= q["a"] < 4, q
        assert isinstance(q["topic"], str) and q["topic"], q
        assert isinstance(q["pop"], int) and q["pop"] >= 0, q
        url = urlparse(q["sourceUrl"])
        assert url.scheme == "https" and url.netloc and url.path, q
        sources[url.netloc] += 1
        assert q["src"], q

assert len(extra["his"]) >= 100
assert sum(map(len, extra.values())) >= 180
print("Supplemental questions:", {cat: len(rows) for cat, rows in extra.items()})
print("Total:", sum(map(len, extra.values())))
print("Institutional sources:", dict(sources))
