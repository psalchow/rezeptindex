export default function SearchBar({
  value, onChange, bookmarked, onBookmarked,
}: { value: string; onChange: (v: string) => void; bookmarked: boolean; onBookmarked: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Suchen…"
        aria-label="Suchen"
        className="min-w-0 flex-1 rounded border border-gray-300 bg-white px-3 py-2"
      />
      <label className="flex items-center gap-2 whitespace-nowrap text-sm">
        <input type="checkbox" checked={bookmarked} onChange={(e) => onBookmarked(e.target.checked)} />
        Lesezeichen
      </label>
    </div>
  )
}
