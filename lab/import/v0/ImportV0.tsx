import React, { useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import RecipeV0 from '../../recipe/v0/RecipeV0';
import ShareSheetIntro from '../shared/ShareSheetIntro';
import PlaybackBar from '../shared/PlaybackBar';
import { usePlayback } from '../shared/usePlayback';
import { IMPORT_LIMIT, SHARE_INTRO_MS, importedRecipe, scenarioFromSearch, startMsFromSearch, type ImportScenario } from '../../fixtures/importFlow';
import ImportingRecipe from '../../../components/import/ImportingRecipe';
import ImportProgressCard from '../../../components/import/ImportProgressCard';
import ImportFailure, { type ImportFailureState } from '../../../components/import/ImportFailure';
import { IMPORT_CSS } from '../../../components/import/importStyles';
import { expectedImportStepMs, importStepTitle } from '../../../utils/importProgress';
import { SLOW_NOTICE_AFTER_MS, buildTimeline } from './timeline';

/**
 * v0 = Original (seit 10.11.2026): der Import aus pages/ShareTargetPage.tsx mit den echten Komponenten
 * aus components/import/. Statt Convex treibt ein Zeitplan die Zustände (lab/fixtures/importFlow.ts).
 * Hinweis: Den Prozentwert rechnet die Card selbst in Echtzeit; bei 2×/4× oder ?at= hinkt er dem Zeitplan nach.
 * Nicht verändern: Neue Ideen gehören in eine eigene Variante.
 */
const ImportV0: React.FC = () => {
  const { search } = useLocation();
  return <Player key={search} scenario={scenarioFromSearch(search)} startMs={startMsFromSearch(search)} />;
};

const Player: React.FC<{ scenario: ImportScenario; startMs: number }> = ({ scenario, startMs }) => {
  const playback = usePlayback(startMs);
  const tl = useMemo(() => buildTimeline(scenario, importedRecipe), [scenario]);
  const endAt = tl.failAt ?? tl.navigateAt;
  const ended = !playback.playing && playback.t > SHARE_INTRO_MS + endAt;
  return (
    <>
      <style>{IMPORT_CSS + LAB_CSS}</style>
      <Flow key={playback.run} t={playback.t} scenario={scenario} onEnd={() => playback.setPlaying(false)} onRetry={playback.restart} />
      <PlaybackBar playback={playback} label={scenario.providerLabel.replace('Die ', '')} end={ended} />
    </>
  );
};

const LAB_FAILURE: Record<'error' | 'limit', ImportFailureState> = {
  limit: { kind: 'limit', ...IMPORT_LIMIT },
  error: {
    kind: 'error',
    title: 'Hier war kein Rezept drin',
    message: 'Oft steht das Rezept nur im Video. Speichere es einfach auf anderem Weg:',
    canRetry: true,
    showFallbacks: true,
  },
};

const noop = () => undefined;
/** Im Lab liegt unten die Abspielleiste: Card darüber setzen. */
const LAB_CSS = '.imp-card { bottom: calc(var(--safe-area-inset-bottom, 0px) + 3rem) !important; }';

const Flow: React.FC<{ t: number; scenario: ImportScenario; onEnd: () => void; onRetry: () => void }> = ({ t, scenario, onEnd, onRetry }) => {
  const tl = useMemo(() => buildTimeline(scenario, importedRecipe), [scenario]);
  const appT = t - SHARE_INTRO_MS;
  const endedRef = useRef(false);
  const endAt = (tl.failAt ?? tl.navigateAt) + 1_200;

  useEffect(() => {
    if (appT > endAt && !endedRef.current) {
      endedRef.current = true;
      onEnd();
    }
  }, [appT, endAt, onEnd]);

  if (appT < 0) return <ShareSheetIntro t={t} scenario={scenario} />;
  // Ende: Die App navigiert auf die echte Rezeptseite (hier lab/recipe/v0).
  if (appT >= tl.navigateAt) return <RecipeV0 recipe={importedRecipe} />;
  if (tl.failAt !== null && appT >= tl.failAt) {
    return (
      <ImportFailure
        failure={LAB_FAILURE[scenario.outcome === 'limit' ? 'limit' : 'error']}
        onBack={() => window.history.back()}
        onRetry={onRetry}
        onFallback={noop}
        onUpgrade={noop}
      />
    );
  }

  const step = tl.stepAt(appT);
  const revealed = appT >= tl.succeededAt;
  const done = appT >= tl.doneAt;

  return (
    <div className="min-h-[100dvh] bg-white">
      <ImportingRecipe
        image={appT >= tl.imageAt ? importedRecipe.image ?? null : null}
        recipe={revealed ? importedRecipe : null}
        ingredientCount={tl.ingredientCount(appT)}
        stepCount={tl.stepCount(appT)}
        onBack={() => window.history.back()}
      />
      <ImportProgressCard
        step={step}
        title={importStepTitle(step, scenario.provider)}
        expectedMs={step === 'save' ? tl.revealMs : expectedImportStepMs(step, scenario.provider)}
        done={done}
        slow={!revealed && appT >= SLOW_NOTICE_AFTER_MS}
        category={importedRecipe.category}
        leaving={appT >= tl.leaveAt}
      />
    </div>
  );
};

export default ImportV0;
