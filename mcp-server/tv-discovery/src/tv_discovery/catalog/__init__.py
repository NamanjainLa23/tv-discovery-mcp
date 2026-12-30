import json
import re
from collections import Counter
from pathlib import Path

import importlib
m = importlib.import_module("tv_discovery.main")

_DIR = Path(__file__).parent
_STOP = {"the", "a", "an", "to", "for", "with", "of", "and", "or", "in", "on", "me",
         "something", "good", "movie", "movies", "show", "shows", "watch"}
# lower = safer. Anything unknown is treated as strictest (3).
_RATING_RANK = {"G": 0, "TV-Y": 0, "TV-Y7": 0, "TV-G": 0, "PG": 1, "TV-PG": 1,
                "PG-13": 2, "TV-14": 2, "R": 3, "TV-MA": 3, "NC-17": 3}
_KID_GENRES = {"family", "kids"}

def _norm(t):
    # crude plural stemmer: "motorcycles" -> "motorcycle", "elections" -> "election"
    return t[:-1] if len(t) > 3 and t.endswith("s") and not t.endswith("ss") else t

def _toks(s):
    return {_norm(t) for t in re.findall(r"[a-z0-9]+", (s or "").lower()) if t not in _STOP}

def _rank(item):
    if item["age_rating"] in _RATING_RANK:
        return _RATING_RANK[item["age_rating"]]
    genres = {g.lower() for g in item["genres"]}
    if _KID_GENRES & genres:
        return 1
    if "animation" in genres:
        return 2
    return 3

class Catalog:
    def __init__(self):
        self.items = json.loads((_DIR / "catalog.json").read_text())
        self.by_id = {i["id"]: i for i in self.items}
        for i in self.items:  # precompute weighted token sets and safety rank
            i["_t"] = _toks(i["title"])
            i["_c"] = _toks(" ".join(i["cast"] + i["directors"]))
            i["_k"] = _toks(" ".join(i["keywords"]))
            i["_g"] = _toks(" ".join(i["genres"]))
            i["_d"] = _toks(i["description"])
            i["_r"] = _rank(i)

    def search(self, query="", *, genres=None, languages=None, type=None, max_runtime=None,
               max_age_rating=None, year_from=None, year_to=None, limit=20):
        q = _toks(query)
        want_genres = {g.lower() for g in genres} if genres else None
        max_rank = _RATING_RANK.get(max_age_rating, 3) if max_age_rating else None
        out = []
        for i in self.items:
            if type and i["type"].lower() != type.lower():
                continue
            if want_genres and not want_genres & {g.lower() for g in i["genres"]}:
                continue
            if languages and i["language"] not in languages:
                continue
            if max_runtime and i["runtime_minutes"] and i["runtime_minutes"] > max_runtime:
                continue
            if max_rank is not None and i["_r"] > max_rank:
                continue
            if year_from and (i["year"] or 0) < year_from:
                continue
            if year_to and (i["year"] or 9999) > year_to:
                continue
            score = (4 * len(q & i["_t"]) + 3 * len(q & i["_c"]) + 3 * len(q & i["_k"])
                     + 2 * len(q & i["_g"]) + len(q & i["_d"]))
            if q and score == 0:
                continue
            out.append((score + min(i["popularity"], 100) / 100, i))
        out.sort(key=lambda x: x[0], reverse=True)
        return [i for _, i in out[:limit]]

    def popular(self, limit=20, **kw):
        return self.search("", limit=limit, **kw)

    def facets(self):
        return {
            "total": len(self.items),
            "genres": Counter(g for i in self.items for g in i["genres"]).most_common(),
            "languages": Counter(i["language"] for i in self.items).most_common(),
            "age_ratings": sorted({i["age_rating"] for i in self.items if i["age_rating"]}),
            "top_keywords": Counter(k for i in self.items for k in i["keywords"]).most_common(60),
        }

    def to_hit(self, i):
        """Search-hit shape used by the tools and the TV app."""
        return {
            "id": i["id"], "title": i["title"], "type": i["type"],
            "score": round(i["popularity"], 1), "description": i["description"],
            "duration_seconds": (i["runtime_minutes"] or 0) * 60 or None,
            "release_date": i["release_date"], "year": i["year"], "genres": i["genres"],
            "language": i["language"], "age_rating": i["age_rating"],
            "keywords": i["keywords"][:10],
            "cast": [{"name": n} for n in i["cast"][:5]], "directors": i["directors"],
            "images": {"poster": i["poster"], "backdrop": i["backdrop"]},
        }

    def find_title(self, title):
        t = title.lower()
        return next((i for i in self.items if i["title"].lower() == t), None)


catalog = Catalog()