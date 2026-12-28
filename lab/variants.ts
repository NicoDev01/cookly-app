import type React from 'react';
import type { Recipe } from '../types';
import RecipeV0 from './recipe/v0/RecipeV0';
import RecipeV1 from './recipe/v1/RecipeV1';
import RecipeV2 from './recipe/v2/RecipeV2';
import FavoritesV0 from './favorites/v0/FavoritesV0';
import FavoritesV1 from './favorites/v1/FavoritesV1';
import WeeklyV0 from './weekly/v0/WeeklyV0';
import WeeklyV1 from './weekly/v1/WeeklyV1';
import ShoppingV0 from './shopping/v0/ShoppingV0';
import ShoppingV1 from './shopping/v1/ShoppingV1';
import ProfileV0 from './profile/v0/ProfileV0';
import SubscribeV0 from './subscribe/v0/SubscribeV0';
import ImportV0 from './import/v0/ImportV0';
import AddV0 from './add/v0/AddV0';
import AddBackdrop from './add/shared/AddBackdrop';
import SocialV0 from './social/v0/SocialV0';
import { OverlayCard, OverlaySystem } from './overlay/OverlayDemo';
import CategoriesV0 from './categories/v0/CategoriesV0';
import EmptyV0 from './empty/EmptyV0';
import ActivationRecipePreview from './activation/ActivationRecipePreview';
import LoginV0 from './login/v0/LoginV0';
import OnboardingPreview from './onboarding/OnboardingPreview';
import { UpdateBanner, UpdateReady, UpdateSheet } from './update/UpdatePreview';
import { RequiredBell, RequiredHello, RequiredPro, RequiredSetup } from './update/RequiredUpdatePreview';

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
      { id: 'v2', title: 'Quelle im Bild', note: 'Wie v1, aber die Quelle sitzt als Pille unten links im Bild (Plattform + Name + Pfeil); Meta-Zeile nur noch Portionen und Kochmodus.', Component: RecipeV2 },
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
      { id: 'v1', title: 'Arbeitsstand', note: 'Stand der neuen v0 (10.11.2026), hier bauen wir weiter.', Component: FavoritesV1 },
    ],
  },
  {
    id: 'weekly',
    title: 'Wochenplan',
    background: 'bg-background-light dark:bg-background-dark',
    variants: [
      { id: 'v0', title: 'Original', note: 'Die echte App-Ansicht mit Testdaten. Nicht verändern.', Component: WeeklyV0 },
      { id: 'v1', title: 'Arbeitsstand', note: 'Stand der neuen v0 (09.11.2026), hier bauen wir weiter.', Component: WeeklyV1 },
    ],
  },
  {
    id: 'shopping',
    title: 'Einkaufsliste',
    background: 'bg-background-light dark:bg-background-dark',
    variants: [
      { id: 'v0', title: 'Original', note: 'Die echte App-Ansicht mit Testdaten. Nicht verändern.', Component: ShoppingV0 },
      { id: 'v1', title: 'Arbeitsstand', note: 'Stand der neuen v0 (09.11.2026), hier bauen wir weiter.', Component: ShoppingV1 },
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
    id: 'social',
    title: 'Teilen-Wege',
    background: 'bg-black',
    states: [
      { label: 'Instagram', search: '?p=instagram' },
      { label: 'TikTok', search: '?p=tiktok' },
      { label: 'Facebook', search: '?p=facebook' },
      { label: 'Teilen-Blatt', search: '?p=instagram&layer=system' },
    ],
    variants: [
      { id: 'v0', title: 'Original', note: 'Ein Teilen-Weg aus components/addRecipe/shareDemo als ganzer Bildschirm (für Standbilder und Filme).', Component: SocialV0 },
    ],
  },
  {
    id: 'overlay',
    title: 'Import-Overlay (iOS)',
    background: 'bg-black',
    states: [
      { label: 'TikTok (≈4,5 s)', search: '' },
      { label: 'Instagram (≈5 s)', search: '?s=instagram' },
      { label: 'Langsam (12 s)', search: '?s=slow' },
      { label: 'Schon vorhanden', search: '?s=dup' },
      { label: 'Kein Rezept', search: '?s=error' },
      { label: 'Limit erreicht', search: '?s=limit' },
    ],
    variants: [
      { id: 'a', title: 'Eigene Karte (Ziel)', note: 'Halbe Höhe, Inhalt wie die Import-Ansicht, speichert ohne Bestätigen, „Bearbeiten“ öffnet das Rezept in Cookly. Wischen, X oder Tipp daneben schließt. Vollbild-Modus der Extension, auf iOS 26 erst im Spike prüfen.', Component: OverlayCard },
      { id: 'b', title: 'System-Sheet (Rückfall)', note: 'Standard von iOS: fast volle Höhe, TikTok dahinter verkleinert. Sicher, aber weniger vom Video sichtbar.', Component: OverlaySystem },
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
    id: 'empty',
    title: 'Leeres Kochbuch',
    background: 'bg-background-light dark:bg-background-dark',
    states: [
      { label: 'Instagram', search: '' },
      { label: 'TikTok', search: '?p=tiktok' },
      { label: 'Facebook', search: '?p=facebook' },
      { label: 'Web', search: '?p=web' },
      { label: 'Android', search: '?os=android' },
    ],
    variants: [
      { id: 'v0', title: 'Original', note: 'Echte Komponente aus der App (components/EmptyState), Teilen-Film seit 28.12.2026. Nicht verändern.', Component: EmptyV0 },
    ],
  },
  {
    id: 'activation',
    title: 'Kochbuch-Start (COOK-38)',
    background: 'bg-white',
    states: [
      { label: 'Erster Besuch (Free)', search: '' },
      { label: 'Spotlight: Zutaten', search: '?step=shopping' },
      { label: 'Spotlight: Wochenplan', search: '?step=weekly' },
      { label: 'Spotlight: Kochmodus', search: '?step=cook' },
      { label: 'Alles erledigt (4/4)', search: '?step=done' },
      { label: 'Pro-Konto', search: '?plan=pro' },
    ],
    variants: [
      { id: 'v0', title: 'Overlay Bottom-Card + Spotlight', note: 'Echte Produktiv-Komponenten (components/startGuide): schwebende Bottom-Card, minimierbar (⌄) oder dauerhaft schließbar (×), kompaktes Spotlight-Tutorial mit +1 Import je Schritt.', Component: ActivationRecipePreview },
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
  {
    id: 'onboarding',
    title: 'Onboarding',
    background: 'bg-white',
    variants: [
      { id: 'v0', title: 'Original', note: 'Echter OnboardingFlow ab „Quellen“ mit Testantworten.', Component: OnboardingPreview },
    ],
  },
  {
    id: 'update',
    title: 'Update-Hinweis',
    background: 'bg-background-light dark:bg-background-dark',
    states: [
      { label: 'Android', search: '' },
      { label: 'iOS', search: '?os=ios' },
    ],
    variants: [
      { id: 'banner', title: 'Banner oben', note: 'Dezent, verschwindet mit ×. Tipp auf Update öffnet den Store.', Component: UpdateBanner },
      { id: 'sheet', title: 'Sheet mit Neuigkeiten', note: 'Auffälliger, zeigt was neu ist. „Später“ schließt.', Component: UpdateSheet },
      { id: 'ready', title: 'Android: Update bereit', note: 'Nach dem Google-Dialog: Download im Hintergrund, dann Neustart.', Component: UpdateReady },
    ],
  },
  {
    id: 'update-required',
    title: 'Update benötigt',
    background: 'bg-background-light dark:bg-background-dark',
    states: [
      { label: 'Android', search: '' },
      { label: 'iOS', search: '?os=ios' },
    ],
    variants: [
      { id: 'hello', title: 'Topf winkt', note: 'Mittig, am nächsten am Vorbild. Nur Titel, Text, Button.', Component: RequiredHello },
      { id: 'pro', title: 'Koch-Topf', note: 'Mit Versions-Chip und Beruhigung „Rezepte bleiben erhalten“.', Component: RequiredPro },
      { id: 'setup', title: 'Über die Ecke', note: 'Topf schaut oben rechts raus, Text linksbündig.', Component: RequiredSetup },
      { id: 'bell', title: 'Von unten', note: 'Gewählt: echte Karte aus der App (components/RequiredUpdateCard.tsx).', Component: RequiredBell },
    ],
  },
];
