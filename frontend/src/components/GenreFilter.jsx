import { genres } from '../data/content'
import './GenreFilter.css'

export default function GenreFilter({ selected, onSelect }) {
  return (
    <div className="genre-filter">
      {genres.map(genre => (
        <button
          key={genre}
          className={`genre-filter__pill ${selected === genre ? 'genre-filter__pill--active' : ''}`}
          onClick={() => onSelect(selected === genre ? null : genre)}
        >
          {genre}
        </button>
      ))}
    </div>
  )
}
