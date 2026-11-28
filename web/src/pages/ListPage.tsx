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

  return (
    <>
      <div className="sticky top-[52px] z-10 -mx-4 -mt-4 mb-4 space-y-2 bg-gray-50 px-4 py-3 shadow-sm">
        <h1 className="text-lg font-semibold">{total === undefined ? 'Rezepte' : `${total} ${total === 1 ? 'Rezept' : 'Rezepte'}`}</h1>
        <SearchBar value={text} onChange={setText} bookmarked={bookmarked} onBookmarked={setBookmarked} />
      </div>
      {query.isPending ? (
        <p className="text-center text-gray-500">Laden…</p>
      ) : query.isError && !query.data ? (
        <p className="text-center text-red-600">Fehler beim Laden.</p>
      ) : items.length === 0 ? (
        <p className="text-center text-gray-500">Keine Rezepte gefunden</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((r) => <RecipeCard key={r.id} recipe={r} />)}
        </div>
      )}
      <div ref={sentinel} className="h-10" />
      {query.isFetchNextPageError && (
        <p className="text-center text-red-600">
          Fehler beim Laden.{' '}
          <button type="button" className="underline" onClick={() => void query.fetchNextPage()}>
            Erneut versuchen
          </button>
        </p>
      )}
      {query.isFetchingNextPage && <p className="text-center text-gray-500">Laden…</p>}
      <ScrollTopButton />
    </>
  )
}
