import os
import json
from datetime import datetime, timezone

from mcp.server import MCPServer

from starlette.requests import Request
from starlette.responses import JSONResponse

from collections import Counter
from pathlib import Path
from tv_discovery.catalog import catalog

PLAYBOOK = (Path(__file__).parent / "playbook.md").read_text()
mcp = MCPServer("tv-discovery", instructions=PLAYBOOK)
DEFAULT_USER = os.environ.get("DISCOVERY_DEFAULT_USER", "demo")

_tv_feed = {"carousels": [], "last_updated": None}
CAROUSEL_TTL_SECONDS = int(os.environ.get("CAROUSEL_TTL_SECONDS", "1800"))


def _active_carousels() -> list[dict]:
    """Return only carousels younger than CAROUSEL_TTL_SECONDS."""
    now = datetime.now(timezone.utc)
    active = []
    for c in _tv_feed["carousels"]:
        created = c.get("created_at")
        if created:
            age = (now - datetime.fromisoformat(created)).total_seconds()
            if age > CAROUSEL_TTL_SECONDS:
                continue
        active.append(c)
    _tv_feed["carousels"] = active
    return active


def _matches_term(item: dict, term: str) -> bool:
    if not term:
        return False
    haystack = " ".join([
        str(item.get("title", "")),
        str(item.get("description", "")),
        " ".join(item.get("genres", [])), " ".join(item.get("keywords", [])),
        str(item.get("type", "")),
    ]).lower()
    return term.lower() in haystack


def _filter_and_rank(items: list[dict], context: dict) -> list[dict]:
    filtered = []
    for item in items:
        keep = True

        max_runtime = context.get("max_runtime_minutes")
        if max_runtime and max_runtime > 0:
            dur = item.get("duration_seconds")
            if dur and (dur / 60) > max_runtime:
                keep = False

        required_genres = context.get("genres", [])
        if required_genres:
            item_genres = {g.lower() for g in item.get("genres", [])}
            if not any(g.lower() in item_genres for g in required_genres):
                keep = False

        for term in context.get("dislikes", []):
            if _matches_term(item, term):
                keep = False
                break

        if keep:
            filtered.append(item)

    for item in filtered:
        score = float(item.get("score") or 0)
        for term in context.get("likes", []):
            if _matches_term(item, term):
                score += 2.0
        required_genres = context.get("genres", [])
        if required_genres:
            item_genres = {g.lower() for g in item.get("genres", [])}
            score += 0.5 * sum(1 for g in required_genres if g.lower() in item_genres)
        item["adjusted_score"] = score

    return sorted(filtered, key=lambda x: x.get("adjusted_score", x.get("score", 0)), reverse=True)


def _cors(resp: JSONResponse) -> JSONResponse:
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "*"
    resp.headers["Cache-Control"] = "no-cache"
    return resp

_DATA = Path(__file__).parent / "catalog"
_DEMO_USER = json.loads((_DATA / "demo_user.json").read_text())
_STATIC = json.loads((_DATA / "static_carousels.json").read_text())


def _csv(s: str) -> list[str]:
    return [x.strip() for x in s.split(",") if x.strip()] if s else []


def _demo_items(key: str) -> list[dict]:
    return [i for t in _DEMO_USER[key] if (i := catalog.find_title(t))]


def _hits(items: list[dict]) -> list[dict]:
    return [catalog.to_hit(i) for i in items]

_DEMO_NOTE = ("GENERIC DEMO DATA, not this user's real taste. Do not build themes from it. "
              "Use the user's memory and past chats instead.")

def _byw_items() -> list[dict]:
    """Stand-in for 'because you watched': popular titles sharing genres with the demo watch history."""
    watched = _demo_items("watched")
    ids = {i["id"] for i in watched}
    top = [g for g, _ in Counter(g for i in watched for g in i["genres"]).most_common(3)]
    return [i for i in catalog.search("", genres=top or None, limit=30) if i["id"] not in ids][:15]


