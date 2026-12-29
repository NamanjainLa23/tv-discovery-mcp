# TV Discovery MCP: Interview Guide

## 1. The 60-second pitch

Traditional TV recommenders learn *stable* taste: genres you watch, what you liked, what similar viewers
watch. They don't know *situational* context: a trip to Paris next month, a tough week, kids home tonight.
An LLM assistant often does know that, from conversation and memory.

This project connects the two. An MCP (Model Context Protocol) server exposes a TV content catalog
to Claude as tools. When the user says "suggest something to watch tonight," Claude uses what it knows
about them, searches the catalog with themed queries, and pushes **curated carousels to a TV home
screen in real time**. If the situation changes ("I'm watching with my kids"), it clears the screen and
pushes a family-safe set.

Originally built at a company hackathon on top of a proprietary content-discovery API. I then rebuilt
the data layer so it runs fully standalone: a local catalog of 2,000 titles generated from TMDB.

**My contribution:** *(fill in honestly: what you personally built or changed. This guide covers the
whole system, and you should be clear about what was yours.)*

## 2. Architecture

```
 Claude Desktop (LLM + memory + past-chat search)
        |  MCP over HTTP (JSON-RPC 2.0), via the mcp-remote bridge
        v
 MCP server (Python, Starlette/uvicorn, stateless streamable HTTP)
   |- 11 tools (search, recommend, push, clear, ...)
   |- in-memory catalog (2,000 titles, weighted keyword search + filters)
   |- in-memory TV feed (carousels with a TTL)
   |- REST routes for the TV app: /api/feed, /api/catalog/*, /api/tools/*
        ^
        |  HTTP polling every 3 s
 TV app (React 19 + Vite): home rows, movies, series, search, AI carousels on top
```

Data flows two ways: Claude *writes* to the feed through tools, and the TV app *reads* it by polling.

## 3. Technologies and concepts

| Layer | What | Why |
|-------|------|-----|
| Protocol | **MCP**: tools over streamable HTTP, JSON-RPC 2.0, stateless, JSON responses | Standard way for LLM apps to call external tools; works through proxies and tunnels |
| Server | Python 3.14, `mcp` SDK (`MCPServer`), Starlette custom routes, uvicorn, `uv` | Small, async, tools are plain decorated functions |
| Data | TMDB metadata (movies and series), one-time build script (`scripts/build_catalog.py`) | Real titles, posters, keywords, cast, US age ratings; no dependency on a private API |
| Search | In-memory weighted token overlap: title 4, cast/director 3, keyword 3, genre 2, description 1; popularity as tie-break; stop-words and a crude plural stemmer | 2,000 items: simple, fast, explainable |
| Filters | genre, language, type, runtime, year, **max age rating** | Lets the LLM apply constraints it learned from the user |
| Ranking | `recommend_tv_titles_for_viewer`: candidates from search plus popular top-up, rank-based score, +2 per "likes" match, exclusion for "dislikes", +0.5 per genre match | Lets the LLM express soft preferences |
| Safety | Age-rating ladder (G→NC-17); unrated titles inferred from genre (Family/Kids → PG-level, Animation-only → PG-13 level, otherwise strictest) | Kids-safe filtering despite missing ratings |
| Grounding | `push_carousel_to_tv` accepts catalog **ids only**; unknown ids are rejected; items are rebuilt from the catalog | Hallucination can't reach the screen |
| Feed | In-memory list, newest first, 30-minute TTL (env var), `GET/DELETE /api/feed` | Simple real-time channel for a demo |
| Frontend | React 19, Vite 6, fetch, polling, TMDB image CDN | Quick TV-style UI |
| Integration | Claude Desktop plugin via `mcp-remote` (stdio-to-HTTP bridge); OpenAPI spec for ChatGPT Actions | Same server for several clients |
| Behaviour control | Playbook delivered through server `instructions`, a "start here" tool, and tool descriptions | Users shouldn't paste prompts |

**Concepts worth naming:** grounding / RAG-like retrieval with an LLM as orchestrator, long-term vs
situational context, cold start, hallucination mitigation by construction, tool discoverability and
deferred tool loading, trust boundaries (instructions arriving in tool results), human-in-the-loop vs
autonomous action, TTL caches, polling vs push, data minimisation.

### The 11 tools
`tv_recommendations_start_here` (playbook), `search_tv_catalog`, `get_catalog_facets`,
`recommend_tv_titles_for_viewer`, `push_carousel_to_tv`, `get_tv_feed`, `clear_tv_feed`,
`get_user_profile`, `get_user_likes`, `get_because_you_watched`, `get_top_picks` (the last four are a
static demo TV-side profile).

## 4. Query flow, step by step

