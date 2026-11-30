import { BookmarkIcon, SearchIcon } from './Icons'

export default function SearchBar({
  value, onChange, bookmarked, onBookmarked,
}: { value: string; onChange: (v: string) => void; bookmarked: boolean; onBookmarked: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <SearchIcon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Rezept, Zutat, Land …"
          aria-label="Suchen"
          className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 shadow-sm outline-none transition placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </div>
      <button
        type="button"
        aria-pressed={bookmarked}
        onClick={() => onBookmarked(!bookmarked)}
        title="Nur Lesezeichen (möchte ich kochen)"
        className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2.5 text-sm font-medium shadow-sm transition ${
          bookmarked
            ? 'border-accent bg-accent text-white'
            : 'border-line bg-surface text-ink/80 hover:border-accent/60 hover:text-accent'
        }`}
      >
        <BookmarkIcon size={16} filled={bookmarked} />
        <span className="hidden sm:inline">Möchte ich kochen</span>
        <span className="sm:hidden">Merkliste</span>
      </button>
    </div>
  )
}
