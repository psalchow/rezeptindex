/** "Zubereitung: ca. 50 Minuten" -> { label: 'Zubereitung', value: 'ca. 50 Minuten' } */
export function splitTime(text: string): { label: string; value: string } {
  const i = text.indexOf(':')
  if (i < 0) return { label: '', value: text.trim() }
  return { label: text.slice(0, i).trim(), value: text.slice(i + 1).trim() }
}

/** "Zutaten für 4 Personen:" -> "für 4 Personen" */
export function portionsLabel(portions: string): string {
  return portions.replace(/^Zutaten\s+/i, '').replace(/:\s*$/, '').trim()
}

/** Zwischenüberschrift in der Zutatenliste, z. B. "Für die Sauce:" */
export function isSubheading(ingredient: string): boolean {
  return /:\s*$/.test(ingredient)
}
