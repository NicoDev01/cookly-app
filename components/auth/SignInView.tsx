import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LastAuthInfo } from '../../utils/lastAuthMethod';
import { AuthLayout, type LegalLink } from './AuthLayout';
import { EmailField, PasswordField } from './AuthFields';
import { LastUsedPill } from './LastUsedPill';

type Props = {
  lastAuth: LastAuthInfo | null;
  appleButton: ReactNode;
  LegalLink: LegalLink;
  onGoogle: () => void;
  onSignIn: (email: string, password: string) => void;
  googleLoading?: boolean;
  loading?: boolean;
  error?: string;
  forgotTo?: string;
  signUpTo?: string;
};

export function SignInView({
  lastAuth, appleButton, LegalLink, onGoogle, onSignIn, googleLoading, loading, error,
  forgotTo = '/forgot-password', signUpTo = '/sign-up',
}: Props) {
  const [email, setEmail] = useState(lastAuth?.primary === 'password' ? lastAuth.email ?? '' : '');
  const [password, setPassword] = useState('');

  return (
    <AuthLayout title="Anmelden" error={error} consent="Anmeldung" LegalLink={LegalLink}>
      {appleButton ? (
        <div className="relative">
          {appleButton}
          {lastAuth?.primary === 'apple' && <LastUsedPill />}
        </div>
      ) : lastAuth?.primary === 'apple' && (
        <p className="cookly-text-caption text-center mb-5">Zuletzt mit Apple (nur in der iOS-App).</p>
      )}

      {/* Google OAuth Button */}
      <button
        type="button"
        onClick={onGoogle}
        disabled={googleLoading}
        className="relative w-full flex items-center justify-center gap-3 bg-white border border-gray-200 dark:border-gray-700 dark:bg-gray-800 rounded-full px-4 py-3 font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 mb-4"
      >
        {/* Google Icon */}
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        <span>{googleLoading ? 'Wird geladen...' : 'Mit Google anmelden'}</span>
        {lastAuth?.primary === 'google' && <LastUsedPill />}
      </button>

      {/* Divider */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
        <span className="text-xs text-gray-400 dark:text-gray-500">oder</span>
        <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); onSignIn(email, password); }} className="space-y-5">
        <EmailField value={email} onChange={setEmail} />
        <PasswordField current value={password} onChange={setPassword} />
        <button
          type="submit"
          disabled={loading}
          className="relative w-full rounded-full bg-[#b2c8ba] text-white font-medium py-3 mt-8 disabled:opacity-50 transition-transform active:scale-95"
        >
          {loading ? 'Wird geladen...' : 'Anmelden'}
          {lastAuth?.primary === 'password' && <LastUsedPill />}
        </button>
      </form>

      {/* Links */}
      <div className="mt-8 text-center space-y-3">
        <Link
          to={forgotTo}
          className="block text-sm text-[#b2c8ba] hover:underline"
        >
          Passwort vergessen?
        </Link>
        <Link
          to={signUpTo}
          className="block text-sm font-medium text-[#b2c8ba] hover:underline"
        >
          Noch kein Konto? Jetzt registrieren
        </Link>
      </div>
    </AuthLayout>
  );
}
