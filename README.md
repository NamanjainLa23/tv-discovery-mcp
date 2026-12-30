# TV Discovery MCP

Situational TV recommendations: an LLM (Claude) reads what the viewer is doing and talking about, searches a local catalog through an MCP server, and pushes themed carousels onto a TV-style home screen.

**Demo video:** [docs/demo.mp4](docs/demo.mp4) · **Design and interview notes:** [docs/interview.md](docs/interview.md)

A classic recommender knows stable habits (genres, watch history). It does not know you are flying to Paris next month, or that the kids are watching tonight. The assistant does, from conversation and memory. This project connects the two.

## How it works

```
Claude (chat) --MCP--> tv-discovery server --> catalog.json (~2000 TMDB titles)
                              |
                              +--> in-memory carousel feed --(polled every 3s)--> React TV app
```

- **MCP server** (`mcp-server/tv-discovery`): Python, streamable HTTP. Search, recommendation and feed tools.
- **Catalog**: about 2000 movies and series generated from TMDB (`scripts/build_catalog.py`). Weighted token-overlap search with genre, language, runtime, year and age-rating filters.
- **Grounding**: `push_carousel_to_tv` accepts catalog ids only and rebuilds every item from the catalog, so the model cannot invent titles.
- **Playbook**: the workflow the model should follow is delivered through the MCP server `instructions` (`playbook.md`), so users do not paste a system prompt.
- **TV app** (`frontend`): React 19 + Vite. Home, search and an AI-curated feed.

## Quick start

Requirements: Python 3.14+, [uv](https://docs.astral.sh/uv/), Node 18+.

```bash
# 1. MCP server  ->  http://localhost:8000
cd mcp-server/tv-discovery
uv sync
uv run tv-discovery

# 2. TV app  ->  http://localhost:5173   (new terminal)
cd frontend
npm install
npm run dev
```

Health check: `curl -s localhost:8000/api/feed` returns `{"carousels":[],"last_updated":null}`.

## Connect Claude Desktop

Add this to `claude_desktop_config.json` (also in `demo/mcp-config.json`) and restart Claude Desktop:

```json
{
  "mcpServers": {
    "tv-discovery": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "http://localhost:8000/mcp"]
    }
  }
}
```

Then chat normally (travel plans, hobbies, news) and ask "suggest something to watch tonight". Say "I'm watching with my kids" and the feed switches to family-friendly titles only. Demo scripts are in `demo/scenarios.md`.

## Tools

| Tool | Purpose |
|------|---------|
| `tv_recommendations_start_here` | Returns the playbook; called first |
| `search_tv_catalog` | Search with genre, language, type, runtime, year and max age rating filters |
| `recommend_tv_titles_for_viewer` | Multi-theme recommendations built from the conversation |
| `get_catalog_facets` | Available genres, languages and ratings |
| `push_carousel_to_tv` | Push a themed carousel (catalog ids only) |
| `get_tv_feed`, `clear_tv_feed` | Inspect or clear the TV feed |
| `get_user_profile`, `get_user_likes`, `get_because_you_watched`, `get_top_picks` | Generic demo-profile data (not a real user) |

## Configuration

| Env var | Default | Meaning |
|---------|---------|---------|
| `PORT` | `8000` | Server port |
| `CAROUSEL_TTL_SECONDS` | `1800` | How long a pushed carousel stays on the TV |
| `DISCOVERY_DEFAULT_USER` | `demo` | Demo profile id |
| `VITE_MCP_API_URL` | `http://localhost:8000` | Server URL for the frontend (`frontend/.env.local`) |

## Rebuilding the catalog

`catalog.json` is committed, so this is optional. You need a free TMDB read-access token:

```bash
export TMDB_READ_ACCESS_TOKEN=...
cd mcp-server/tv-discovery && uv run python scripts/build_catalog.py
```

## Docker

```bash
cd mcp-server/tv-discovery
docker build -t tv-discovery .
docker run -p 8000:8000 tv-discovery
```

## Privacy note

The server only sees what the model sends in tool calls. Playbook rules keep carousel titles and reasoning neutral, so sensitive details from a chat never appear on a shared TV screen. Chat memory and past-chat search are Claude features; the server has no access to them.

## Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB. Poster images are served from the TMDB image CDN.



git -c user.name="NamanjainLa23" -c user.email="namanjain363@gmail.com" \
  commit -m "Add TV demo frontend (React + Vite)"

ssh -o IdentitiesOnly=yes -i ~/.ssh/id_ed25519_personal -T git@github.com

GIT_SSH_COMMAND="ssh -o IdentitiesOnly=yes -i ~/.ssh/id_ed25519_personal" \
  git push -u origin main

cd frontend -> npm run dev
cd tv-discovery-mcp/mcp-server/tv-discovery -> uv run tv-discovery