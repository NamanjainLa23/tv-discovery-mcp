import './DetailPanel.css'

export default function DetailPanel({ item }) {
  if (!item) return null

  return (
    <div className="detail" key={item.id}>
      <div className="detail__hero-bg">
        <img src={item.heroImage} alt="" className="detail__hero-img" />
        <div className="detail__hero-overlay" />
      </div>
      <div className="detail__info">
        <h1 className="detail__title">{item.title}</h1>
        <div className="detail__meta">
          {item.year && <span>{item.year}</span>}
          {item.genres && item.genres.length > 0 && <span>{item.genres.join(', ')}</span>}
          {item.duration && <span>{item.duration}</span>}
          {item.rating && <span className="detail__rating">{item.rating}</span>}
          {item.objectType && (
            <span className="detail__type-badge">
              {item.objectType === 'Series' ? 'TV Series' : item.objectType}
            </span>
          )}
        </div>
        {item.description && (
          <p className="detail__description">{item.description}</p>
        )}
        {item.cast && item.cast.length > 0 && (
          <div className="detail__cast">
            <span className="detail__cast-label">Cast:</span>
            <span className="detail__cast-names">{item.cast.join(', ')}</span>
          </div>
        )}
        {item.directors && item.directors.length > 0 && (
          <div className="detail__cast">
            <span className="detail__cast-label">Director:</span>
            <span className="detail__cast-names">{item.directors.join(', ')}</span>
          </div>
        )}
        {item.services && item.services.length > 0 && (
          <div className="detail__services">
            <span className="detail__services-label">Available from</span>
            <div className="detail__services-list">
              {item.services.map(s => (
                <span
                  key={s.id}
                  className="detail__service-badge"
                  style={{ background: s.color }}
                >
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
