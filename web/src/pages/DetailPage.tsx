import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { api, fullUrl } from '../api'
import BookmarkButton from '../components/BookmarkButton'
import CookedLog from '../components/CookedLog'

export default function DetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const q = useQuery({
    queryKey: ['recipe', id],
    queryFn: () => api.recipe(id),
    retry: (n, err) => !(err instanceof Error && err.message === 'HTTP 404') && n < 2,
  })

  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))

  if (q.isPending) return <p className="p-6 text-center text-gray-500">Laden…</p>
  if (q.isError) {
    const notFound = q.error.message === 'HTTP 404'
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">{notFound ? 'Rezept nicht gefunden' : 'Rezept konnte nicht geladen werden.'}</p>
        <button type="button" onClick={back} className="mt-3 text-primary underline">Zurück</button>
      </div>
    )
  }
  const r = q.data

  return (
    <article>
      <div className="mb-4 flex items-center gap-2">
        <button type="button" onClick={back} aria-label="Zurück" className="shrink-0 rounded p-1 hover:bg-black/5">
          <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <h1 className="min-w-0 flex-1 text-xl font-semibold">{r.name}</h1>
        <span className="shrink-0 text-sm text-gray-500">Seite {r.page}</span>
        <BookmarkButton recipeId={r.id} bookmarked={r.bookmarked} />
      </div>
      <div className="lg:grid lg:grid-cols-2 lg:gap-8">
        <div>
          {r.times.length > 0 && (
            <ul className="mb-4 text-gray-700">
              {r.times.map((t, i) => (
                <li key={i}>{t.text} {t.time} {t.unit}</li>
              ))}
            </ul>
          )}
          <h2 className="mb-2 font-semibold">{r.portions}</h2>
          <ul className="mb-4 list-disc pl-5">
            {r.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
          </ul>
        </div>
        <img src={fullUrl(r.image)} alt={r.name} className="max-w-full rounded" />
      </div>
      <CookedLog recipeId={r.id} entries={r.cooked} />
    </article>
  )
}
