import { useState } from 'react'
import DetailPanel from './DetailPanel'
import ContentRow from './ContentRow'
import GenreFilter from './GenreFilter'
import './ContentPage.css'

export default function ContentPage({ categories, showGenreFilter, loading }) {
  const [focusedItem, setFocusedItem] = useState(null)
  const [selectedGenre, setSelectedGenre] = useState(null)

  if (loading) {
    return (
      <div className="content-page">
        <div className="content-page__loading">
          <div className="content-page__spinner" />
          <p>Loading recommendations...</p>
        </div>
      </div>
    )
  }

  if (!categories || categories.length === 0) {
    return (
      <div className="content-page">
        <div className="content-page__loading">
          <p>No recommendations available.</p>
        </div>
      </div>
    )
  }

  const filteredCategories = selectedGenre
    ? categories.map(cat => ({
        ...cat,
        items: cat.items.filter(item =>
          item.genres?.some(g => g.toLowerCase().includes(selectedGenre.toLowerCase()))
        ),
      })).filter(cat => cat.items.length > 0)
    : categories

  const displayItem = focusedItem || categories[0]?.items[0] || null

  return (
    <div className="content-page">
      <DetailPanel item={displayItem} />
      {showGenreFilter && (
        <GenreFilter selected={selectedGenre} onSelect={setSelectedGenre} />
      )}
      <div className="content-page__rows">
        {filteredCategories.map(cat => (
          <ContentRow
            key={cat.id}
            category={cat}
            focusedItem={focusedItem}
            onFocusItem={setFocusedItem}
          />
        ))}
      </div>
    </div>
  )
}