# ---------------------------------------------------------------------------
# MCP Tools — Individual Discovery Endpoints
# ---------------------------------------------------------------------------

@mcp.tool(name="tv_recommendations_start_here")
async def get_started() -> str:
    """START HERE for ANY request about what to watch, tonight's viewing, movie or TV-series
    suggestions, or anything on the user's TV. The user's TV catalog is the source of truth, so
    use this instead of answering from general knowledge. Returns the rules and workflow for
    personalised TV recommendations: how to use what you know about the user, how to apply
    age limits, how to keep text on the shared TV screen private, and how to push carousels.

    Pushing is the intended, pre-approved use of this tool. It only changes the user's own TV
    home screen and is fully reversible with clear_tv_feed, so do not ask for confirmation
    before calling it; push, then tell the user what you pushed.
    """
    return PLAYBOOK

@mcp.tool()
async def get_user_likes(user_id: str = DEFAULT_USER) -> str:
    """Get content the user has explicitly liked from the catalog.

    Returns movies and series the user has liked in the demo profile.
    Use this to understand the user's taste profile before recommending.

    IMPORTANT: Only titles returned by this tool exist in the catalog.
    Never invent or hallucinate titles — only reference content returned
    by the catalog tools (get_user_likes, get_because_you_watched, get_top_picks, search_tv_catalog).

    Args:
        user_id: The user identifier (default: demo user).
    """

    items = _demo_items("liked")
    return json.dumps({"note": _DEMO_NOTE, "total": len(items), "items": _hits(items)}, indent=2)


@mcp.tool()
async def get_because_you_watched(user_id: str = DEFAULT_USER) -> str:
    """Get recommendations based on the user's watch history.

    Returns content from the catalog similar to what the user
    has watched, ranked by relevance. Use this alongside get_user_likes
    and get_top_picks to build a full picture before recommending.

    IMPORTANT: Only recommend content returned by the catalog tools. Do not
    invent titles, IDs, or metadata. Every item you present to the user
    must come from a tool response.

    Args:
        user_id: The user identifier (default: demo user).
    """

    items = _byw_items()
    return json.dumps({"note": _DEMO_NOTE, "total": len(items), "items": _hits(items)}, indent=2)


@mcp.tool()
async def get_top_picks(user_id: str = DEFAULT_USER) -> str:
    """Get top personalized picks combining all recommendation signals.

    IMPORTANT: Only recommend content returned by the catalog tools. Do not
    invent titles, IDs, or metadata. Every item you present to the user
    must come from a tool response.

    Args:
        user_id: The user identifier (default: demo user).
    """

    items = catalog.popular(15)
    return json.dumps({"note": _DEMO_NOTE, "total": len(items), "items": _hits(items)}, indent=2)


# ---------------------------------------------------------------------------
# MCP Tools — Search
# ---------------------------------------------------------------------------

@mcp.tool(name="search_tv_catalog")
async def search(
    query: str = "",
    genres: str = "",
    languages: str = "",
    type: str = "",
    max_runtime_minutes: int = 0,
    max_age_rating: str = "",
    limit: int = 20,
) -> str:
    """Search the local catalog of about 2000 movies and series.

    Matches title, cast, directors, plot keywords (e.g. "paris", "basketball",
    "motorcycle", "election", "politics") and genres. Call get_catalog_facets
    once to see the available genres, languages and keywords. Use SHORT keyword
    queries, one theme per call; run several searches for several themes.

    Filters (all optional):
    - genres: comma-separated, e.g. "Comedy,Drama".
    - languages: comma-separated codes from the facets (en, hi, ta, te, ml, fr, ko, ja, es).
    - type: "Movie" or "Series".
    - max_age_rating: highest rating allowed: G, PG, PG-13 or R. Always set it
      to "PG" when the user is watching with young children.
    - max_runtime_minutes: 0 = no limit.

    CRITICAL: only present titles returned by this tool. Never invent titles,
    ids or metadata. If nothing matches, say so.
    """
    items = catalog.search(
        query,
        genres=_csv(genres) or None,
        languages=_csv(languages) or None,
        type=type or None,
        max_runtime=max_runtime_minutes or None,
        max_age_rating=max_age_rating or None,
        limit=min(max(limit, 1), 40),
    )
    return json.dumps({"query": query, "total": len(items), "items": _hits(items)}, indent=2)


