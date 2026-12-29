import { useState } from 'react'
import { apps } from '../data/content'
import './HomeScreen.css'

export default function HomeScreen({ onOpenApp }) {
  const [focusedApp, setFocusedApp] = useState(null)

  return (
    <div className="home-screen">
      <div className="home-screen__hero">
        <div className="home-screen__hero-gradient" />
        <div className="home-screen__branding">
          <div className="home-screen__logo-row">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="#00a0e3">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            <span className="home-screen__title">Free to Watch</span>
          </div>
          <p className="home-screen__subtitle">Binge-worthy and always on</p>
          <p className="home-screen__subtitle2">Find great content for free</p>
        </div>
      </div>

      <div className="home-screen__apps">
        {apps.map(app => (
          <button
            key={app.id}
            className={`home-screen__app ${focusedApp === app.id ? 'home-screen__app--focused' : ''}`}
            onMouseEnter={() => setFocusedApp(app.id)}
            onMouseLeave={() => setFocusedApp(null)}
            onClick={() => onOpenApp(app.id)}
          >
            <div
              className="home-screen__app-icon"
              style={{ background: app.color }}
            >
              <span className="home-screen__app-logo">{app.logo}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="home-screen__recs">
        <h3 className="home-screen__recs-title">Recommendations</h3>
        <p className="home-screen__recs-empty">Personalized recommendations will appear here</p>
      </div>
    </div>
  )
}
