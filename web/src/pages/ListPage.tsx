import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api'
import RecipeCard from '../components/RecipeCard'
import ScrollTopButton from '../components/ScrollTopButton'
import SearchBar from '../components/SearchBar'
import { useDebounced } from '../hooks/useDebounced'
import { useInfiniteScroll } from '../hooks/useInfiniteScroll'

const PAGE_SIZE = 30

export default function ListPage() {
  const [params, setParams] = useSearchParams()
  const urlQ = params.get('q') ?? ''
  const bookmarked = params.get('b') === '1'
  const [text, setText] = useState(urlQ)
  const q = useDebounced(text.trim(), 250)

  // last q this page wrote to the URL; a different urlQ means an external change
  const written = useRef(urlQ)
  useEffect(() => {
    if (urlQ !== written.current) {
      written.current = urlQ
      setText(urlQ)
    }
  }, [urlQ])

  useEffect(() => {
    written.current = q
    setParams((p) => {
      const next = new URLSearchParams(p)
      if (q) next.set('q', q); else next.delete('q')
      return next.toString() === p.toString() ? p : next
    }, { replace: true })
  }, [q, setParams])

  const setBookmarked = (on: boolean) =>
    setParams((p) => {
      const next = new URLSearchParams(p)
      if (on) next.set('b', '1'); else next.delete('b')
      return next
    }, { replace: true })

  const query = useInfiniteQuery({
    queryKey: ['recipes', q, bookmarked],
    queryFn: ({ pageParam }) => api.recipes({ q, bookmarked, offset: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0)
      return loaded < last.total && last.items.length > 0 ? loaded : undefined
    },
    placeholderData: keepPreviousData,
  })

  const sentinel = useInfiniteScroll(
    () => { if (!query.isFetchingNextPage) void query.fetchNextPage() },
    !!query.hasNextPage && !query.isFetching && !query.isFetchNextPageError,
  )

  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  const total = query.data?.pages[0]?.total

  const title = total === undefined ? 'Rezepte' : `${total} ${total === 1 ? 'Rezept' : 'Rezepte'}`
  const subtitle = bookmarked ? 'die ich mal kochen möchte' : q ? `für „${q}“` : 'aus aller Welt'

  return (
    <>
      <div className="sticky top-14 z-10 -mx-4 mb-3 bg-paper px-4 pb-4 pt-5">
        <h1 className="mb-3 font-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {title} <span className="font-normal italic text-muted">{subtitle}</span>
        </h1>
        <SearchBar value={text} onChange={setText} bookmarked={bookmarked} onBookmarked={setBookmarked} />
      </div>
      {query.isPending ? (
        <p className="py-10 text-center text-muted">Laden…</p>
      ) : query.isError && !query.data ? (
        <p className="py-10 text-center text-accent">Fehler beim Laden.</p>
      ) : items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-xl text-ink">Keine Rezepte gefunden</p>
          <p className="mt-1 text-sm text-muted">
            {bookmarked ? 'Setze ein Lesezeichen bei Rezepten, die du mal kochen möchtest.' : 'Versuch es mit einem anderen Suchbegriff.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {items.map((r) => <RecipeCard key={r.id} recipe={r} />)}
        </div>
      )}
      <div ref={sentinel} className="h-10" />
      {query.isFetchNextPageError && (
        <p className="text-center text-accent">
          Fehler beim Laden.{' '}
          <button type="button" className="underline" onClick={() => void query.fetchNextPage()}>
            Erneut versuchen
          </button>
        </p>
      )}
      {query.isFetchingNextPage && <p className="text-center text-muted">Laden…</p>}
      <ScrollTopButton />
    </>
  )
}
