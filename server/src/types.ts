export interface RecipeTime { text: string; time: string; unit: string }
export interface Recipe {
  id: string; name: string; page: number; continent: string; land: string;
  portions: string; ingredients: string[]; times: RecipeTime[]; image: string; index: string
}
export interface RecipeSummary {
  id: string; name: string; page: number; continent: string; land: string;
  image: string; bookmarked: boolean; cookedCount: number
}
export interface CookedEntry { id: number; cookedOn: string; note: string }
export interface RecipeDetail extends Omit<Recipe, 'index'> { bookmarked: boolean; cooked: CookedEntry[] }
export interface RecipePage { total: number; items: RecipeSummary[] }
