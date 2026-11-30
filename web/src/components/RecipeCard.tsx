import { Link } from 'react-router-dom'
import { thumbUrl, type RecipeSummary } from '../api'
import BookmarkButton from './BookmarkButton'

export default function RecipeCard({ recipe: r }: { recipe: RecipeSummary }) {
  return (
    <Link
      to={`/rezept/${encodeURIComponent(r.id)}`}
      className="group flex items-center gap-3.5 rounded-2xl border border-line/70 bg-surface p-2.5 pr-1.5 shadow-[0_1px_2px_rgba(43,38,35,0.04)] transition hover:-translate-y-px hover:border-line hover:shadow-md"
    >
      <img
        src={thumbUrl(r.image)} alt="" loading="lazy"
        className="h-[72px] w-[72px] shrink-0 rounded-xl bg-line object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary/80 truncate">
          {r.land}<span className="font-normal text-muted"> · {r.continent}</span>
        </p>
        <p className="mt-0.5 line-clamp-2 font-serif text-[17px] font-medium leading-snug text-ink group-hover:text-primary-dark">
          {r.name}
        </p>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
          <span title="Seite im Buch">S. {r.page}</span>
          {r.cookedCount > 0 && (
            <span className="rounded-full bg-herb-soft px-2 py-0.5 font-medium text-herb">{r.cookedCount}× gekocht</span>
          )}
        </div>
      </div>
      <BookmarkButton recipeId={r.id} bookmarked={r.bookmarked} />
    </Link>
  )
}
