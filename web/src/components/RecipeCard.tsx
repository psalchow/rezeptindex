import { Link } from 'react-router-dom'
import { thumbUrl, type RecipeSummary } from '../api'
import BookmarkButton from './BookmarkButton'

export default function RecipeCard({ recipe: r }: { recipe: RecipeSummary }) {
  return (
    <Link
      to={`/rezept/${encodeURIComponent(r.id)}`}
      className="flex items-center gap-3 rounded-lg bg-white p-2 shadow-sm hover:shadow"
    >
      <img src={thumbUrl(r.image)} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded object-cover bg-gray-200" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{r.name}</p>
        <p className="truncate text-sm text-gray-500">{r.continent} – {r.land}</p>
        {r.cookedCount > 0 && <p className="text-xs text-gray-400">{r.cookedCount}× gekocht</p>}
      </div>
      <span className="text-sm text-gray-400" title="Seite">S. {r.page}</span>
      <BookmarkButton recipeId={r.id} bookmarked={r.bookmarked} />
    </Link>
  )
}
