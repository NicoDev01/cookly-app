import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { LastAuthInfo } from '../../utils/lastAuthMethod';
import { Input } from '../ui/cookly/Input';
import { AuthCard, SocialAccountHint } from './AuthLayout';
import { EmailField, PasswordField } from './AuthFields';

type Props = {
  lastAuth: LastAuthInfo | null;
  onSendCode: (email: string) => void;
  onResetPassword: (email: string, code: string, password: string, confirmPassword: string) => void;
  reset: boolean;
  loading?: boolean;
  error?: string;
  signInTo?: string;
};

export function ForgotPasswordView({
  lastAuth, onSendCode, onResetPassword, reset, loading, error, signInTo = '/sign-in',
}: Props) {
  const [showHint, setShowHint] = useState(lastAuth && !lastAuth.methods.includes('password'));
  const [email, setEmail] = useState(lastAuth?.primary === 'password' ? lastAuth.email ?? '' : '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  if (showHint && lastAuth) {
    return <SocialAccountHint reset methods={lastAuth.methods} signInTo={signInTo} onContinue={() => setShowHint(false)} />;
  }

  return (
    <AuthCard>
      <h2 className="cookly-text-title mb-2">{reset ? 'Passwort zurücksetzen' : 'Passwort vergessen?'}</h2>
      <p className="cookly-text-caption mb-6">
        {reset
          ? 'Gib den Code aus der E-Mail und dein neues Passwort ein.'
          : 'Gib deine E-Mail-Adresse ein, um einen Reset-Code zu erhalten.'}
      </p>
      {error && (
        <div role="alert" className="mb-4 p-3 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm whitespace-pre-wrap">
          {error}
        </div>
      )}
      {!reset ? (
        <form onSubmit={(e) => { e.preventDefault(); onSendCode(email); }} className="space-y-4">
          <EmailField value={email} onChange={setEmail} />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#b2c8ba] text-white font-medium py-3 mt-6 disabled:opacity-50 transition-transform active:scale-95"
          >
            {loading ? 'Wird gesendet...' : 'Reset-Code senden'}
          </button>
        </form>
      ) : (
        <>
          <div className="mb-4 p-3 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-lg text-sm whitespace-pre-wrap">
            Ein Reset-Code wurde an deine E-Mail gesendet.
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); onResetPassword(email, code, password, confirmPassword); }}
            className="space-y-4"
          >
            <Input
              type="text"
              label="Reset-Code"
              icon="key"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              pattern="[0-9]{8}"
              maxLength={8}
              placeholder="8 Ziffern"
              helper="Gib den 8-stelligen Code aus der E-Mail ein"
            />
            <PasswordField reset value={password} onChange={setPassword} />
            <PasswordField reset confirm value={confirmPassword} onChange={setConfirmPassword} />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#b2c8ba] text-white font-medium py-3 mt-6 disabled:opacity-50 transition-transform active:scale-95"
            >
              {loading ? 'Wird zurückgesetzt...' : 'Passwort zurücksetzen'}
            </button>
          </form>
        </>
      )}
      <div className="mt-6 text-center">
        <Link to={signInTo} className="text-sm font-medium text-[#b2c8ba] hover:underline">
          Zurück zum Login
        </Link>
      </div>
    </AuthCard>
  );
}
