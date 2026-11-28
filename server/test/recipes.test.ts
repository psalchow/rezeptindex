import { describe, expect, it } from 'vitest'
import { RecipeStore } from '../src/recipes.js'
import type { Recipe } from '../src/types.js'

const mk = (id: string, name: string, index: string): Recipe => ({
  id, name, page: 1, continent: 'Europa', land: 'Deutschland', portions: '4',
  ingredients: [], times: [], image: `${id}.jpg`, index,
})

const store = new RecipeStore([
  mk('1', 'Bohnen-Eintopf', 'bohnen salz zwiebel'),
  mk('2', 'Überbackener Chicorée mit Schinken', 'chicorée schinken käse'),
  mk('3', 'Salat', 'salat salz'),
  mk('4', 'Crème brûlée', 'sahne zucker'),
])

describe('RecipeStore', () => {
  it('get liefert Rezept oder undefined', () => {
    expect(store.get('3')?.name).toBe('Salat')
    expect(store.get('999')).toBeUndefined()
  })

  it.each(['', '   '])('leere Suche %j liefert alle in Quellreihenfolge', (q) => {
    expect(store.search(q).map((r) => r.id)).toEqual(['1', '2', '3', '4'])
  })

  it('alle Wörter müssen vorkommen', () => {
    expect(store.search('Bohnen salz').map((r) => r.id)).toEqual(['1'])
    expect(store.search('salz').map((r) => r.id)).toEqual(['1', '3'])
    expect(store.search('bohnen käse')).toEqual([])
  })

  it('ist case-insensitiv', () => {
    expect(store.search('BOHNEN')).toEqual(store.search('bohnen'))
    expect(store.search('BOHNEN')).toHaveLength(1)
  })

  it('findet Umlaute im Namen', () => {
    expect(store.search('überbackener').map((r) => r.id)).toEqual(['2'])
    expect(store.search('crème').map((r) => r.id)).toEqual(['4'])
  })

  it('filterIds schränkt ein', () => {
    expect(store.search('salz', new Set(['3'])).map((r) => r.id)).toEqual(['3'])
    expect(store.search('', new Set(['2', '4'])).map((r) => r.id)).toEqual(['2', '4'])
  })
})
