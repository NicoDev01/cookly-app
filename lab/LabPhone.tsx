import { Activity, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AppNavBar } from '../components/AppNav';
import { HomeBar, StatusBar } from '../components/addRecipe/shareDemo/kit';
import type { Recipe } from '../types';
import { LAB_SCREENS, type LabScreenDef, type LabVariant } from './variants';
import './phone.css';

const tabs = ['categories', 'favorites', 'weekly', 'shopping', 'profile'];
const backdrop: Record<string, string> = {
  menu: 'shopping', empty: 'categories', add: 'favorites', update: 'favorites', 'update-required': 'favorites',
};

type Preview = { def: LabScreenDef; entry: LabVariant; recipe: Recipe };

export default function LabPhone({ def, entry, recipe }: Preview) {
  const tab = backdrop[def.id] ?? def.id;
  const hasTabs = tabs.includes(tab);
  // Teilen und Extension zeichnen bereits ein eigenes System-UI.
  const system = def.id !== 'social' && def.id !== 'overlay';
  const photo = def.id === 'recipe' || def.id === 'import' || def.id === 'activation';
  return (
    <div className={`lab-phone relative h-[100dvh] w-full overflow-hidden font-display antialiased ${def.background}`}>
      {system && <>
        <div className={`lab-status ${photo ? 'lab-photo' : ''}`} aria-hidden="true"><StatusBar os="ios" dark={photo} /></div>
        <div className="lab-home" aria-hidden="true"><HomeBar os="ios" /></div>
      </>}
      {hasTabs ? <LabTabs tab={tab} def={def} entry={entry} recipe={recipe} /> : (
        <div key={def.id + entry.id} className="h-full overflow-y-auto overflow-x-hidden scrollbar-hide overscroll-y-contain">
          <entry.Component recipe={recipe} />
        </div>
      )}
    </div>
  );
}

function LabTabs({ tab, def, entry, recipe }: Preview & { tab: string }) {
  const { search } = useLocation();
  const [adding, setAdding] = useState(def.id === 'add');
  const AddSheet = entry.AddSheet ?? LAB_SCREENS.find(screen => screen.id === 'add')?.variants[0].AddSheet;
  // Wie im TabsLayout bleiben Scrollposition und lokale Eingaben beim Tabwechsel erhalten.
  // Ein Entwurf bleibt in seinem eigenen Vorschaufenster, die anderen Tabs öffnen in v0.
  const [visited, setVisited] = useState(() => new Map([[tab, { def, entry }]]));
  if (visited.get(tab)?.entry !== entry) setVisited(new Map(visited).set(tab, { def, entry }));
  const linkTo = (path: string) => {
    const id = path.slice('/tabs/'.length);
    const previous = visited.get(id);
    return `/lab/${previous?.def.id ?? id}/${previous?.entry.id ?? 'v0'}${search}`;
  };
  return (
    <>
      {Array.from(visited, ([id, { entry: { Component } }]) => (
        <Activity key={id} mode={id === tab ? 'visible' : 'hidden'}>
          <div className="absolute inset-0 overflow-y-auto overflow-x-hidden scrollbar-hide overscroll-y-none touch-pan-y" data-tab-scroll={`/tabs/${id}`}>
            <Component recipe={recipe} />
          </div>
        </Activity>
      ))}
      {adding && AddSheet ? (
        <AddSheet onClose={() => setAdding(false)} />
      ) : (
        <AppNavBar pathname={`/tabs/${tab}`} showFab={!!AddSheet} linkTo={linkTo} onAddRecipe={() => setAdding(true)} />
      )}
    </>
  );
}