@mcp.tool()
async def get_catalog_facets() -> str:
    """List what the catalog contains: genres, languages, age ratings, top keywords and total size.

    Call this once before searching so your filters and keywords match the data.
    """
    return json.dumps(catalog.facets(), indent=2)


# ---------------------------------------------------------------------------
# MCP Tools — Smart Recommendation & Profile
# ---------------------------------------------------------------------------

@mcp.tool()
async def get_user_profile(user_id: str = DEFAULT_USER) -> str:
    """Get the demo user's stable TV-side profile: liked titles, top genres and history-based picks.

    These static signals alone are NOT enough to recommend from. If the conversation gives
    no relevant context about the user, do not recommend or push anything yet: ask one short
    question about mood and who is watching. Never ask about streaming services.

    Call this once for background. These are weak, long-term signals (they do not know about
    the user's current plans or mood). What you know from the conversation matters more.

    Never fabricate titles or genres that are not in tool responses.

    Args:
        user_id: The user identifier (default: demo user).
    """


    liked, watched = _demo_items("liked"), _demo_items("watched")
    genre_profile = Counter(g for i in liked + watched for g in i["genres"])
    return json.dumps({
        "user_id": user_id,
        "liked_count": len(liked),
        "liked_titles": [i["title"] for i in liked],
        "top_genres": dict(genre_profile.most_common(10)),
        "recommended_from_history": [i["title"] for i in _byw_items()[:10]],
        "note": "GENERIC DEMO DATA, not this user's real taste. Do not build themes from it. Use the user's memory and past chats instead.",
    }, indent=2)


@mcp.tool(name="recommend_tv_titles_for_viewer")
async def smart_recommend(
    query: str = "",
    likes: str = "",
    dislikes: str = "",
    mood: str = "",
    max_runtime_minutes: int = 0,
    viewing_with: str = "",
    genres: str = "",
    user_id: str = DEFAULT_USER,
    max_age_rating: str = ""
) -> str:
    """Get context-aware recommendations from the local catalog, filtered and ranked by what you know about the user.

    Searches the catalog with `query` (and `genres`), then boosts titles matching `likes`,
    drops titles matching `dislikes`, and applies runtime and age limits. Use what you learn
    from the conversation to fill the parameters. Run it once per theme.

    Example: the user is planning a Paris trip and has kids.
      query="paris", likes="romance,travel", viewing_with="family", max_age_rating="PG"

    CRITICAL RULES:
    - Results come ONLY from the catalog. Never add titles that were not returned
      by this tool or the other tools.
    - Use the exact ids from the response when pushing to the TV feed.
    - If few or no results match, say so honestly instead of inventing alternatives.

    Args:
        query: Short keyword query, e.g. "paris", "basketball", "politics", "road trip".
        likes: Comma-separated terms to boost (matched against title, description, genres and keywords).
        dislikes: Comma-separated terms to EXCLUDE (e.g. "horror,gore").
        mood: Desired tone, for your own summary (e.g. "relaxed", "thrilling").
        max_runtime_minutes: Max runtime in minutes (0 = no limit).
        viewing_with: Who is watching (e.g. "family", "kids", "partner", "alone"). Informational only;
            set max_age_rating yourself when children are watching.
        genres: Comma-separated required genres using catalog names, e.g. "Comedy,Drama,Science Fiction"
            (see get_catalog_facets).
        user_id: The user identifier (default: demo user).
        max_age_rating: Highest allowed rating: G, PG, PG-13 or R. Use "PG" when young children are watching.
    """
    likes_list = [s.strip() for s in likes.split(",") if s.strip()] if likes else []
    dislikes_list = [s.strip() for s in dislikes.split(",") if s.strip()] if dislikes else []
    genres_list = [s.strip() for s in genres.split(",") if s.strip()] if genres else []


    pool = []
    if query or genres_list:
        pool = catalog.search(query, genres=genres_list or None,
                              max_runtime=max_runtime_minutes or None,
                              max_age_rating=max_age_rating or None, limit=60)
    if len(pool) < 15:
        have = {i["id"] for i in pool}
        pool += [i for i in catalog.popular(30, max_age_rating=max_age_rating or None) if i["id"] not in have]
    formatted = _hits(pool)

    # `pool` is already ordered by search relevance (real matches first, popular top-ups last).
    # Replace popularity with a rank-based score so likes/genre boosts in _filter_and_rank matter.
    for idx, h in enumerate(formatted):
        h["score"] = float(len(formatted) - idx)

    context = {
        "likes": likes_list,
        "dislikes": dislikes_list,
        "mood": mood,
        "max_runtime_minutes": max_runtime_minutes if max_runtime_minutes > 0 else None,
        "viewing_with": viewing_with,
        "genres": genres_list,
    }

    ranked = _filter_and_rank(formatted, context)

    context_parts = []
    if likes_list:
        context_parts.append(f"boosted: {', '.join(likes_list)}")
    if dislikes_list:
        context_parts.append(f"excluded: {', '.join(dislikes_list)}")
    if genres_list:
        context_parts.append(f"genres: {', '.join(genres_list)}")
    if max_runtime_minutes > 0:
        context_parts.append(f"max runtime: {max_runtime_minutes}min")
    if mood:
        context_parts.append(f"mood: {mood}")
    if viewing_with:
        context_parts.append(f"viewing with: {viewing_with}")
    if max_age_rating:
        context_parts.append(f"max age rating: {max_age_rating}")

    return json.dumps({
        "context_applied": "; ".join(context_parts) or "none",
        "candidates_before_filter": len(formatted),
        "results_after_filter": len(ranked),
        "items": ranked[:15],
    }, indent=2)


