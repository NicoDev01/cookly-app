/** v0 = die echte App-Ansicht (FavoritesView) mit Testdaten und lokalem Zustand statt Convex. Nicht verändern. */
import React, { useState } from 'react';
import FavoritesView, { type FavoriteRecipe } from '../../../components/favorites/FavoritesView';
import { useNotification } from '../../../contexts/NotificationContext';
import { LAB_FAVORITES, getLabWeek } from '../../fixtures/tabs';
import { plannedLabels } from '../../../utils/favoritesView';
import { fromDateString, mondayOf, shortDay, toDateString } from '../../../utils/weekPlan';

const today = new Date();
const LAB_PLANNED = plannedLabels(
  getLabWeek(mondayOf(today)).map((m) => ({ recipeId: m.recipe._id, date: m.date, scope: m.scope })),
  toDateString(today),
  (date) => shortDay(fromDateString(date)),
);

const FavoritesV0: React.FC = () => {
  const { showToast } = useNotification();
  const [recipes, setRecipes] = useState<FavoriteRecipe[]>(LAB_FAVORITES);
  const [onList, setOnList] = useState<Set<string>>(new Set());

  return (
    <FavoritesView
      recipes={recipes}
      onUnfavorite={(recipe) => setRecipes((list) => list.filter((r) => r._id !== recipe._id))}
      onPlan={(recipe) => showToast(`Labor: Hier öffnet sich „Einplanen“ für ${recipe.title}`)}
      onAddToShopping={async (recipe) => {
        if (onList.has(recipe._id)) return false;
        setOnList((set) => new Set(set).add(recipe._id));
        return true;
      }}
      storageKey="cookly.lab.favorites.v0"
      emptyPath="/lab"
      plannedLabels={LAB_PLANNED}
      searchAllPath="/lab"
    />
  );
};

export default FavoritesV0;
