import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type CookedEntry } from '../api'
import { formatDe, todayIso } from '../lib/date'

const field = 'rounded border border-gray-300 px-2 py-1'
const primaryBtn = 'rounded bg-primary px-3 py-1 text-white disabled:opacity-50'
const secondaryBtn = 'rounded border border-gray-300 px-3 py-1 disabled:opacity-50'

function EntryForm({ initialDate, initialNote, submitLabel, pending, onSubmit, onCancel }: {
  initialDate: string; initialNote: string; submitLabel: string; pending: boolean
  onSubmit: (cookedOn: string, note: string) => void; onCancel?: () => void
}) {
  const [date, setDate] = useState(initialDate)
  const [note, setNote] = useState(initialNote)
  return (
    <form
      className="flex flex-col gap-2"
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
    <section className="mt-8">
      <h2 className="mb-3 text-xl font-semibold">Gekocht</h2>
      <EntryForm key={formKey} initialDate={todayIso()} initialNote="" submitLabel="Gekocht!" pending={busy}
        onSubmit={(cookedOn, note) => add.mutate({ cookedOn, note })} />
      {failed && <p role="alert" className="mt-2 text-red-600">Aktion fehlgeschlagen. Bitte erneut versuchen.</p>}
      {sorted.length === 0 ? (
        <p className="mt-4 text-gray-500">Noch nie gekocht.</p>
      ) : (
        <ul className="mt-4 divide-y divide-gray-200">
          {sorted.map((e) => (
            <li key={e.id} className="py-3">
              {editingId === e.id ? (
                <EntryForm initialDate={e.cookedOn} initialNote={e.note} submitLabel="Speichern" pending={busy}
                  onSubmit={(cookedOn, note) => update.mutate({ id: e.id, cookedOn, note })}
                  onCancel={() => setEditingId(null)} />
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{formatDe(e.cookedOn)}</div>
                    {e.note && <p className="whitespace-pre-wrap text-gray-700">{e.note}</p>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" disabled={busy} className={secondaryBtn}
                      onClick={() => { update.reset(); setEditingId(e.id) }}>Bearbeiten</button>
                    <button type="button" disabled={busy} className={secondaryBtn}
                      onClick={() => { if (window.confirm('Eintrag löschen?')) remove.mutate(e.id) }}>Löschen</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
