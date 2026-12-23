import type { Id } from '../../convex/_generated/dataModel';
import type { Recipe } from '../../types';
import { DEMO_RECIPE } from '../../components/addRecipe/shareDemo/demoData';
import lachsImage from '../assets/lachs.webp';

/** Rezept der Labor-Rezeptseite: gleicher Inhalt wie in der Teilen-Anleitung, ohne Login und Datenbank. */
export const labRecipe: Recipe = {
  ...DEMO_RECIPE,
  _id: 'lab_lachs' as Id<'recipes'>,
  image: lachsImage,
  sourceUrl: 'https://www.instagram.com/',
  isFavorite: true,
};
