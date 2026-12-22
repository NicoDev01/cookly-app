import { FREE_LIMITS } from '../../convex/limitsModel';
import React from 'react';
import { useLocation } from 'react-router-dom';
import { OnboardingFlow, type StepId } from '../../components/onboarding/OnboardingFlow';

const STEPS: StepId[] = ['name', 'sources', 'demo', 'goals', 'referral', 'setup', 'account'];

/** Echter Onboarding-Ablauf ohne Login; `?step=setup` springt direkt zu einem Schritt. */
const OnboardingPreview: React.FC = () => {
  const step = new URLSearchParams(useLocation().search).get('step') as StepId | null;
  return (
    <OnboardingFlow
      previewLimit={FREE_LIMITS.RECIPE_IMPORTS}
      key={step ?? 'name'}
      steps={STEPS}
      initialStep={step && STEPS.includes(step) ? step : undefined}
      initialAnswers={{ name: 'Lena', sources: ['instagram'], goals: ['all_in_one'], referral: 'friends' }}
    />
  );
};

export default OnboardingPreview;
