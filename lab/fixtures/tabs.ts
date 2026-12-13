import type { Id } from '../../convex/_generated/dataModel';
import type { ShoppingListViewItem } from '../../utils/shoppingListView';
import shakshukaImage from '../assets/shakshuka.webp';
import carbonaraImage from '../assets/carbonara.webp';
import bowlImage from '../assets/bowl.webp';
import tiramisuImage from '../assets/tiramisu.webp';
import schnitzelImage from '../assets/schnitzel.webp';
import lachsImage from '../assets/lachs.webp';
import pancakesImage from '../assets/pancakes.webp';

/** Feste Testdaten für die Tab-Screens im Labor: kein Login, keine Datenbank. */

export type LabRecipePreview = {
  _id: Id<'recipes'>;
  title: string;
  category: string;
  image?: string;
  imageAlt?: string;
  imageBlurhash?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAspectRatio?: number;
  sourceImageUrl?: string;
  prepTimeMinutes: number;
  difficulty: 'Einfach' | 'Mittel' | 'Schwer';
  portions: number;
  isFavorite: boolean;
  createdAt?: number;
  favoritedAt?: number;
};

const recipe = (id: string, rest: Omit<LabRecipePreview, '_id'>): LabRecipePreview => ({
  _id: `lab_${id}` as Id<'recipes'>,
  ...rest,
});

export const LAB_RECIPES = {
  shakshuka: recipe('shakshuka', { title: 'Shakshuka', category: 'Frühstück', image: shakshukaImage, prepTimeMinutes: 30, difficulty: 'Einfach', portions: 2, isFavorite: true }),
  carbonara: recipe('carbonara', { title: 'Spaghetti Carbonara', category: 'Pasta', image: carbonaraImage, prepTimeMinutes: 20, difficulty: 'Einfach', portions: 2, isFavorite: true, favoritedAt: 2 }),
  bowl: recipe('bowl', { title: 'Buddha Bowl mit Quinoa und Kichererbsen', category: 'Vegetarisch', image: bowlImage, prepTimeMinutes: 25, difficulty: 'Einfach', portions: 2, isFavorite: true }),
  tiramisu: recipe('tiramisu', { title: 'Tiramisu', category: 'Dessert', image: tiramisuImage, prepTimeMinutes: 40, difficulty: 'Mittel', portions: 6, isFavorite: true }),
  schnitzel: recipe('schnitzel', { title: 'Wiener Schnitzel mit Kartoffelsalat', category: 'Fleisch', image: schnitzelImage, prepTimeMinutes: 50, difficulty: 'Mittel', portions: 4, isFavorite: true, favoritedAt: 3 }),
  lachs: recipe('lachs', { title: 'Glasierter Lachs mit Brokkoli', category: 'Fisch', image: lachsImage, prepTimeMinutes: 25, difficulty: 'Einfach', portions: 2, isFavorite: true, favoritedAt: 4 }),
  pancakes: recipe('pancakes', { title: 'Pancakes mit Blaubeeren', category: 'Frühstück', image: pancakesImage, prepTimeMinutes: 20, difficulty: 'Einfach', portions: 4, isFavorite: false }),
  linsen: recipe('linsen', { title: 'Rote-Linsen-Dal', category: 'Vegetarisch', prepTimeMinutes: 35, difficulty: 'Einfach', portions: 4, isFavorite: true }),
  ofengemuese: recipe('ofengemuese', { title: 'Ofengemüse mit Feta', category: 'Vegetarisch', prepTimeMinutes: 45, difficulty: 'Einfach', portions: 3, isFavorite: true }),
  chili: recipe('chili', { title: 'Chili sin Carne', category: 'Vegetarisch', prepTimeMinutes: 40, difficulty: 'Einfach', portions: 4, isFavorite: true }),
  risotto: recipe('risotto', { title: 'Zitronen-Risotto', category: 'Pasta', prepTimeMinutes: 35, difficulty: 'Mittel', portions: 2, isFavorite: true }),
};

/** Favoriten-Tab: alle Rezepte mit Herz, neueste zuerst. */
export const LAB_FAVORITES: LabRecipePreview[] = Object.values(LAB_RECIPES).filter((r) => r.isFavorite);

export type LabMeal = {
  mealId: Id<'weeklyMeals'>;
  date: string;
  scope: 'day' | 'week';
  recipe: LabRecipePreview;
};

const toDateString = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Wochenplan: Gerichte nur in der aktuellen Woche, damit das Labor immer gefüllt startet. */
export const getLabWeek = (weekStart: Date): LabMeal[] => {
  const today = new Date();
  const currentMonday = new Date(today);
  currentMonday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  if (toDateString(currentMonday) !== toDateString(weekStart)) return [];

  const day = (offset: number) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + offset);
    return toDateString(d);
  };
  const meal = (id: string, offset: number, r: LabRecipePreview, scope: 'day' | 'week' = 'day'): LabMeal => ({
    mealId: `lab_meal_${id}` as Id<'weeklyMeals'>,
    date: day(offset),
    scope,
    recipe: r,
  });
  return [
    meal('1', 0, LAB_RECIPES.carbonara),
    meal('2', 1, LAB_RECIPES.bowl),
    meal('3', 2, LAB_RECIPES.lachs),
    meal('4', 3, LAB_RECIPES.shakshuka),
    meal('5', 4, LAB_RECIPES.schnitzel),
    meal('6', 5, LAB_RECIPES.pancakes),
    meal('7', 0, LAB_RECIPES.tiramisu, 'week'),
  ];
};

const item = (id: string, name: string, amount: string | undefined, source?: LabRecipePreview, checked = false): ShoppingListViewItem => ({
  _id: `lab_item_${id}`,
  name,
  amount,
  key: name.toLowerCase(),
  checked,
  createdAt: 0,
  recipeId: source?._id,
  recipeTitle: source?.title,
});

/** Einkaufsliste: Zutaten aus drei Rezepten plus zwei freie Einträge, zwei davon schon abgehakt. */
export const LAB_SHOPPING: ShoppingListViewItem[] = [
  item('1', 'Spaghetti', '200 g', LAB_RECIPES.carbonara),
  item('2', 'Guanciale', '100 g', LAB_RECIPES.carbonara),
  item('3', 'Eier', '3', LAB_RECIPES.carbonara, true),
  item('4', 'Parmesan', '50 g', LAB_RECIPES.carbonara),
  item('5', 'Lachsfilet', '2 Stück', LAB_RECIPES.lachs),
  item('6', 'Brokkoli', '1 Kopf', LAB_RECIPES.lachs),
  item('7', 'Sojasauce', '3 EL', LAB_RECIPES.lachs),
  item('8', 'Basmatireis', '150 g', LAB_RECIPES.lachs),
  item('9', 'Quinoa', '120 g', LAB_RECIPES.bowl),
  item('10', 'Avocado', '1', LAB_RECIPES.bowl),
  item('11', 'Kichererbsen', '1 Dose', LAB_RECIPES.bowl, true),
  item('12', 'Babyspinat', '1 Handvoll', LAB_RECIPES.bowl),
  item('13', 'Milch', '1 l'),
  item('14', 'Brot', undefined),
  // Doppelte Zutaten (Eier, Milch) zeigen, wie die Liste gleiche Einträge zusammenfasst.
  item('15', 'Eier', '2', LAB_RECIPES.pancakes),
  item('16', 'Milch', '300 ml', LAB_RECIPES.pancakes),
  item('17', 'Mehl', '200 g', LAB_RECIPES.pancakes),
  item('18', 'Blaubeeren', '125 g', LAB_RECIPES.pancakes),
];
