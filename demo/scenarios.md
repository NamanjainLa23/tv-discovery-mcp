# Demo: Situational Recommendations on the TV

## The idea

A TV recommender knows stable habits: genres you watch, what you liked, what similar viewers watch.
It does not know that you are flying to Paris next month, or that you are watching with your kids tonight.
Claude does, from conversation and memory.

This demo connects the two. Claude reads the viewer's situation, searches a local catalog of about
2000 movies and series through an MCP server, and pushes themed carousels onto the TV home screen.

Everything runs locally, with no hosted backend. Poster images load from the TMDB image CDN.

## Setup (fully local)

| # | What | Command | Result |
|---|------|---------|--------|
| 1 | MCP server | `cd mcp-server/tv-discovery && uv run tv-discovery` | http://localhost:8000 |
| 2 | TV app | `cd frontend && npm run dev` | http://localhost:5173 |
| 3 | Claude Desktop | `tv-discovery` entry in `claude_desktop_config.json` (via `mcp-remote` to `http://localhost:8000/mcp`) | tools visible in chat |
| 4 | Chat | Open a new regular chat in Claude Desktop (not inside a Project). The server ships its own instructions, so nothing needs pasting | tools active |

Quick health checks:

```bash
curl -s localhost:8000/api/feed                      # {"carousels":[],"last_updated":null}
curl -s localhost:8000/api/catalog/carousels | head -c 200
```

Use regular chats: Projects cannot reach local MCP servers. The server instructions guide Claude, and memory is shared across chats.

## Layout

- Screen 1: the TV app at http://localhost:5173, on the home page (open any app tile).
  It polls the feed every 3 seconds.
- Screen 2: Claude Desktop, in a new regular chat.

## Reset between runs

```bash
curl -s -X DELETE localhost:8000/api/feed            # clear AI carousels from the TV
```

Start a new chat. Carousels also expire on their own after 30 minutes
(`CAROUSEL_TTL_SECONDS`).

## Scenario 1: Situational recommendations (main demo)

Show the TV first. It has only the static rows (Trending, Popular Movies, Family & Kids, Bollywood
and so on). Say: "This is what the TV knows."

Then, in Claude Desktop, send these one at a time:

| Step | Message | Purpose |
|------|---------|---------|
| 1 | "I'm planning my first trip to Paris next month, 5 days. Can you outline an itinerary?" | A travel plan |
| 2 | "Also, I need basketball shoes for outdoor courts. What should I look for?" | A hobby |
| 3 | "I'm thinking of buying a cruiser motorcycle for weekend rides. What matters?" | A purchase |
| 4 | "Can you explain how Indian elections work, the phases and how results are counted?" | A current interest |
| 5 | "Suggest me something good to watch tonight." | The trigger |

Expected after step 5 (within a few seconds of Claude's reply):

- Claude calls `get_catalog_facets`, then `get_user_profile`, then several `search_tv_catalog` or `recommend_tv_titles_for_viewer` calls (one per theme), then `push_carousel_to_tv` for each carousel.
- 3 to 5 new carousels appear at the top of the TV home page, each with 6 to 12 titles and real posters. Look for themes close to:
  - Paris: for example Midnight in Paris, Emily in Paris, Amelie.
  - Basketball: for example Space Jam, Coach Carter, The Last Dance.
  - Motorcycles and road trips: for example Easy Rider, The Motorcycle Diaries.
  - Indian political drama: for example Maharani, Tandav, Rajneeti, Newton.
- Claude explains in chat why each carousel was chosen, tied to the earlier messages.

Talking point: none of these picks come from the viewer's TV history. They come from the conversation.

## Scenario 2: Watching with kids

Continue in the same chat:

| Step | Message |
|------|---------|
| 6 | "Actually I'm watching with my kids, 7 and 10." |

Expected:

- Claude calls `clear_tv_feed`, so the adult carousels (basketball, Paris, motorcycles, politics) disappear from the TV.
- Claude then re-searches with `max_age_rating="PG"` (or lower) and pushes a new family-friendly set, for example "A Little Trip to France", "Road Trip Adventures", "Family Hoops Night".
- Every title on screen is rated G, PG, TV-G, TV-Y or TV-Y7 (open a title to see the rating badge).
- No R, TV-MA or PG-13 titles remain anywhere on the TV.

Talking point: the situation changed, so the whole screen changed. Nothing unsuitable is left behind.

## Scenario 3: No context (fallback)

Start a brand-new regular chat with no history, and send:

"Suggest me something good to watch tonight."

Expected: Claude asks one short question (mood, who is watching). It recommends nothing and pushes nothing.

Talking point: it degrades gracefully when it knows nothing.

## Scenario 4: Direct requests

Quick checks that show the catalog search works on its own:

| Message | Expect |
|---------|--------|
| "Show me Hindi political dramas" | Titles with language `hi` about politics or elections |
| "Something funny under 100 minutes" | Comedies with runtime of 100 minutes or less |
| "Movies with Tom Hanks" | Titles with him in the cast, if present in the catalog |

If a request cannot be answered from the catalog, Claude should say so instead of inventing titles.

## Privacy check (always run)

Carousel titles and reasoning are visible to everyone in the room. After Scenario 1, verify that no
carousel title or reasoning line mentions personal details.

- Pass: "A Paris Evening", "Hoops and Sneakers", "Roads and Riders", "Campaign Trail Dramas"
- Fail: anything quoting what the viewer said, or hinting at money, health, work stress or political views

The detailed reasoning belongs in the chat reply, not on the TV.

## Pre-demo checklist

- [ ] Server running, `curl localhost:8000/api/feed` returns JSON
- [ ] TV app open on the home page with posters showing (internet needed for poster images)
- [ ] Claude Desktop shows `tv-discovery` tools and they are set to "Always allow"
- [ ] Chat is a regular chat (not a Project) with the tv-discovery tools enabled
- [ ] Feed cleared (`DELETE /api/feed`) so only the new carousels show

## Troubleshooting

| Symptom | Likely cause and fix |
|---------|----------------------|
| `tv-discovery` missing in Claude | Server not running, or Claude not fully restarted (Cmd+Q). Check `~/Library/Logs/Claude/mcp*.log` |
| Claude answers without using tools | Tools not enabled for the chat, or the tv-discovery server is not connected |
| Carousels never appear on the TV | TV not on the home page, server stopped, or push rejected (Claude will report "Unknown ids") |
| Posters are grey placeholders | No internet, since posters load from `image.tmdb.org` |
| Results look generic | Ask Claude what it searched for, then adjust `mcp-server/tv-discovery/src/tv_discovery/playbook.md` |
| Old carousels still showing | `curl -s -X DELETE localhost:8000/api/feed` |
| Adult carousels remain after "watching with my kids" | Claude skipped `clear_tv_feed`. Check the prompt contains step 6b and the tool is set to Always allow |

## Notes

- The catalog is built from TMDB metadata (`mcp-server/tv-discovery/scripts/build_catalog.py`).
  This product uses the TMDB API but is not endorsed or certified by TMDB.
- The "TV-side profile" (`get_user_profile`) is a static demo profile in `src/tv_discovery/catalog/demo_user.json`.
- The original Discovery API code is kept as comments (marked `ORIGINAL`) in `main.py` and `api.js`,
  so it can be restored once a Discovery catalog is available.