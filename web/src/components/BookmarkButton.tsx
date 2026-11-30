import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { api, type RecipeDetail, type RecipePage } from '../api'
import { BookmarkIcon } from './Icons'

export default function BookmarkButton({
  recipeId, bookmarked, size = 22,
}: { recipeId: string; bookmarked: boolean; size?: number }) {
  const qc = useQueryClient()
  const mutation = useMutation({
    mutationFn: (on: boolean) => api.setBookmark(recipeId, on),
    onMutate: async (on) => {
      await qc.cancelQueries({ queryKey: ['recipes'] })
      await qc.cancelQueries({ queryKey: ['recipe', recipeId] })
      const lists = qc.getQueriesData<InfiniteData<RecipePage>>({ queryKey: ['recipes'] })
      const detail = qc.getQueryData<RecipeDetail>(['recipe', recipeId])
      qc.setQueriesData<InfiniteData<RecipePage>>({ queryKey: ['recipes'] }, (d) =>
        d && {
          ...d,
          pages: d.pages.map((p) => ({
            ...p,
            items: p.items.map((r) => (r.id === recipeId ? { ...r, bookmarked: on } : r)),
          })),
        })
      qc.setQueryData<RecipeDetail>(['recipe', recipeId], (d) => d && { ...d, bookmarked: on })
      return { lists, detail }
    },
    onError: (_e, _on, ctx) => {
      ctx?.lists.forEach(([key, data]) => qc.setQueryData(key, data))
      if (ctx?.detail) qc.setQueryData(['recipe', recipeId], ctx.detail)
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['recipes'] })
      void qc.invalidateQueries({ queryKey: ['recipe', recipeId] })
    },
  })

  return (
    <button
      type="button"
      aria-label={bookmarked ? 'Lesezeichen entfernen' : 'Lesezeichen setzen'}
      aria-pressed={bookmarked}
      title={bookmarked ? 'Möchte ich kochen – entfernen' : 'Möchte ich kochen'}
      onClick={(e) => {
        e.stopPropagation()
        e.preventDefault()
        mutation.mutate(!bookmarked)
      }}
      className={`shrink-0 rounded-full p-2 transition hover:bg-accent-soft ${bookmarked ? 'text-accent' : 'text-muted/60 hover:text-accent'}`}
    >
      <BookmarkIcon size={size} filled={bookmarked} />
    </button>
  )
}
