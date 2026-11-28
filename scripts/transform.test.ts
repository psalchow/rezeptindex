import { describe, expect, it } from 'vitest';
import { parseDataTs, transformRecipe } from './transform.js';

describe('parseDataTs', () => {
  it('extracts the array', () => {
    expect(parseDataTs('export const recepies = [{"a":1}];')).toEqual([{ a: 1 }]);
  });
});

describe('transformRecipe', () => {
  const raw = {
    id: 'calibre_link-277', name: 'Salat', page: '18', continent: 'Europa', land: 'Belgien',
    zutaten: { portionen: 'Zutaten für 4 Personen:', zutaten: ['Salz', 'Pfeffer'] },
    image: '000477.jpg',
    zeiten: [{ text: 'Zubereitung: ca. 50 Minuten', time: '50', unit: 'Minuten' }],
    index: 'salat salz',
  };

  it('maps old format', () => {
    expect(transformRecipe(raw)).toEqual({
      id: 'calibre_link-277', name: 'Salat', page: 18, continent: 'Europa', land: 'Belgien',
      portions: 'Zutaten für 4 Personen:', ingredients: ['Salz', 'Pfeffer'],
      times: [{ text: 'Zubereitung: ca. 50 Minuten', time: '50', unit: 'Minuten' }],
      image: '000477.jpg', index: 'salat salz',
    });
  });

  it('collapses whitespace in name/land/continent', () => {
    const r = transformRecipe({ ...raw, name: '  A \n  B ', land: 'X\n   Y', continent: 'Australien/Neuseeland und Pazifische\n            Inseln' });
    expect(r.continent).toBe('Australien/Neuseeland und Pazifische Inseln');
    expect(r.name).toBe('A B');
    expect(r.land).toBe('X Y');
  });

  it('defaults missing times/ingredients', () => {
    const { zeiten, zutaten, ...rest } = raw;
    const r = transformRecipe(rest);
    expect(r.times).toEqual([]);
    expect(r.ingredients).toEqual([]);
    expect(r.portions).toBe('');
  });
});
