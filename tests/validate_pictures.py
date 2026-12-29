#!/usr/bin/env python3
"""Check the self-contained, rights-documented image bank against the audited questions."""
from collections import Counter
import hashlib
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
bank = json.loads((root / "data/questions.json").read_text())
questions = {q["id"]: q for rows in bank.values() for q in rows}
script = (root / "data/pictures.js").read_text()
pictures = json.loads(script.split("window.TRIVIA_PICTURES = ", 1)[1].strip().rstrip(";"))
manifest = json.loads((root / "data/pictures/manifest.json").read_text())["images"]
entries = {r["question_id"]: r for r in manifest}
assert len(entries) == len(manifest) == len(pictures)
assert set(entries) == set(pictures)
assert len(pictures) >= 60
total = 0
counts = Counter()
hashes = set()
for id, image in pictures.items():
    q, entry = questions[id], entries[id]
    assert entry["wikidata"] == q["src"]
    assert entry["image_claim"].lower().startswith(q["src"].lower() + "$")
    assert entry["answer"] == q["o"][q["a"]]
    license = entry["license"]
    assert license == "Public domain" or license.startswith(("CC BY ", "CC BY-SA ", "CC0"))
    if q["topic"] == "cuadro":
        assert license == "Public domain" and entry["copyrighted"] == "False"
        assert entry["creators"] and all(c["death_year"] <= 1945 and c["source_url"].startswith("https://www.wikidata.org/wiki/") for c in entry["creators"])
    assert image["type"] == "image"
    assert image["sourceUrl"].startswith("https://commons.wikimedia.org/wiki/")
    assert image["licenseUrl"].startswith("https://creativecommons.org/")
    assert image["credit"] and license in image["credit"]
    assert image["src"] == entry["local"] == "data/pictures/" + id + ".jpg"
    path = root / image["src"]
    data = path.read_bytes()
    assert len(data) == entry["bytes"] and len(data) < 280_000
    digest = hashlib.sha256(data).hexdigest()
    assert digest not in hashes, f"Duplicate image pixels/file: {id}"
    hashes.add(digest)
    with Image.open(path) as im:
        assert im.format == "JPEG" and im.mode == "RGB"
        assert 150 <= min(im.size) and max(im.size) <= 720
        assert im.size == (image["width"], image["height"]) == (entry["width"], entry["height"])
        assert not im.getexif(), f"Unexpected embedded metadata: {id}"
        im.verify()
    counts[q["topic"]] += 1
    total += len(data)
files = {p.name for p in (root / "data/pictures").glob("*.jpg")}
assert files == {Path(image["src"]).name for image in pictures.values()}
print("OK:", len(pictures), "rights-checked inline images", dict(counts), "bytes:", total)
