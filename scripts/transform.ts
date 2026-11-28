import type { Recipe, RecipeTime } from '../server/src/types.js';

const clean = (v: unknown): string => String(v ?? '').replace(/\s+/g, ' ').trim();

export function parseDataTs(source: string): unknown[] {
  const start = source.indexOf('[');
  const end = source.lastIndexOf(']');
  if (start < 0 || end < start) throw new Error('no array found in data source');
  const parsed: unknown = JSON.parse(source.slice(start, end + 1));
  if (!Array.isArray(parsed)) throw new Error('data source is not an array');
  return parsed;
}

export function transformRecipe(raw: unknown): Recipe {
  const r = (raw ?? {}) as Record<string, any>;
  const times: RecipeTime[] = Array.isArray(r.zeiten)
    ? r.zeiten.map((t: any) => ({ text: clean(t?.text), time: clean(t?.time), unit: clean(t?.unit) }))
    : [];
  const ingredients: string[] = Array.isArray(r.zutaten?.zutaten) ? r.zutaten.zutaten.map(clean) : [];
  return {
    id: String(r.id),
    name: clean(r.name),
    page: Number(r.page),
    continent: clean(r.continent),
    land: clean(r.land),
    portions: clean(r.zutaten?.portionen),
    ingredients,
    times,
    image: String(r.image ?? ''),
    index: String(r.index ?? ''),
  };
}