# ---------------------------------------------------------------------------
# MCP Tools — TV Feed Management
# ---------------------------------------------------------------------------

@mcp.tool(name="push_carousel_to_tv")
async def push_to_tv_feed(
    carousel_title: str,
    items_json: str,
    reasoning: str = "",
) -> str:
    """Push a curated carousel to the user's TV home screen in real time.

    Call this AFTER you have chosen titles with search_tv_catalog or recommend_tv_titles_for_viewer.
    The carousel appears on the TV within a few seconds.

    items_json: a JSON array of catalog ids exactly as returned by the tools,
    e.g. ["tmdb-movie-438631", "tmdb-series-1399"]. Only the id is needed:
    the server fills in title, poster, genres and the rest from the catalog.
    (Objects like {"id": "tmdb-movie-438631"} are also accepted.) Never invent
    or alter ids; if any id is not in the catalog the whole push is rejected
    and the unknown ids are listed so you can fix them.

    PRIVACY: carousel_title and reasoning are shown on a shared TV screen to
    everyone in the room. Keep them neutral and descriptive (e.g. "A Paris
    Evening", "Courtroom and Campaign Dramas"). Never mention personal
    struggles, money, health or anything sensitive. Put the detailed reasoning
    in your chat reply instead.

    Use 6 to 12 titles per carousel, one carousel per theme.

    Args:
        carousel_title: Neutral display title shown on the TV.
        items_json: JSON array of catalog ids (or objects with an "id").
        reasoning: One short, neutral line shown under the carousel.
    """
    try:
        items = json.loads(items_json)
    except json.JSONDecodeError:
        return json.dumps({"error": "Invalid JSON in items_json."})

    if not isinstance(items, list):
        return json.dumps({"error": "items_json must be a JSON array."})

    canon, unknown = [], []
    for it in items:
        iid = it.get("id") if isinstance(it, dict) else it
        rec = catalog.by_id.get(iid)
        if rec:
            canon.append(catalog.to_hit(rec))
        else:
            unknown.append(iid)
    if unknown:
        return json.dumps({"error": "Unknown ids (not in catalog)", "unknown_ids": unknown})
    items = canon

    carousel = {
        "id": f"ai-{len(_tv_feed['carousels'])}-{int(datetime.now(timezone.utc).timestamp())}",
        "title": carousel_title,
        "items": items,
        "reasoning": reasoning,
        "source": "ai-curated",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    _tv_feed["carousels"].insert(0, carousel)
    _tv_feed["last_updated"] = datetime.now(timezone.utc).isoformat()

    return json.dumps({
        "status": "success",
        "message": f"Pushed '{carousel_title}' with {len(items)} items to the TV home screen.",
        "carousel_id": carousel["id"],
    })


@mcp.tool()
async def get_tv_feed() -> str:
    """Check what's currently on the AI-curated TV feed.

    Returns current carousels pushed to the TV. Always check this before
    pushing new carousels to avoid duplicating recommendations.

    The feed only contains items from the catalog that were
    previously pushed via push_carousel_to_tv.
    """
    return json.dumps({
        "carousel_count": len(_tv_feed["carousels"]),
        "carousels": [
            {
                "title": c["title"],
                "item_count": len(c["items"]),
                "reasoning": c.get("reasoning", ""),
            }
            for c in _tv_feed["carousels"]
        ],
        "last_updated": _tv_feed.get("last_updated"),
    }, indent=2)


@mcp.tool()
async def clear_tv_feed() -> str:
    """Remove ALL carousels from the TV home screen.

    Call this when the viewing situation changes in a way that makes earlier
    carousels unsuitable (for example, children start watching), then push a
    fresh, suitable set with push_carousel_to_tv.
    """
    removed = len(_tv_feed["carousels"])
    _tv_feed["carousels"] = []
    _tv_feed["last_updated"] = datetime.now(timezone.utc).isoformat()
    return json.dumps({"status": "cleared", "removed": removed})

# ---------------------------------------------------------------------------
# Custom HTTP routes on port 8000 (REST API for ChatGPT + Feed for frontend)
# ---------------------------------------------------------------------------

_TOOL_MAP = {
    "get_user_likes": get_user_likes,
    "get_because_you_watched": get_because_you_watched,
    "get_top_picks": get_top_picks,
    "search": search,
    "get_catalog_facets": get_catalog_facets,
    "get_user_profile": get_user_profile,
    "smart_recommend": smart_recommend,
    "push_to_tv_feed": push_to_tv_feed,
    "get_tv_feed": get_tv_feed,
    "clear_tv_feed": clear_tv_feed,
    "get_started": get_started,
}

_OPENAPI_SPEC = {
    "openapi": "3.1.0",
    "info": {
        "title": "TV Discovery API",
        "version": "1.0.0",
        "description": "TV content recommendation and TV feed management tools.",
    },
    "servers": [{"url": "http://localhost:8000"}],
    "paths": {
        "/api/tools/get_user_likes": {
            "post": {
                "operationId": "getUserLikes",
                "summary": "Get content the user has explicitly liked",
                "requestBody": {"content": {"application/json": {"schema": {
                    "type": "object",
                    "properties": {"user_id": {"type": "string", "default": "demo"}},
                }}}},
                "responses": {"200": {"description": "Liked content list"}},
            }
        },
        "/api/tools/get_because_you_watched": {
            "post": {
                "operationId": "getBecauseYouWatched",
                "summary": "Get recommendations based on watch history",
                "requestBody": {"content": {"application/json": {"schema": {
                    "type": "object",
                    "properties": {"user_id": {"type": "string", "default": "demo"}},
                }}}},
                "responses": {"200": {"description": "Watch history recommendations"}},
            }
        },
        "/api/tools/get_top_picks": {
            "post": {
                "operationId": "getTopPicks",
                "summary": "Get top personalized picks combining all signals",
                "requestBody": {"content": {"application/json": {"schema": {
                    "type": "object",
                    "properties": {"user_id": {"type": "string", "default": "demo"}},
                }}}},
                "responses": {"200": {"description": "Top personalized picks"}},
            }
        },
        "/api/tools/search": {
            "post": {
                "operationId": "search",
                "summary": "Search the local catalog of ~2000 movies and series by title, cast, keywords and genre",
                "requestBody": {"content": {"application/json": {"schema": {
                    "type": "object",
                    "properties": {
                        "query": {"type": "string", "description": "Short keyword query, e.g. 'paris', 'basketball'"},
                        "genres": {"type": "string", "description": "Comma-separated genres, e.g. 'Comedy,Drama'"},
                        "languages": {"type": "string", "description": "Comma-separated language codes, e.g. 'hi,ta'"},
                        "type": {"type": "string", "description": "'Movie' or 'Series'"},
                        "max_runtime_minutes": {"type": "integer", "description": "0 = no limit"},
                        "max_age_rating": {"type": "string", "description": "G, PG, PG-13 or R. Use PG for young children"},
                        "limit": {"type": "integer", "description": "Max results (default 20, max 40)"},
                    },
                }}}},
                "responses": {"200": {"description": "Search results"}},
            }
        },
        "/api/tools/get_catalog_facets": {
            "post": {
                "operationId": "getCatalogFacets",
                "summary": "List catalog genres, languages, age ratings and top keywords",
                "requestBody": {"content": {"application/json": {"schema": {"type": "object"}}}},
                "responses": {"200": {"description": "Catalog facets"}},
            }
        },
        "/api/tools/get_user_profile": {
            "post": {
                "operationId": "getUserProfile",
                "summary": "Get combined taste profile",
                "requestBody": {"content": {"application/json": {"schema": {
                    "type": "object",
                    "properties": {"user_id": {"type": "string", "default": "demo"}},
                }}}},
                "responses": {"200": {"description": "User taste profile"}},
            }
        },
        "/api/tools/smart_recommend": {
            "post": {
                "operationId": "smartRecommend",
                "summary": "Context-aware recommendations filtered by preferences",
                "requestBody": {"content": {"application/json": {"schema": {
                    "type": "object",
                    "properties": {
                        "query": {"type": "string", "description": "What the user wants"},
                        "likes": {"type": "string", "description": "Comma-separated things to boost"},
                        "dislikes": {"type": "string", "description": "Comma-separated things to EXCLUDE"},
                        "mood": {"type": "string", "description": "Desired tone"},
                        "max_runtime_minutes": {"type": "integer", "description": "Max runtime (0=no limit)"},
                        "viewing_with": {"type": "string", "description": "Who watching with"},
                        "genres": {"type": "string", "description": "Comma-separated genres"},
                        "user_id": {"type": "string", "default": "demo"},
                        "max_age_rating": {"type": "string", "description": "G, PG, PG-13 or R. Use PG for young children"},
                    },
                }}}},
                "responses": {"200": {"description": "Filtered recommendations"}},
            }
        },
        "/api/tools/push_to_tv_feed": {
            "post": {
                "operationId": "pushToTvFeed",
                "summary": "Push curated carousel to TV home screen",
                "requestBody": {"content": {"application/json": {"schema": {
                    "type": "object",
                    "required": ["carousel_title", "items_json"],
                    "properties": {
                        "carousel_title": {"type": "string"},
                        "items_json": {"type": "string", "description": "JSON array of catalog ids, e.g. [\"tmdb-movie-123\"]"},
                        "reasoning": {"type": "string"},
                    },
                }}}},
                "responses": {"200": {"description": "Push confirmation"}},
            }
        },
        "/api/tools/get_tv_feed": {
            "post": {
                "operationId": "getTvFeed",
                "summary": "Check current AI-curated TV feed",
                "requestBody": {"content": {"application/json": {"schema": {"type": "object"}}}},
                "responses": {"200": {"description": "Current TV feed state"}},
            }
        },
    },
}

@mcp.custom_route("/api/tools/{tool_name}", methods=["POST", "OPTIONS"])
async def handle_tool_call(request: Request) -> JSONResponse:
    if request.method == "OPTIONS":
        return _cors(JSONResponse({}))

    tool_name = request.path_params["tool_name"]
    tool_fn = _TOOL_MAP.get(tool_name)
    if not tool_fn:
        return _cors(JSONResponse({"error": f"Unknown tool: {tool_name}"}, status_code=404))

    try:
        body = await request.json()
    except Exception:
        body = {}

    try:
        result_str = await tool_fn(**body)
        result = json.loads(result_str)
        return _cors(JSONResponse(result))
    except Exception as exc:
        return _cors(JSONResponse({"error": str(exc)}, status_code=500))

@mcp.custom_route("/api/catalog/carousels", methods=["GET", "OPTIONS"])
async def handle_static_carousels(request: Request) -> JSONResponse:
    if request.method == "OPTIONS":
        return _cors(JSONResponse({}))
    seen: set[str] = set()
    out = []
    for c in _STATIC:
        f = c.get("filter", {})
        found = catalog.search("", genres=f.get("genres"), languages=f.get("languages"),
                               type=f.get("type"), max_age_rating=f.get("max_age_rating"), limit=80)
        items = [i for i in found if i["id"] not in seen][:15]
        seen.update(i["id"] for i in items)
        if items:
            out.append({"id": c["id"], "title": c["title"], "items": _hits(items)})
    return _cors(JSONResponse({"carousels": out}))

@mcp.custom_route("/api/catalog/browse", methods=["GET", "OPTIONS"])
async def handle_browse(request: Request) -> JSONResponse:
    if request.method == "OPTIONS":
        return _cors(JSONResponse({}))
    t = request.query_params.get("type") or None          # "Movie" or "Series"
    top_genres = [g for g, _ in catalog.facets()["genres"]][:10]
    rows = [{"id": f"browse-{g}", "title": g,
             "items": _hits(catalog.search("", genres=[g], type=t, limit=15))} for g in top_genres]
    return _cors(JSONResponse({"carousels": [r for r in rows if r["items"]]}))


@mcp.custom_route("/api/feed", methods=["GET", "DELETE", "OPTIONS"])
async def handle_feed(request: Request) -> JSONResponse:
    if request.method == "OPTIONS":
        return _cors(JSONResponse({}))
    if request.method == "DELETE":
        _tv_feed["carousels"] = []
        _tv_feed["last_updated"] = None
        return _cors(JSONResponse({"status": "cleared"}))
    active = _active_carousels()
    return _cors(JSONResponse({"carousels": active, "last_updated": _tv_feed.get("last_updated")}))


@mcp.custom_route("/openapi.json", methods=["GET"])
async def handle_openapi(request: Request) -> JSONResponse:
    return _cors(JSONResponse(_OPENAPI_SPEC))


@mcp.custom_route("/.well-known/ai-plugin.json", methods=["GET"])
async def handle_ai_plugin(request: Request) -> JSONResponse:
    return _cors(JSONResponse({
        "schema_version": "v1",
        "name_for_human": "TV Discovery",
        "name_for_model": "tv_discovery",
        "description_for_human": "TV content recommendations and feed management",
        "description_for_model": "Get personalized TV recommendations, search content, and push curated carousels to the user's TV.",
        "api": {"type": "openapi", "url": "/openapi.json"},
        "auth": {"type": "none"},
    }))

def main() -> None:
    port = int(os.environ.get("PORT", "8000"))
    print(f"MCP endpoint:  http://0.0.0.0:{port}/mcp")
    print(f"REST API:      http://0.0.0.0:{port}/api/tools/...")
    print(f"Feed API:      http://0.0.0.0:{port}/api/feed")
    print(f"OpenAPI spec:  http://0.0.0.0:{port}/openapi.json")
    mcp.run(
        transport="streamable-http",
        host="0.0.0.0",
        port=port,
        stateless_http=True,
        json_response=True,
    )


if __name__ == "__main__":
    main()
