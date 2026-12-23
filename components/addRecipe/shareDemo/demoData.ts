import type { Id } from '../../../convex/_generated/dataModel';
import type { Recipe } from '../../../types';

/** Feste Inhalte der Teilen-Anleitung: ein Beispielbeitrag und das Rezept, das Cookly daraus macht. */
export const DEMO_IMAGE = '/add-recipe/demo-lachs.webp';

export const DEMO_POST = {
  author: 'kochenmitlea',
  image: DEMO_IMAGE,
  caption: 'Glasierter Lachs in 25 Minuten 🍣 Mit Brokkoli, Reis und Honig-Soja-Sauce. Rezept unten 👇',
};

export const DEMO_RECIPE: Recipe = {
  _id: 'demo_lachs' as Id<'recipes'>,
  _creationTime: 0,
  isFavorite: false,
  title: 'Glasierter Lachs mit Brokkoli',
  category: 'Fisch',
  image: DEMO_IMAGE,
  prepTimeMinutes: 25,
  difficulty: 'Einfach',
  portions: 2,
  ingredients: [
    { amount: '2', name: 'Lachsfilets' },
    { amount: '1 Kopf', name: 'Brokkoli' },
    { amount: '150 g', name: 'Basmatireis' },
    { amount: '3 EL', name: 'Sojasauce' },
    { amount: '2 EL', name: 'Honig' },
    { amount: '2', name: 'Knoblauchzehen' },
    { amount: '1 Stück', name: 'Ingwer' },
    { amount: '1 EL', name: 'Sesam' },
    { amount: '2', name: 'Frühlingszwiebeln' },
  ],
  instructions: [
    { text: 'Basmatireis nach Packungsangabe kochen.' },
    { text: 'Knoblauch und Ingwer fein reiben, mit Sojasauce und Honig verrühren.' },
    { text: 'Lachsfilets mit der Sauce bestreichen und 12 Minuten bei 200 °C im Ofen backen.' },
    { text: 'Brokkoli in Röschen teilen und 5 Minuten dämpfen.' },
    { text: 'Alles anrichten, mit Sesam und Frühlingszwiebeln bestreuen.' },
  ],
};
