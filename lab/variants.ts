import type React from 'react';
import type { Recipe } from '../types';
import RecipeV0 from './recipe/v0/RecipeV0';
import RecipeV1 from './recipe/v1/RecipeV1';
import FavoritesV0 from './favorites/v0/FavoritesV0';
import WeeklyV0 from './weekly/v0/WeeklyV0';
import ShoppingV0 from './shopping/v0/ShoppingV0';
import ProfileV0 from './profile/v0/ProfileV0';
import SubscribeV0 from './subscribe/v0/SubscribeV0';
import ImportV0 from './import/v0/ImportV0';
import AddV0 from './add/v0/AddV0';
import AddBackdrop from './add/shared/AddBackdrop';
import CategoriesV0 from './categories/v0/CategoriesV0';
import LoginV0 from './login/v0/LoginV0';

export type LabVariant = {
  id: string;
  title: string;
  /** Eine Zeile: Was ist an dieser Variante anders? */
  note: string;
  /** Tab-Screens ignorieren `recipe`; sie holen ihre Testdaten aus lab/fixtures/tabs.ts. */
  Component: React.FC<{ recipe: Recipe }>;
  /** Plus-Vorschau als Dialog über dem aktiven Tab. */
  AddSheet?: React.FC<{ onClose: () => void }>;
};

export type LabScreenDef = {
  id: string;
  title: string;
  /** Hintergrund hinter dem Screen, damit kurze Seiten wie in der App aussehen. */
  background: string;
  /** Umschaltbare Zustände für alle Varianten, z. B. Free/Pro; landen als ?query in der Adresse. */
  states?: { label: string; search: string }[];
  variants: LabVariant[];
};

const ORIGINAL = 'Wie die App heute. Nicht verändern.';
const WORKING = 'Kopie von v0 (Stand 09.11.2026), hier bauen wir weiter.';
const PLAN_STATES = [
  { label: 'Free', search: '' },
  { label: 'Pro', search: '?plan=pro' },
  { label: 'Pro gekündigt', search: '?plan=canceled' },
  { label: 'Zahlung offen', search: '?plan=past_due' },
];

const QUOTA_STATES = [
  { label: 'Neues Konto', search: '' },
  { label: 'Bestandskonto', search: '?quota=existing' },
  { label: 'Mit Bonus', search: '?quota=bonus' },
  { label: 'Aufgebraucht', search: '?quota=empty' },
  ...PLAN_STATES.slice(1),
];

/** v0 ist der abgenommene Stand. Nur echte Entwürfe als v1+ ergänzen.
 * Nach Abnahme v0 ersetzen, erledigte Entwürfe entfernen und Zustände unter states führen. */
