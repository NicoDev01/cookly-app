import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { LastAuthInfo } from '../../utils/lastAuthMethod';
import { Input } from '../ui/cookly/Input';
import { AuthLayout, SocialAccountHint, type LegalLink } from './AuthLayout';
import { EmailField, PasswordField } from './AuthFields';

type Props = {
  lastAuth: LastAuthInfo | null;
  LegalLink: LegalLink;
  onSignUp: (email: string, password: string, confirmPassword: string) => void;
  onVerify: (email: string, code: string) => void;
  onBack: () => void;
  verify: boolean;
  loading?: boolean;
  error?: string;
  signInTo?: string;
};

export function SignUpView({
  lastAuth, LegalLink, onSignUp, onVerify, onBack, verify, loading, error, signInTo = '/sign-in',
}: Props) {
  const [showHint, setShowHint] = useState(lastAuth && !lastAuth.methods.includes('password'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');

  if (showHint && lastAuth) {
    return <SocialAccountHint methods={lastAuth.methods} signInTo={signInTo} onContinue={() => setShowHint(false)} />;
  }

  return (
    <AuthLayout title={verify ? 'Code bestätigen' : 'Registrieren'} error={error} consent="Registrierung" LegalLink={LegalLink}>
      {!verify ? (
        <form onSubmit={(e) => { e.preventDefault(); onSignUp(email, password, confirmPassword); }} className="space-y-5">
          <EmailField value={email} onChange={setEmail} />
          <PasswordField value={password} onChange={setPassword} />
          <PasswordField confirm value={confirmPassword} onChange={setConfirmPassword} />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#b2c8ba] text-white font-medium py-3 mt-8 disabled:opacity-50 transition-transform active:scale-95"
          >
            {loading ? 'Wird geladen...' : 'Registrieren'}
          </button>
        </form>
      ) : (
        /* Verification Code Form */
        <form onSubmit={(e) => { e.preventDefault(); onVerify(email, code); }} className="space-y-5">
          <p className="cookly-text-caption text-center mb-2">
            Wir haben einen Code an <strong>{email}</strong> gesendet.
          </p>

          <p className="cookly-text-caption text-center mb-6">
            Gib ihn hier ein:
          </p>

          <Input
            type="text"
            label="Verifizierungscode"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="123456"
            maxLength={6}
            className="text-center text-lg tracking-widest"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#b2c8ba] text-white font-medium py-3 mt-6 disabled:opacity-50 transition-transform active:scale-95"
          >
            {loading ? 'Wird verifiziert...' : 'Bestätigen'}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => { setCode(''); onBack(); }}
            className="w-full rounded-full text-[#b2c8ba] font-medium py-3 mt-2 hover:bg-[#b2c8ba]/10 transition-colors"
          >
            Zurück
          </button>
        </form>
      )}

      {/* Link to Sign In */}
      <div className="mt-8 text-center">
        <Link
          to={signInTo}
          className="text-sm font-medium text-[#b2c8ba] hover:underline"
        >
          Bereits ein Konto? Jetzt anmelden
        </Link>
      </div>
    </AuthLayout>
  );
}
