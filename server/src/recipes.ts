import { readFileSync } from 'node:fs'
import type { Recipe } from './types.js'

export class RecipeStore {
  private readonly byId = new Map<string, Recipe>()
  private readonly names: string[]

  constructor(private readonly recipes: Recipe[]) {
    for (const r of recipes) this.byId.set(r.id, r)
    this.names = recipes.map((r) => r.name.toLowerCase())
  }

  static fromFile(path: string): RecipeStore {
    return new RecipeStore(JSON.parse(readFileSync(path, 'utf8')) as Recipe[])
  }

  get(id: string): Recipe | undefined {
    return this.byId.get(id)
  }

  search(q: string, filterIds?: Set<string>): Recipe[] {
    const words = [...new Set(q.toLowerCase().split(/\s+/).filter(Boolean))]
    return this.recipes.filter((r, i) => {
      if (filterIds && !filterIds.has(r.id)) return false
      return words.every((w) => r.index.includes(w) || this.names[i].includes(w))
    })
  }
}
