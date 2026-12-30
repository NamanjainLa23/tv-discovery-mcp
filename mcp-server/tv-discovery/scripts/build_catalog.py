import json, os, time, httpx

TOKEN = os.environ["TMDB_READ_ACCESS_TOKEN"]
B = "https://api.themoviedb.org/3"
IMG = "https://image.tmdb.org/t/p"
OUT = "src/tv_discovery/catalog/catalog.json"
TARGET = 2000

c = httpx.Client(timeout=20, headers={"Authorization": f"Bearer {TOKEN}"})
def get(path, **p):
    for attempt in range(4):
        r = c.get(f"{B}{path}", params=p)
        if r.status_code == 429:
            time.sleep(2 * (attempt + 1)); continue
        r.raise_for_status(); time.sleep(0.03); return r.json()
    raise RuntimeError(f"rate limited: {path}")

# 1) candidate (kind, tmdb_id) pairs
cands = {}
def add(kind, path, pages, **p):
    for pg in range(1, pages + 1):
        for r in get(path, page=pg, **p).get("results", []):
            cands.setdefault((kind, r["id"]), r)

def add_title(kind, title, year=None):
    p = {"query": title}
    if year:
        p["year" if kind == "movie" else "first_air_date_year"] = year
    res = get(f"/search/{kind}", **p).get("results", [])
    if res:
        cands.setdefault((kind, res[0]["id"]), res[0])
        print("matched", title, "->", res[0].get("title") or res[0].get("name"), res[0].get("release_date") or res[0].get("first_air_date"))
    else:
        print("NOT FOUND", title)

EXTRA_TITLES = [
    # Indian politics / elections
    ("movie", "Raajneeti", 2010), ("movie", "Nayak: The Real Hero", 2001), ("movie", "Sarkar", 2005),
    ("movie", "Sarkar Raj", 2008), ("movie", "The Accidental Prime Minister", 2019),
    ("movie", "Mudhalvan", 1999), ("movie", "Gulaal", 2009), ("movie", "Peepli Live", 2010),
    ("movie", "Yuva", 2004), ("movie", "Madam Chief Minister", 2021), ("movie", "An Insignificant Man", 2016),
    ("movie", "Thalaivii", 2021), ("movie", "Newton", 2017), ("movie", "Emergency", 2025),
    ("tv", "Maharani", 2021), ("tv", "Tandav", 2021), ("tv", "Delhi Crime", 2019),
    # Paris / France
    ("movie", "Midnight in Paris", 2011), ("movie", "Amélie", 2001), ("tv", "Emily in Paris", 2020),
    ("movie", "Before Sunset", 2004), ("movie", "Ratatouille", 2007), ("movie", "Anatomy of a Fall", 2023),
    # Basketball
    ("movie", "Space Jam", 1996), ("movie", "Coach Carter", 2005), ("tv", "The Last Dance", 2020),
    ("movie", "White Men Can't Jump", 1992), ("movie", "Hoosiers", 1986), ("movie", "He Got Game", 1998),
    ("movie", "Hustle", 2022), ("movie", "Uncle Drew", 2018), ("movie", "Space Jam: A New Legacy", 2021),
    # Motorcycles
    ("movie", "Easy Rider", 1969), ("movie", "The Motorcycle Diaries", 2004), ("movie", "Why We Ride", 2013),
    ("tv", "Long Way Round", 2004), ("movie", "Wild Hogs", 2007), ("movie", "The Wild One", 1953),
    ("movie", "Ghost Rider", 2007), ("tv", "Sons of Anarchy", 2008),
    # Kids / family
    ("movie", "Moana", 2016), ("movie", "Toy Story", 1995), ("movie", "Frozen", 2013),
    ("movie", "Encanto", 2021), ("movie", "Paddington", 2014), ("tv", "Bluey", 2018),
]
for kind, title, year in EXTRA_TITLES:
    add_title(kind, title, year)

# seeded themes for the demo test (resolve keyword ids by name)
THEMES = ["paris", "france", "basketball", "motorcycle", "motorcycle race",
          "road trip", "politics", "election", "indian politics", "politician", 
          "chief minister", "political thriller", "indian politician"]
for t in THEMES:
    for kw in get("/search/keyword", query=t)["results"][:2]:
        add("movie", "/discover/movie", 2, with_keywords=kw["id"], sort_by="popularity.desc")
        add("tv", "/discover/tv", 1, with_keywords=kw["id"], sort_by="popularity.desc")
# Indian + world languages
for lang in ["hi", "ta", "te", "ml", "fr", "ko", "ja", "es"]:
    add("movie", "/discover/movie", 5, with_original_language=lang, sort_by="popularity.desc")
    add("tv", "/discover/tv", 2, with_original_language=lang, sort_by="popularity.desc")
# kids / family / animation
add("movie", "/discover/movie", 8, with_genres="16|10751", sort_by="popularity.desc")
add("tv", "/discover/tv", 4, with_genres="16|10762|10751", sort_by="popularity.desc")
# broad popular
add("movie", "/discover/movie", 40, sort_by="popularity.desc")
add("tv", "/discover/tv", 20, sort_by="popularity.desc")

# 2) details -> normalized records
def us_rating(kind, d):
    if kind == "movie":
        for c_ in d.get("release_dates", {}).get("results", []):
            if c_["iso_3166_1"] == "US":
                for r in c_["release_dates"]:
                    if r.get("certification"): return r["certification"]
    else:
        for r in d.get("content_ratings", {}).get("results", []):
            if r["iso_3166_1"] == "US": return r["rating"]
    return None

items = []
for n, (kind, tid) in enumerate(list(cands)[: TARGET + 300]):
    if n % 100 == 0: print(f"{n} processed, {len(items)} kept", flush=True)

print(len(cands), "candidates")

for (kind, tid) in list(cands)[: TARGET + 300]:
    try:
        d = get(f"/{kind}/{tid}", append_to_response="credits,keywords,release_dates,content_ratings")
    except Exception:
        continue
    if not d.get("overview") or not d.get("poster_path"): continue
    kws = d.get("keywords", {}).get("keywords") or d.get("keywords", {}).get("results", [])
    date = d.get("release_date") or d.get("first_air_date") or ""
    items.append({
        "id": f"tmdb-{'movie' if kind=='movie' else 'series'}-{tid}",
        "title": d.get("title") or d.get("name"),
        "type": "Movie" if kind == "movie" else "Series",
        "release_date": date, "year": int(date[:4]) if date[:4].isdigit() else None,
        "genres": [g["name"] for g in d.get("genres", [])],
        "language": d.get("original_language"),
        "runtime_minutes": d.get("runtime") or (d.get("episode_run_time") or [None])[0],
        "age_rating": us_rating(kind, d),
        "cast": [p["name"] for p in d["credits"]["cast"][:6]],
        "directors": [p["name"] for p in d["credits"]["crew"] if p["job"] == "Director"][:2],
        "description": d["overview"],
        "keywords": [k["name"] for k in kws][:25],
        "poster": f"{IMG}/w342{d['poster_path']}",
        "backdrop": f"{IMG}/w1280{d['backdrop_path']}" if d.get("backdrop_path") else None,
        "popularity": d.get("popularity", 0),
    })
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(items[:TARGET], open(OUT, "w"), indent=1, ensure_ascii=False)
print(len(items), "titles written")