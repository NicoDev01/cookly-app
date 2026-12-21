import type { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_LINKS } from '../../utils/legalLinks';
import { formatAuthMethods, type AuthMethod } from '../../utils/lastAuthMethod';
import { Card, CardContent } from '../ui/cookly/Card';

export type LegalLink = ComponentType<{ href: string; className?: string; children: ReactNode }>;

export function AuthLayout({ title, error, consent, LegalLink, children }: {
  title: string;
  error?: string;
  consent: 'Anmeldung' | 'Registrierung';
  LegalLink: LegalLink;
  children: ReactNode;
}) {
  return (
    <div className="cookly-page cookly-page--no-nav flex items-center justify-center pt-safe-offset pb-safe-offset">
      <div className="w-full max-w-md px-6">
        <div className="flex justify-center mb-12">
          <img src="/logo.png" alt="Cookly" className="h-12 w-auto" />
        </div>
        <h1 className="cookly-text-title text-center mb-8">{title}</h1>
        {error && (
          <div role="alert" className="mb-6 p-3 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm whitespace-pre-wrap">
            {error}
          </div>
        )}
        {children}
        <div className="text-center mt-12">
          <p className="cookly-text-caption text-xs">
            Mit der {consent} stimmst du unseren{' '}
            <LegalLink href={LEGAL_LINKS.terms} className="text-[#b2c8ba] hover:underline">
              Nutzungsbedingungen
            </LegalLink>{' '}
            und der{' '}
            <LegalLink href={LEGAL_LINKS.privacy} className="text-[#b2c8ba] hover:underline">
              Datenschutzerklärung
            </LegalLink>{' '}
            zu.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div className="cookly-page cookly-page--no-nav flex items-center justify-center pt-safe-offset pb-safe-offset">
      <div className="w-full max-w-md px-4">
        <div className="flex justify-center mb-8">
          <img src="/logo.png" alt="Cookly" className="h-12 w-auto" />
        </div>
        <Card variant="elevated" className="p-6">
          <CardContent className="p-0">{children}</CardContent>
        </Card>
      </div>
    </div>
  );
}

export function SocialAccountHint({ methods, signInTo, onContinue, reset }: {
  methods: AuthMethod[];
  signInTo: string;
  onContinue: () => void;
  reset?: boolean;
}) {
  return (
    <AuthCard>
      <h2 className="cookly-text-title mb-2">{reset ? 'Kein Passwort nötig' : 'Schon ein Konto?'}</h2>
      <p className="cookly-text-caption mb-6">
        Du warst hier zuletzt mit {formatAuthMethods(methods)} angemeldet.{' '}
        {reset ? 'Dafür brauchst du kein Passwort.' : 'In diesem Konto findest du deine Rezepte.'}
      </p>
      <Link to={signInTo} replace className="block w-full rounded-full bg-[#b2c8ba] text-center text-white font-medium py-3 transition-transform active:scale-95">
        {reset ? 'Zurück zum Login' : 'Zum Login'}
      </Link>
      <div className="mt-4 text-center">
        <button type="button" className="text-sm font-medium text-gray-600 dark:text-gray-300 hover:underline" onClick={onContinue}>
          {reset ? 'Für eine andere E-Mail zurücksetzen' : 'Trotzdem neues Konto erstellen'}
        </button>
      </div>
    </AuthCard>
  );
}
