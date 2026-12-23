/**
 * Labor: Kategorien-Seite (pages/CategoriesPage) mit festen Testdaten statt Convex.
 * Markup und Klassen aus CategoriesPage übernommen (Stand 15.11.2026), Suche ohne Funktion.
 */
import React from 'react';
import SafeImage from '../../../components/SafeImage';
import { inputClass, inputIcon, inputShell } from '../../../components/ui/tabStyles';
import { getCategoryPreviewImages } from '../../../utils/categoryPreviewImages';

const formatRecipeCount = (count: number) => `${count} ${count === 1 ? 'Rezept' : 'Rezepte'}`;

/** Kleine Vorschaubilder: assets/categories/<ordnername>-1.webp bis -4.webp. */
const PHOTOS = import.meta.glob<string>('../../assets/categories/*.webp', { eager: true, import: 'default' });
const photosOf = (slug: string) => Object.keys(PHOTOS).filter((path) => path.includes(`/${slug}-`)).sort().map((path) => PHOTOS[path]);

/** Testdaten: echte Kategorien aus convex/constants.ts mit Anzahl und Vorschaubildern. */
const CATEGORIES = [
  { name: 'Pasta', count: 12, images: photosOf('pasta') },
  { name: 'Salat', count: 9, images: photosOf('salat') },
  { name: 'Frühstück', count: 7, images: photosOf('fruehstueck') },
  { name: 'Dessert', count: 6, images: photosOf('dessert') },
];
const TOTAL = CATEGORIES.reduce((sum, c) => sum + c.count, 0);

const Preview: React.FC<{ images: string[]; name: string }> = ({ images, name }) => {
  if (images.length === 0)
    return (
      <div className="h-full w-full bg-gradient-to-br from-primary to-primary-dark rounded-lg flex items-center justify-center shadow-inner text-white">
        <span className="material-symbols-outlined text-2xl drop-shadow-sm">image</span>
      </div>
    );
  if (images.length === 1) return <SafeImage alt={`${name} icon`} className="h-full w-full object-cover rounded-lg" src={images[0]} />;
  return (
    <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-0.5 bg-card-light dark:bg-card-dark">
      {Array.from({ length: 4 }, (_, i) => images[i]).map((image, i) =>
        image ? <SafeImage key={i} alt={`${name} Rezept ${i + 1}`} className="h-full w-full rounded-[4px]" src={image} /> : <div key={i} className="h-full w-full rounded-[4px] bg-gray-100" />,
      )}
    </div>
  );
};

const Chevron = () => <span className="material-symbols-outlined text-text-secondary-light dark:text-text-secondary-dark flex-shrink-0">chevron_right</span>;

const CategoriesV0: React.FC = () => (
  <div className="relative flex w-full flex-col overflow-x-hidden bg-background-light dark:bg-background-dark font-display">
    <div className="flex items-center px-6 pb-2" style={{ paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 0.75rem)' }}>
      <img src="/green-logo.webp" alt="Cookly" className="h-10 w-auto" />
    </div>
    <div className="px-6 py-2">
      <form role="search" onSubmit={(e) => e.preventDefault()} className={`${inputShell} pl-4`}>
        <span className={inputIcon}>search</span>
        <input className={inputClass} placeholder="Rezept oder Zutat suchen" readOnly />
      </form>
    </div>
    <div className="flex items-baseline justify-between gap-3 px-6 pt-2 pb-2">
      <h1 className="text-text-primary-light dark:text-text-primary-dark text-[26px] font-bold">Kategorien</h1>
    </div>
    <div className="grid grid-cols-1 gap-4 p-6 pb-4 pt-4">
      <div className="flex min-h-[5.5rem] items-center gap-4 rounded-xl bg-card-light px-4 py-4 shadow-neo-light-convex dark:bg-card-dark dark:shadow-neo-dark-convex">
        <div className="flex-grow">
          <p className="text-title font-bold text-text-primary-light dark:text-text-primary-dark">Alle Rezepte</p>
          <p className="text-body-sm text-text-secondary-light dark:text-text-secondary-dark">{formatRecipeCount(TOTAL)}</p>
        </div>
        <Chevron />
      </div>
      {CATEGORIES.map((c) => (
        <div key={c.name} className="flex items-center gap-4 rounded-xl bg-card-light p-3 shadow-neo-light-convex dark:bg-card-dark dark:shadow-neo-dark-convex">
          <div className="h-16 w-16 flex-shrink-0 overflow-hidden relative rounded-lg">
            <Preview images={getCategoryPreviewImages(c.images)} name={c.name} />
          </div>
          <div className="flex-grow">
            <p className="text-body font-bold text-text-primary-light dark:text-text-primary-dark">{c.name}</p>
            <p className="text-body-sm text-text-secondary-light dark:text-text-secondary-dark">{formatRecipeCount(c.count)}</p>
          </div>
          <Chevron />
        </div>
      ))}
    </div>
    <div style={{ height: 'calc(var(--nav-height) + var(--safe-area-inset-bottom, 0px))' }} className="w-full shrink-0" />
  </div>
);

export default CategoriesV0;
