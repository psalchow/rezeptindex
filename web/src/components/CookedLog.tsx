import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type CookedEntry } from '../api'
import { formatDe, todayIso } from '../lib/date'
import { PencilIcon, TrashIcon } from './Icons'

const field = 'rounded-xl border border-line bg-paper/60 px-3 py-2 outline-none transition focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/15'
const primaryBtn = 'rounded-full bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-50'
const secondaryBtn = 'rounded-full border border-line px-4 py-2 text-sm font-medium text-ink/80 transition hover:bg-paper disabled:opacity-50'
const iconBtn = 'rounded-full p-2 text-muted transition hover:bg-paper hover:text-ink disabled:opacity-50'

function EntryForm({ initialDate, initialNote, submitLabel, pending, onSubmit, onCancel }: {
  initialDate: string; initialNote: string; submitLabel: string; pending: boolean
  onSubmit: (cookedOn: string, note: string) => void; onCancel?: () => void
}) {
  const [date, setDate] = useState(initialDate)
  const [note, setNote] = useState(initialNote)
  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(e) => {
        e.preventDefault()
        if (date) onSubmit(date, note.trim())
      }}
    >
      <input type="date" required aria-label="Datum" value={date} onChange={(e) => setDate(e.target.value)}
        className={`${field} w-fit`} />
      <textarea aria-label="Notiz (optional)" placeholder="Notiz (optional)" rows={2} value={note}
        onChange={(e) => setNote(e.target.value)} className={field} />
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryBtn}>{submitLabel}</button>
        {onCancel && (
          <button type="button" disabled={pending} onClick={onCancel} className={secondaryBtn}>Abbrechen</button>
        )}
      </div>
    </form>
  )
}

export default function CookedLog({ recipeId, entries }: { recipeId: string; entries: CookedEntry[] }) {
  const qc = useQueryClient()
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formKey, setFormKey] = useState(0)
  const done = () => {
    void qc.invalidateQueries({ queryKey: ['recipe', recipeId] })
    void qc.invalidateQueries({ queryKey: ['recipes'] })
  }
  const add = useMutation({
    mutationFn: (v: { cookedOn: string; note: string }) => api.addCooked(recipeId, v.cookedOn, v.note),
    onSuccess: () => { setFormKey((k) => k + 1); done() },
  })
  const update = useMutation({
    mutationFn: (v: { id: number; cookedOn: string; note: string }) => api.updateCooked(v.id, v.cookedOn, v.note),
    onSuccess: () => { setEditingId(null); done() },
  })
  const remove = useMutation({ mutationFn: (id: number) => api.deleteCooked(id), onSuccess: done })
  const busy = add.isPending || update.isPending || remove.isPending
  const failed = add.isError || update.isError || remove.isError

  const sorted = [...entries].sort((a, b) => b.cookedOn.localeCompare(a.cookedOn) || b.id - a.id)

  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl font-semibold text-ink">Kochprotokoll</h2>
      <p className="mt-1 text-sm text-muted">Wann hast du das Rezept gekocht, und wie war es?</p>
      <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <EntryForm key={formKey} initialDate={todayIso()} initialNote="" submitLabel="Als gekocht eintragen" pending={busy}
          onSubmit={(cookedOn, note) => add.mutate({ cookedOn, note })} />
      </div>
      {failed && <p role="alert" className="mt-3 text-sm text-accent">Aktion fehlgeschlagen. Bitte erneut versuchen.</p>}
      {sorted.length === 0 ? (
        <p className="mt-5 text-sm italic text-muted">Noch nie gekocht.</p>
      ) : (
        <ol className="mt-6 border-l-2 border-herb/25 pl-5">
          {sorted.map((e) => (
            <li key={e.id} className="relative pb-5 last:pb-0">
              <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-surface bg-herb" aria-hidden="true" />
              {editingId === e.id ? (
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <EntryForm initialDate={e.cookedOn} initialNote={e.note} submitLabel="Speichern" pending={busy}
                    onSubmit={(cookedOn, note) => update.mutate({ id: e.id, cookedOn, note })}
                    onCancel={() => setEditingId(null)} />
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-serif text-lg font-medium text-ink">{formatDe(e.cookedOn)}</div>
                    {e.note && <p className="mt-0.5 whitespace-pre-wrap text-ink/80">{e.note}</p>}
                  </div>
                  <div className="-mr-2 flex shrink-0">
                    <button type="button" disabled={busy} className={iconBtn} aria-label="Bearbeiten" title="Bearbeiten"
                      onClick={() => { update.reset(); setEditingId(e.id) }}><PencilIcon /></button>
                    <button type="button" disabled={busy} className={`${iconBtn} hover:text-accent`} aria-label="Löschen" title="Löschen"
                      onClick={() => { if (window.confirm('Eintrag löschen?')) remove.mutate(e.id) }}><TrashIcon /></button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
