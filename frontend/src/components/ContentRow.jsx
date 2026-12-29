import { useRef, useState } from 'react'
import './ContentRow.css'

export default function ContentRow({ category, focusedItem, onFocusItem }) {
  const scrollRef = useRef(null)
  const [showLeft, setShowLeft] = useState(false)
  const [showRight, setShowRight] = useState(true)

  function handleScroll() {
    const el = scrollRef.current
    if (!el) return
    setShowLeft(el.scrollLeft > 20)
    setShowRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 20)
  }

  function scroll(dir) {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' })
  }

  const isAI = category.source === 'ai-curated'

  return (
    <section className={`row ${isAI ? 'row--ai' : ''}`}>
      <h2 className="row__title">
        {isAI && <span className="row__ai-badge">AI</span>}
        {category.title}
        {isAI && category.reasoning && (
          <span className="row__ai-info">
            <svg className="row__ai-info-btn" width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="11" fill="#3b6fcf" stroke="#8ab4f8" strokeWidth="1.5"/>
              <circle cx="12" cy="7.5" r="1.5" fill="#fff"/>
              <rect x="10.5" y="10.5" width="3" height="7" rx="1" fill="#fff"/>
            </svg>
            <span className="row__ai-tooltip">{category.reasoning}</span>
          </span>
        )}
      </h2>
      <div className="row__container">
        {showLeft && (
          <button className="row__arrow row__arrow--left" onClick={() => scroll(-1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        )}
        <div className="row__scroll" ref={scrollRef} onScroll={handleScroll}>
          {category.items.map(item => (
            <button
              key={item.id}
              className={`row__card ${focusedItem?.id === item.id ? 'row__card--focused' : ''}`}
              onMouseEnter={() => onFocusItem(item)}
              onClick={() => onFocusItem(item)}
            >
              <img src={item.image} alt={item.title} className="row__card-img" loading="lazy" />
            </button>
          ))}
        </div>
        {showRight && (
          <button className="row__arrow row__arrow--right" onClick={() => scroll(1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}
      </div>
    </section>
  )
}
