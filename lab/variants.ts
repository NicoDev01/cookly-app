import type React from 'react';
import type { Recipe } from '../types';
import RecipeV0 from './recipe/v0/RecipeV0';
import RecipeV1 from './recipe/v1/RecipeV1';
import ProfileV0 from './profile/v0/ProfileV0';
import SubscribeV0 from './subscribe/v0/SubscribeV0';

export type LabVariant = {
  id: string;
  title: string;
  /** Eine Zeile: Was ist an dieser Variante anders? */
  note: string;
  /** Tab-Screens ignorieren `recipe`; sie holen ihre Testdaten aus lab/fixtures/tabs.ts. */
  Component: React.FC<{ recipe: Recipe }>;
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
    id: 'profile',
    title: 'Profil',
    background: 'bg-muted',
    states: QUOTA_STATES,
    variants: [
      { id: 'v0', title: 'Standard', note: 'Profil mit gemeinsamem Importkontingent.', Component: ProfileV0 },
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
];
