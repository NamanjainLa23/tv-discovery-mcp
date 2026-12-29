import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import HomeScreen from './components/HomeScreen'
import ContentPage from './components/ContentPage'
import LiveTVPage from './components/LiveTVPage'
import SearchPage from './components/SearchPage'
import { fetchStaticCarousels, fetchBrowse, fetchAIFeed } from './data/api'
import './App.css'

export default function App() {
  const [currentPage, setCurrentPage] = useState('home-screen')
  const [apiCategories, setApiCategories] = useState(null)
  const [loading, setLoading] = useState(true)
  const [aiFeedCarousels, setAiFeedCarousels] = useState([])
  const [browse, setBrowse] = useState({ Movie: null, Series: null })

  // Static carousels from the local catalog
  useEffect(() => {
    fetchStaticCarousels()
      .then(setApiCategories)
      .catch(err => {
        console.error('Failed to load carousels:', err)
        setApiCategories([])
      })
      .finally(() => setLoading(false))
  }, [])

  // Movies / TV Series pages: genre rows from the catalog, loaded on first visit
  useEffect(() => {
    const type = currentPage === 'movies' ? 'Movie' : currentPage === 'tv-series' ? 'Series' : null
    if (type && !browse[type]) {
      fetchBrowse(type)
        .then(rows => setBrowse(b => ({ ...b, [type]: rows })))
        .catch(() => setBrowse(b => ({ ...b, [type]: [] })))
    }
  }, [currentPage])

  useEffect(() => {
    const poll = async () => {
      try {
        const { carousels } = await fetchAIFeed()
        setAiFeedCarousels(carousels)
      } catch {
        // Feed server not running — ignore
      }
    }
    poll()
    const interval = setInterval(poll, 3000)
    return () => clearInterval(interval)
  }, [])

  function handleOpenApp() {
    setCurrentPage('home')
  }

  function renderPage() {
    switch (currentPage) {
      case 'home-screen':
        return <HomeScreen onOpenApp={handleOpenApp} />
      case 'home':
        return (
          <ContentPage
            categories={[...aiFeedCarousels, ...(apiCategories || [])]}
            loading={loading}
          />
        )
      case 'movies':
        return <ContentPage categories={browse.Movie || []} loading={!browse.Movie} showGenreFilter />
      case 'tv-series':
        return <ContentPage categories={browse.Series || []} loading={!browse.Series} />
      case 'live-tv':
        return <LiveTVPage />
      case 'search':
        return <SearchPage />
      default:
        return (
          <ContentPage
            categories={apiCategories || []}
            loading={loading}
          />
        )
    }
  }

  return (
    <div className="app">
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      <main className="app__main">
        {renderPage()}
      </main>
    </div>
  )
}