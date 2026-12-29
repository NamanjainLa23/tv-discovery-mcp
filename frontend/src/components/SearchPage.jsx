import { useState, useEffect, useCallback, useRef } from 'react'
import { fetchStaticCarousels, fetchSearch } from '../data/api'
import DetailPanel from './DetailPanel'
import './SearchPage.css'

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [focusedItem, setFocusedItem] = useState(null)
  const [hasSearched, setHasSearched] = useState(false)
  const hasSearchedRef = useRef(false)

  const search = useCallback(async () => {
    if (!query.trim()) return
    setLoading(true)
    setHasSearched(true)
    hasSearchedRef.current = true
    try {
      const items = await fetchSearch(query.trim())
      setResults(items.slice(0, 30))
      setFocusedItem(items[0] || null)
    } catch (err) {
      console.error('Search failed:', err)
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => {
    fetchStaticCarousels()
      .then(cs => {
        const items = cs[0]?.items || []
        if (!hasSearchedRef.current) {
          setResults(items.slice(0, 30))
          if (items[0]) setFocusedItem(items[0])
        }
      })
      .catch(() => {})
  }, [])

  function handleKeyDown(e) {
    if (e.key === 'Enter') search()
  }

  return (
    <div className="search-page">
      {focusedItem && <DetailPanel item={focusedItem} />}

      <div className="search-page__bar">
        <svg className="search-page__icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          className="search-page__input"
          placeholder="Search movies, shows, genres, actors..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />
        {query && (
          <button className="search-page__clear" onClick={() => { setQuery(''); setHasSearched(false); hasSearchedRef.current = false }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
        <button className="search-page__btn" onClick={search}>Search</button>
      </div>

      {loading && (
        <div className="search-page__status">
          <div className="content-page__spinner" />
          <span>Searching...</span>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="search-page__results">
          <h3 className="search-page__results-title">
            {hasSearched ? `Results for "${query}"` : 'Discover'}
            <span className="search-page__count">{results.length} titles</span>
          </h3>
          <div className="search-page__grid">
            {results.map(item => (
              <button
                key={item.id}
                className={`search-page__card ${focusedItem?.id === item.id ? 'search-page__card--focused' : ''}`}
                onMouseEnter={() => setFocusedItem(item)}
                onClick={() => setFocusedItem(item)}
              >
                <img src={item.image} alt={item.title} className="search-page__card-img" loading="lazy" />
                <div className="search-page__card-title">{item.title}</div>
                <div className="search-page__card-meta">
                  {item.objectType === 'Series' ? 'TV Series' : 'Movie'}
                  {item.year && ` · ${item.year}`}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {!loading && hasSearched && results.length === 0 && (
        <div className="search-page__status">
          <p>No results found for "{query}"</p>
        </div>
      )}
    </div>
  )
}
