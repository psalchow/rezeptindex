import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { api, fullUrl, httpStatus } from '../api'
import BookmarkButton from '../components/BookmarkButton'
import CookedLog from '../components/CookedLog'
import { BackIcon, BookIcon, ClockIcon, GlobeIcon, PotIcon } from '../components/Icons'
import { isSubheading, portionsLabel, splitTime } from '../lib/recipe'

export default function DetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const q = useQuery({
    queryKey: ['recipe', id],
    queryFn: () => api.recipe(id),
    retry: (n, err) => ![401, 404].includes(httpStatus(err) ?? 0) && n < 2,
  })

  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))

  if (q.isPending) return <p className="py-16 text-center text-muted">Laden…</p>
  if (q.isError) {
    const notFound = httpStatus(q.error) === 404
    return (
      <div className="py-16 text-center">
        <p className="font-serif text-xl">{notFound ? 'Rezept nicht gefunden' : 'Rezept konnte nicht geladen werden.'}</p>
        <button type="button" onClick={back} className="mt-3 text-primary underline">Zurück</button>
      </div>
    )
  }
  const r = q.data

  return (
    <article className="pt-4">
      <button
        type="button" onClick={back}
        className="-ml-2 mb-3 flex items-center gap-1 rounded-full py-1 pl-1 pr-3 text-sm font-medium text-primary transition hover:bg-primary-soft"
      >
        <BackIcon size={18} /> Alle Rezepte
      </button>

      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-10">
        <div className="lg:sticky lg:top-20">
          <img
            src={fullUrl(r.image)} alt={r.name}
            className="aspect-[4/3] w-full rounded-3xl bg-line object-cover shadow-[0_10px_30px_-12px_rgba(43,38,35,0.35)]"
          />
        </div>

        <div className="mt-6 lg:mt-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-primary">
            <GlobeIcon size={14} /> {r.land} <span className="font-normal text-muted">· {r.continent}</span>
          </p>
          <div className="mt-2 flex items-start gap-2">
            <h1 className="min-w-0 flex-1 font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
              {r.name}
            </h1>
            <div className="-mr-2 mt-0.5"><BookmarkButton recipeId={r.id} bookmarked={r.bookmarked} size={26} /></div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-ink/80">
              <BookIcon size={14} className="text-muted" /> Seite {r.page}
            </span>
            {r.cooked.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-herb-soft px-3 py-1 font-medium text-herb">
                <PotIcon size={14} /> {r.cooked.length}× gekocht
              </span>
            )}
          </div>

          {r.times.length > 0 && (
            <dl className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2">
              {r.times.map((t, i) => {
                const { label, value } = splitTime(t.text)
                return (
                  <div key={i} className="rounded-2xl border border-line bg-surface px-4 py-3">
                    <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                      <ClockIcon size={13} /> {label || 'Zeit'}
                    </dt>
                    <dd className="mt-0.5 font-serif text-lg text-ink">{value}</dd>
                  </div>
                )
              })}
            </dl>
          )}

          <section className="mt-8">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Zutaten {r.portions && <span className="text-base font-normal italic text-muted">{portionsLabel(r.portions)}</span>}
            </h2>
            <ul className="mt-3 divide-y divide-line/60 rounded-2xl border border-line bg-surface px-5 py-1">
              {r.ingredients.map((ing, i) =>
                isSubheading(ing) ? (
                  <li key={i} className="pb-1.5 pt-4 font-serif text-base font-semibold italic text-primary">
                    {ing.replace(/:\s*$/, '')}
                  </li>
                ) : (
                  <li key={i} className="flex gap-3 py-2.5 leading-snug">
                    <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" aria-hidden="true" />
                    <span>{ing}</span>
                  </li>
                ),
              )}
            </ul>
          </section>

          <CookedLog recipeId={r.id} entries={r.cooked} />
        </div>
      </div>
    </article>
  )
}
