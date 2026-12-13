/**
 * v0 = Original: die echte Einkaufslisten-Ansicht (components/shopping/ShoppingListView) mit Testdaten statt Convex.
 * Folgt dem App-Stand automatisch. Speichern wirkt nur lokal; neu laden setzt die Liste zurück.
 * Nicht verändern: Neue Ideen gehören in v1.
 */
import React, { useRef, useState } from 'react';
import ShoppingListView, { type ShoppingMode } from '../../../components/shopping/ShoppingListView';
import type { ShoppingListViewItem } from '../../../utils/shoppingListView';
import { LAB_RECIPES, LAB_SHOPPING } from '../../fixtures/tabs';

const RECIPES = Object.values(LAB_RECIPES);
const RECENTS = ['Bananen', 'Butter', 'Joghurt', 'Kaffee', 'Zwiebeln', 'Knoblauch', 'Toastbrot', 'Äpfel', 'Käse', 'Tomaten'];

const ShoppingV0: React.FC = () => {
  const [items, setItems] = useState<ShoppingListViewItem[]>(LAB_SHOPPING);
  const [mode, setMode] = useState<ShoppingMode>('sections');
  const nextId = useRef(0);

  return (
    <ShoppingListView
      items={items}
      recipes={RECIPES}
      mode={mode}
      onModeChange={setMode}
      onSetChecked={(ids, checked) => setItems((list) => list.map((i) => (ids.includes(i._id) ? { ...i, checked } : i)))}
      onQuickAdd={(name, amount) =>
        setItems((list) => {
          const key = name.toLowerCase();
          const own = list.find((i) => i.key === key && !i.recipeId);
          if (own) return list.map((i) => (i === own ? { ...i, checked: false, amount: amount ?? i.amount } : i));
          return [...list, { _id: `lab_item_new_${++nextId.current}`, name, amount, key, checked: false, createdAt: Date.now() }];
        })
      }
      onUpdate={(id, name, amount) => setItems((list) => list.map((i) => (i._id === id ? { ...i, name, amount } : i)))}
      onRemove={(removed) => setItems((list) => list.filter((i) => !removed.some((r) => r._id === i._id)))}
      emptyPath="/lab"
      recentsKey="cookly.lab.shopping.recents"
      initialRecents={RECENTS}
    />
  );
};

export default ShoppingV0;
