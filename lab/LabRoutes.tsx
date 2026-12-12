import React from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { LAB_SCREENS } from './variants';
import LabStudio from './LabStudio';
import { shakshuka } from './fixtures/shakshuka';

/**
 * Labor (nur im Dev-Server, siehe App.tsx): Kopien einzelner Screens mit festen Testdaten.
 *   #/lab                 Übersicht der Rezeptseite (v0 und v1 nebeneinander)
 *   #/lab/studio/subscribe       Aktuelle Upgrade-Seite und Kaufzustände
 *   #/lab/profile/v0             Aktuelles Profil in Zielgröße
 *   #/lab/profile?plan=pro  Zustand für alle Varianten (siehe states in variants.ts)
 *   #/lab/import/v0?s=slow  Import-Ablauf abspielen (Szenarien in lab/fixtures/importFlow.ts)
 */
const SOURCE_URLS: Record<string, string> = {
  instagram: 'https://www.instagram.com/reel/lab/',
  tiktok: 'https://www.tiktok.com/@lab/video/1',
  facebook: 'https://www.facebook.com/reel/1',
  web: 'https://www.chefkoch.de/rezepte/lab',
};

const PHONE = { w: 375, h: 812 };
const SCALE = 0.8;

const LabScreen: React.FC = () => {
  const { screen, variant } = useParams();
  const { search } = useLocation();
  const def = LAB_SCREENS.find((s) => s.id === screen);
  const entry = def?.variants.find((v) => v.id === variant);
  // Alte Direktlinks bleiben nach der Übernahme in v0 nutzbar.
  if (!entry && (screen === 'subscribe' || screen === 'profile') && variant === 'v1') {
    return <Navigate replace to={`/lab/${screen}/v0${search}`} />;
  }
  if (screen === 'subscribe' && variant === 'success') {
    return <Navigate replace to="/lab/subscribe/v0?success=true" />;
  }
  if (!def || !entry) return <p className="p-6">„{screen}/{variant}“ gibt es nicht. <Link className="underline" to="/lab">Zur Übersicht</Link></p>;
  const { Component } = entry;
  const base = (window as { __labRecipe?: typeof shakshuka }).__labRecipe ?? shakshuka;
  // ?src=tiktok|facebook|web: andere Quelle für die Rezeptseite, damit man Quellen-Anzeigen vergleichen kann.
  const src = new URLSearchParams(search).get('src');
  const recipe = src && SOURCE_URLS[src] ? { ...base, sourceUrl: SOURCE_URLS[src] } : base;
  return (
    <div className={`relative flex h-[100dvh] w-full flex-col overflow-hidden font-display ${def.background}`}>
      <div className="h-full w-full overflow-y-auto overflow-x-hidden scrollbar-hide overscroll-y-contain">
        <Component recipe={recipe} />
      </div>
    </div>
  );
};

const LabOverview: React.FC = () => {
  const { screen = LAB_SCREENS[0].id } = useParams();
  const { search } = useLocation();
  const def = LAB_SCREENS.find((s) => s.id === screen);
  const base = `${window.location.pathname}${window.location.search}`;
  if (!def) return <p className="p-6">Screen „{screen}“ gibt es nicht. <Link className="underline" to="/lab">Zur Übersicht</Link></p>;
  return (
    <div className="min-h-[100dvh] bg-background-light px-6 py-10 font-display text-[#111718]">
      <header className="mx-auto mb-10 max-w-6xl">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Labor · nur Dev</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-black">{def.title}</h1>
          <Link className="rounded-full bg-[#2f5d46] px-5 py-3 text-sm font-bold text-white" to={`/lab/studio/${def.id}${search}`}>Live-Vorschau öffnen</Link>
        </div>
        <p className="mt-1 text-sm text-gray-500">Jede Variante ist ein echter React-Screen mit Testdaten. Die App selbst bleibt unverändert.</p>
        <nav className="mt-5 flex flex-wrap gap-2" aria-label="Screens">
          {LAB_SCREENS.map((s) => (
            <NavLink
              key={s.id}
              to={s.id === LAB_SCREENS[0].id ? '/lab' : `/lab/${s.id}`}
              end
              className={() =>
                `rounded-full border border-solid px-4 py-1.5 text-sm font-semibold transition ${
                  s.id === def.id ? 'border-[#111718] bg-[#111718] text-white' : 'border-gray-300 text-gray-600 hover:border-gray-400'
                }`
              }
            >
              {s.title}
            </NavLink>
          ))}
        </nav>
        {def.states && (
          <nav className="mt-3 flex flex-wrap gap-2" aria-label="Zustand">
            {def.states.map((s) => (
              <Link
                key={s.label}
                to={`/lab/${def.id}${s.search}`}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  s.search === search ? 'bg-[#2f5d46] text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-10">
        {def.variants.map((v) => (
          <figure key={v.id} className="m-0 flex flex-col items-center gap-4">
            <div
              className="overflow-hidden rounded-[44px] border-[8px] border-[#1c1c1e] bg-white shadow-[0_40px_70px_-40px_rgba(20,40,30,0.4)]"
              style={{ width: PHONE.w * SCALE + 16, height: PHONE.h * SCALE + 16 }}
            >
              <iframe
                key={search}
                title={`${def.id} ${v.id} ${v.title}`}
                src={`${base}#/lab/${def.id}/${v.id}${search}`}
                style={{ width: PHONE.w, height: PHONE.h, transform: `scale(${SCALE})`, transformOrigin: 'top left', border: 0 }}
              />
            </div>
            <figcaption className="text-center">
              <div className="font-bold">
                <span className="mr-1.5 text-gray-400">{v.id}</span>{v.title}
              </div>
              <div className="text-sm text-gray-500">{v.note}</div>
              <Link to={`/lab/${def.id}/${v.id}${search}`} className="mt-1 inline-block text-sm font-semibold text-[#2f5d46] underline-offset-2 hover:underline">
                Allein öffnen
              </Link>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
};

const LabRoutes: React.FC = () => (
  <Routes>
    <Route index element={<LabOverview />} />
    <Route path="studio/:screen" element={<LabStudio />} />
    <Route path=":screen" element={<LabOverview />} />
    <Route path=":screen/:variant" element={<LabScreen />} />
  </Routes>
);

export default LabRoutes;
