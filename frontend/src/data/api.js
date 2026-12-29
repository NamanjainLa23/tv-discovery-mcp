// ---------------------------------------------------------------------------
// LOCAL CATALOG API (MCP server serves catalog, search, carousels and the AI feed)
// ---------------------------------------------------------------------------
const API = import.meta.env.VITE_MCP_API_URL || 'http://localhost:8000'

function formatDuration(seconds) {
  if (!seconds) return null
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

const placeholder = (w, h, text) =>
  `https://placehold.co/${w}x${h}/1a1a2e/e94560?text=${encodeURIComponent(text)}`

// Server catalog item -> UI item
function mapItem(it) {
  return {
    id: it.id,
    title: it.title,
    image: it.images?.poster || placeholder(300, 450, it.title),
    heroImage: it.images?.backdrop || placeholder(1280, 720, it.title),
    year: it.year ? String(it.year) : (it.release_date ? String(it.release_date).split('-')[0] : null),
    genres: it.genres || [],
    duration: it.duration_seconds ? formatDuration(it.duration_seconds) : null,
    rating: it.age_rating || null,
    description: it.description || '',
    objectType: it.type,
    score: it.score,
    cast: (it.cast || []).map(c => c.name),
    directors: it.directors || [],
    services: [],
  }
}

const mapCarousels = (list) =>
  (list || []).map(c => ({ ...c, items: (c.items || []).map(mapItem) }))

export async function fetchStaticCarousels() {
  const res = await fetch(`${API}/api/catalog/carousels`)
  if (!res.ok) throw new Error(`Carousels API error: ${res.status}`)
  return mapCarousels((await res.json()).carousels)
}

export async function fetchBrowse(type) {
  const res = await fetch(`${API}/api/catalog/browse?type=${encodeURIComponent(type)}`)
  if (!res.ok) throw new Error(`Browse API error: ${res.status}`)
  return mapCarousels((await res.json()).carousels)
}

export async function fetchSearch(query) {
  const res = await fetch(`${API}/api/tools/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  if (!res.ok) throw new Error(`Search API error: ${res.status}`)
  return ((await res.json()).items || []).map(mapItem)
}

export async function fetchAIFeed() {
  const res = await fetch(`${API}/api/feed`)
  if (!res.ok) return { carousels: [] }
  const data = await res.json()
  return {
    carousels: (data.carousels || []).map(c => ({
      id: c.id || `ai-${c.title}`,
      title: c.title,
      items: (c.items || []).map(mapItem),
      source: 'ai-curated',
      reasoning: c.reasoning || '',
    })),
  }
}