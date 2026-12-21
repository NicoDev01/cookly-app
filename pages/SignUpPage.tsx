import React, { useMemo, useState } from 'react';
import { SignUpView } from '../components/auth/SignUpView';
import ExternalLink from '../components/ExternalLink';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth } from 'convex/react';
import { useNavigate } from 'react-router-dom';
import { getUserErrorMessage } from '../utils/userErrors';
import { logger } from '../utils/logger';
import { capture } from '../services/analytics';
import { getLastAuthInfo, recordLastAuthMethod } from '../utils/lastAuthMethod';
import { AUTH_CONFIRM_TIMEOUT_MS } from '../utils/authGate';

export const SignUpPage: React.FC = () => {
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const navigate = useNavigate();
  const lastAuth = useMemo(() => getLastAuthInfo(), []);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verify, setVerify] = useState(false);

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/tabs/categories', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  React.useEffect(() => {
    if (!loading || isAuthenticated) return;
    const timer = window.setTimeout(() => {
      setLoading(false);
      setError('Anmeldung konnte nicht bestätigt werden. Bitte versuche es erneut.');
    }, AUTH_CONFIRM_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [loading, isAuthenticated]);

  const handleSignUp = async (email: string, password: string, confirmPassword: string) => {
    setLoading(true);
    setError('');
    capture('signup_started', { method: 'password' });

    if (password !== confirmPassword) {
      setError('Passwörter stimmen nicht überein');
      setLoading(false);
      return;
    }

    try {
      const result = await signIn('password', { email, password, flow: 'signUp' });
      if (result?.signingIn) {
        recordLastAuthMethod('password', { email });
        capture('signup_completed', { method: 'password' });
        return;
      }
      capture('verification_sent', { method: 'email' });
      // Falls Email-Verifizierung erforderlich: Code-Eingabe anzeigen
      setVerify(true);
      setLoading(false);
    } catch (err: unknown) {
      logger.warn('Auth', 'Sign-up failed', err);
      setError(getUserErrorMessage(err, 'auth-signup'));
      setLoading(false);
    }
  };

  const handleVerifyCode = async (email: string, code: string) => {
    setLoading(true);
    setError('');

    try {
      const result = await signIn('password', { email, code, flow: 'email-verification' });
      if (!result?.signingIn) {
        setError('Verifizierung fehlgeschlagen. Bitte versuche es erneut.');
        setLoading(false);
        return;
      }
      recordLastAuthMethod('password', { email });
      capture('verification_completed', { method: 'email' });
      capture('signup_completed', { method: 'password' });
      // Weiterleitung übernimmt der isAuthenticated-Effect (ProtectedLayout leitet auf /onboarding).
    } catch (err: unknown) {
      logger.warn('Auth', 'Email verification failed', err);
      setError(getUserErrorMessage(err, 'auth-reset'));
      setLoading(false);
    }
  };

  return (
    <SignUpView
      lastAuth={lastAuth}
      error={error}
      loading={loading}
      LegalLink={ExternalLink}
      verify={verify}
      onSignUp={handleSignUp}
      onVerify={handleVerifyCode}
      onBack={() => { setError(''); setVerify(false); }}
    />
  );
};

export default SignUpPage;