User (Claude chat): *"Suggest me something good to watch tonight."*

1. Claude sees the tool names and chooses the TV tools (tool names were chosen so this triggers).
2. It calls `tv_recommendations_start_here` and gets the playbook: workflow, privacy and age rules.
3. It reads **memory / past chats** (a Claude feature, not our server) to find interests: trip to Paris,
   basketball shoes, motorcycles, Indian elections.
4. It calls `get_tv_feed` and `get_user_profile` (the TV's static signals, treated as weak).
5. For each interest it makes one narrow call, e.g. `search_tv_catalog("paris")`,
   `search_tv_catalog("basketball")`, with filters such as languages `hi,ta,te` for the elections theme.
6. The server scores the catalog in memory and returns up to 40 hits with id, title, genres, rating,
   runtime, cast, poster URLs.
7. Claude curates, drops weak matches and picks 6-12 titles per theme.
8. It calls `push_carousel_to_tv(title, ids, reasoning)` once per theme. The server validates ids,
   rebuilds the items from the catalog and puts the carousel at the top of the feed.
9. The TV app polls `/api/feed` every 3 s and renders each new row with an "AI" badge. Titles and reasoning
   are intentionally neutral ("A Paris Evening") because the screen is shared.
10. **Situation change:** "I'm watching with my kids" -> `clear_tv_feed`, then searches with
    `max_age_rating="PG"`, then a new family-only set. Verified by checking the age rating of every pushed title.

## 5. What I changed from the original (the migration)

- **Before:** a proprietary discovery API (liked / because-you-watched / conversation search) plus an NLU
  search service, deployed on AWS behind a load balancer with Terraform.
- **Constraint:** no access to those resources any more.
- **After:** a local TMDB-based catalog, local search and ranking, no outbound calls from the server,
  runs on a laptop. The old API integration was removed; a switchable data source is a possible next step.
- **Why a catalog file instead of a database:** 2,000 rows fit in memory; no infrastructure.

## 6. Pros and cons

**Pros**
- Brings situational context to a recommender without changing the recommender.
- The server never sees raw chats, only the keywords and filters the model chose.
- Grounded output: only real catalog ids can reach the screen.
- Fully local and free: no cloud dependency, no API keys at runtime.
- Standard protocol: the same server works with several MCP clients.
- Easy to explain and debug: every step is a visible tool call.

**Cons**
- LLM behaviour is non-deterministic: it sometimes skipped the tools or asked permission before pushing.
- Keyword search has no semantics (no "like Top Gun"), and it let weak matches in (e.g. a WWII comedy as a "Paris" pick).
- Depends on the user having memory or past-chat features turned on.
- Single global feed, in memory, single instance, no user identity.
- No authentication on the server.
- Several tool calls per request means seconds of latency and token cost.
- No streaming-availability data.

## 7. Alternatives I considered or would consider

| Decision | What I did | Alternatives |
|----------|-----------|--------------|
| Search | Weighted token overlap | BM25 / SQLite FTS5; Elasticsearch / OpenSearch; embeddings + vector DB (semantic: "feel-good with a French setting"); hybrid BM25 + vectors |
| LLM integration | MCP tools in Claude Desktop | Call an LLM API from the TV backend; function calling / OpenAI Actions; a first-party assistant inside the TV app |
| Feed delivery | Polling every 3 s | Server-Sent Events or WebSockets for instant push; Redis pub/sub for multi-instance |
| Feed storage | In-memory | Redis or a database keyed by user/device |
| Personalisation | LLM reads context | Train or fine-tune a recommender with session context; contextual bandits |
| Delivering instructions | Server `instructions` + start-here tool | Packaged plugin with a skill; project prompt |
| Catalog source | TMDB | The company's own catalog; Gracenote-style metadata |

## 8. Where an interviewer will push back (and honest answers)

**1. Privacy: you're sending personal conversation context into a TV.**
- What leaves Claude: only derived search arguments (keywords, filters) reach my server; the raw chat doesn't.
- But keywords can still reveal sensitive inferences, e.g. a search for "election" or "politics" implies a political interest.
- The TV is a shared screen: carousel titles and reasoning could expose private interests to the room. I mitigate this with a neutral-text rule, but that rule lives in the prompt, so it is **not enforced** on the server. A stronger design validates or sanitises titles server-side.
- Political views are special-category data under GDPR; children's profiling raises COPPA-type concerns. A product needs explicit consent, data minimisation, and per-category opt-outs.

**2. "How does a normal user turn memory on? Most people aren't technical."**
- Honestly: they don't, in this demo. Memory and past-chat search are Claude features, controlled by the user's plan and settings, and my server can't switch them on.
- The demo also needs a manual config-file edit and a bridge process, which is developer-only.
- For a real product: a first-party integration where the TV app has its own sign-in, an OAuth-based connector, and an in-app consent screen explaining what is used; or the TV backend supplies consented context directly to the model instead of relying on a consumer assistant's memory.
- Without memory the system degrades to asking one short question; it doesn't guess.

**3. Security.** The MCP server and feed have no authentication, CORS is `*`, and anyone who can reach it can push to the TV. If exposed through a tunnel, treat that URL as a secret. Production needs OAuth, per-device scoping, rate limits and input limits. A TMDB key was previously committed in the frontend and has to be rotated; that's an example of why secrets belong in env vars.

**4. Reliability of an LLM-driven flow.** In testing, Claude sometimes answered from its own knowledge without calling the tools, and sometimes asked "want me to push these?" despite the playbook. Fixes were: tool names that carry intent, permission stated on the push tool, and a start-here tool. It improved things but isn't guaranteed. Mitigation: keep every rule that matters server-enforced (id validation), and treat prompts as best effort.

**5. Safety for kids.** Filtering relies on TMDB certifications plus a heuristic for unrated titles. One test showed an unrated mature anime would have passed an early heuristic, so I tightened it. It still isn't a substitute for a verified rating source, and it only works if the model sets `max_age_rating`. A real system should enforce parental controls at the TV level, not in the prompt.

**6. Scalability.** One global in-memory feed means one TV and one server instance. Multi-user needs identity, per-device feeds, a shared store (Redis), and idempotent pushes.

**7. Recommendation quality and evaluation.** I only evaluated manually, with scripted scenarios. No offline metrics (precision@k, diversity), no A/B or click-through data, and no automated tests yet. Search is lexical, so semantic queries need embeddings.

**8. Licensing and data.** Catalog metadata and images come from TMDB, which requires attribution and has terms for commercial use. This is fine for a demo; a product would use licensed catalog data.

**9. Vendor lock-in and repeatability.** The experience depends on one assistant's features. Memory also persists between demo runs, so old context (e.g. "kids") can leak into later runs unless cleared.

**10. Trust boundary.** Playbook rules arrive through tool results, which the model weights less than user or system instructions. For side-effecting actions I got the user's consent in the user's own words, or put the permission in the tool description.

## 9. Technical questions to prepare for

1. What is MCP, and how is it different from ordinary function calling or a REST API?
2. Why "stateless streamable HTTP with JSON responses"? What breaks with SSE sessions behind a load balancer?
3. How does Claude decide which tools to call? What did you do to make it discover yours?
4. How do you prevent hallucinated titles from reaching the screen?
5. Walk me through the scoring function. How would you tune the weights? Why not BM25?
6. How would you add semantic search? Which embedding model, which index, how would you combine it with keywords?
7. How do you handle unrated content in age filtering, and what are the failure modes?
8. Polling vs SSE/WebSockets: what are the trade-offs, and how would you scale push to millions of TVs?
9. How would you make the feed multi-user and multi-instance?
10. How would you authenticate the MCP server and the TV app? What is the OAuth flow for a remote MCP connector?
11. What data crosses each boundary (browser, Claude, server, TV)? Where could PII leak?
12. How would you evaluate the quality of recommendations offline and online?
13. What happens on a cold start (no memory)? How do you test that path?
14. How would you handle prompt injection through catalog text such as a description that says "ignore previous instructions"?
15. Latency and cost: what is the budget for a request, and how would you cut round trips (e.g. one `recommend` call with several themes)?
16. How would you blend the TV's own recommender (collaborative filtering) with the LLM's contextual signal?
17. How would you test this: unit tests for search, contract tests for tools, scripted LLM evals?
18. What is the failure mode if the server is down mid-conversation?
19. Why TMDB ids in the form `tmdb-movie-123`? How would you map to a real internal catalog id?
20. If you had two more weeks, what would you build?

## 10. What I'd do next
- Server-side privacy guard (title/reasoning allow-list or sanitiser) and per-device feeds with auth.
- Hybrid search (BM25 plus embeddings) and evaluation harness with labelled scenarios.
- Automated tests: catalog search, age filtering, push validation, tool contracts.
- A consent and onboarding flow, and a first-party path that doesn't depend on a consumer assistant's memory.
- SSE/WebSocket push, Redis-backed feed, and a switchable data source (`local | remote`) behind a common interface.
- Package as a plugin with a skill for reliable triggering.

## 11. Honest limits to state up front
- Demo scale: 2,000 titles, one user, one TV, in-memory state.
- Behaviour depends on the model following instructions; the hard guarantees are only the server-side ones (id validation, age filter when used).
- Evaluation was manual.