export const LAB_SCREENS: LabScreenDef[] = [
  {
    id: 'recipe',
    title: 'Rezeptseite',
    background: 'bg-white',
    states: [
      { label: 'Instagram', search: '' },
      { label: 'TikTok', search: '?src=tiktok' },
      { label: 'Facebook', search: '?src=facebook' },
      { label: 'Website', search: '?src=web' },
    ],
    variants: [
      { id: 'v0', title: 'Original', note: ORIGINAL, Component: RecipeV0 },
      { id: 'v1', title: 'Arbeitsstand', note: WORKING, Component: RecipeV1 },
    ],
  },
  {
    id: 'menu',
    title: 'Menü',
    background: 'bg-background-light dark:bg-background-dark',
    variants: [
      { id: 'v0', title: 'Standard', note: 'Hellgraue Glasleiste ohne Text in Kartenbreite, mit mintgrünem Blasenrand und animierten Icons.', Component: ShoppingV0 },
    ],
  },
  {
    id: 'favorites',
    title: 'Favoriten',
    background: 'bg-background-light dark:bg-background-dark',
    variants: [
      { id: 'v0', title: 'Original', note: 'Die echte App-Ansicht mit Testdaten. Nicht verändern.', Component: FavoritesV0 },
    ],
  },
  {
    id: 'weekly',
    title: 'Wochenplan',
    background: 'bg-background-light dark:bg-background-dark',
    variants: [
      { id: 'v0', title: 'Original', note: 'Die echte App-Ansicht mit Testdaten. Nicht verändern.', Component: WeeklyV0 },
    ],
  },
  {
    id: 'shopping',
    title: 'Einkaufsliste',
    background: 'bg-background-light dark:bg-background-dark',
    variants: [
      { id: 'v0', title: 'Original', note: 'Die echte App-Ansicht mit Testdaten. Nicht verändern.', Component: ShoppingV0 },
    ],
  },
  {
    id: 'profile',
    title: 'Profil',
    background: 'bg-muted',
    states: QUOTA_STATES,
    variants: [
      { id: 'v0', title: 'Standard', note: 'Begrüßung, Importkontingent, „Mein Account“ und „Feedback und Hilfe“.', Component: ProfileV0 },
    ],
  },
  {
    id: 'subscribe',
    title: 'Upgrade',
    background: 'bg-background',
    states: [...QUOTA_STATES, { label: 'Kauf erfolgreich', search: '?success=true' }],
    variants: [
      { id: 'v0', title: 'Standard', note: 'Aktuelle Pro-Seite mit simuliertem Kauf.', Component: SubscribeV0 },
    ],
  },
  {
    id: 'import',
    title: 'Import',
    background: 'bg-white',
    states: [
      { label: 'Instagram (≈11 s)', search: '' },
      { label: 'Instagram langsam (≈28 s)', search: '?s=slow' },
      { label: 'Webseite (≈6 s)', search: '?s=web' },
      { label: 'Kein Rezept', search: '?s=error' },
      { label: 'Limit erreicht', search: '?s=limit' },
    ],
    variants: [
      { id: 'v0', title: 'Original', note: 'Live-Rezeptseite mit Fortschritts-Card, echte Komponenten aus components/import (seit 10.11.2026). Nicht verändern.', Component: ImportV0 },
    ],
  },
  {
    id: 'add',
    title: 'Plus-Button',
    background: 'bg-background-light dark:bg-background-dark',
    states: [
      { label: 'Android', search: '' },
      { label: 'iOS', search: '?os=ios' },
    ],
    variants: [
      { id: 'v0', title: 'Original', note: 'Bottom-Sheet nach Quelle wie in der App seit 13.11.2026 (components/addRecipe). Echte Teilen-Demo und echtes Formular, Speichern und Scan nur als Hinweis. Nicht verändern.', Component: AddBackdrop, AddSheet: AddV0 },
    ],
  },
  {
    id: 'categories',
    title: 'Kategorien',
    background: 'bg-background-light dark:bg-background-dark',
    variants: [
      { id: 'v0', title: 'Original', note: 'Markup aus pages/CategoriesPage (15.11.2026) mit Testdaten statt Convex.', Component: CategoriesV0 },
    ],
  },
  {
    id: 'login',
    title: 'Login',
    background: 'bg-[#f9fafb] dark:bg-[#1f2937]',
    states: [
      { label: 'Anmelden · Zuletzt Apple', search: '' },
      { label: 'Anmelden · Zuletzt Google', search: '?screen=signin&last=google' },
      { label: 'Anmelden · Zuletzt E-Mail', search: '?screen=signin&last=password' },
      { label: 'Anmelden · Neues Gerät', search: '?screen=signin&last=none' },
      { label: 'Passwort vergessen · Zuletzt Apple', search: '?screen=forgot&last=apple' },
      { label: 'Passwort vergessen · Neues Gerät', search: '?screen=forgot&last=none' },
      { label: 'Registrieren · Zuletzt Apple', search: '?screen=signup&last=apple' },
      { label: 'Registrieren · Neues Gerät', search: '?screen=signup&last=none' },
    ],
    variants: [
      { id: 'v0', title: 'Standard', note: 'Aktuelle Anmeldung mit „Zuletzt genutzt“-Pille und Kontohinweisen bei Passwort vergessen und Registrieren.', Component: LoginV0 },
    ],
  },
];
