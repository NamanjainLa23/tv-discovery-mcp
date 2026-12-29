import { useState } from 'react'
import { liveTvChannels } from '../data/content'
import './LiveTVPage.css'

const CHANNEL_CATEGORIES = ['All', 'Entertainment', 'Sports', 'News', 'Factual']

export default function LiveTVPage() {
  const [selectedCat, setSelectedCat] = useState('All')
  const [focusedChannel, setFocusedChannel] = useState(null)

  const filtered = selectedCat === 'All'
    ? liveTvChannels
    : liveTvChannels.filter(ch => ch.category === selectedCat)

  return (
    <div className="live-tv-page">
      <div className="live-tv-page__header">
        <h1 className="live-tv-page__title">Live TV</h1>
        <div className="live-tv-page__filters">
          {CHANNEL_CATEGORIES.map(cat => (
            <button
              key={cat}
              className={`genre-filter__pill ${selectedCat === cat ? 'genre-filter__pill--active' : ''}`}
              onClick={() => setSelectedCat(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {focusedChannel && (
        <div className="live-tv-page__detail">
          <div className="live-tv-page__detail-badge">
            <span className="live-tv-page__live-dot" />
            LIVE
          </div>
          <h2 className="live-tv-page__detail-name">{focusedChannel.name}</h2>
          <p className="live-tv-page__detail-show">Now playing: {focusedChannel.currentShow}</p>
        </div>
      )}

      <div className="live-tv-page__grid">
        {filtered.map(channel => (
          <button
            key={channel.id}
            className={`live-tv-page__card ${focusedChannel?.id === channel.id ? 'live-tv-page__card--focused' : ''}`}
            onMouseEnter={() => setFocusedChannel(channel)}
            onClick={() => setFocusedChannel(channel)}
          >
            <img src={channel.image} alt={channel.name} className="live-tv-page__card-img" />
            <div className="live-tv-page__card-info">
              <div className="live-tv-page__card-live">
                <span className="live-tv-page__live-dot-sm" />
                LIVE
              </div>
              <div className="live-tv-page__card-name">{channel.name}</div>
              <div className="live-tv-page__card-show">{channel.currentShow}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
