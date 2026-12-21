import React, { useEffect, useMemo, useState } from 'react';
import { ForgotPasswordView } from '../components/auth/ForgotPasswordView';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth } from 'convex/react';
import { useNavigate } from 'react-router-dom';
import { getUserErrorMessage } from '../utils/userErrors';
import { logger } from '../utils/logger';
import { capture } from '../services/analytics';
import { getLastAuthInfo, recordLastAuthMethod } from '../utils/lastAuthMethod';
import { AUTH_CONFIRM_TIMEOUT_MS } from '../utils/authGate';

export const ForgotPasswordPage: React.FC = () => {
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const navigate = useNavigate();
  const lastAuth = useMemo(() => getLastAuthInfo(), []);

  const [reset, setReset] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/tabs/categories', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!loading || isAuthenticated || !reset) return;
    const timer = window.setTimeout(() => {
      setLoading(false);
      setError('Anmeldung konnte nicht bestätigt werden. Bitte versuche es erneut.');
    }, AUTH_CONFIRM_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [loading, isAuthenticated, reset]);

  // Phase 1: Send reset code
  const handleSendCode = async (email: string) => {
    capture('password_reset_started');
    setLoading(true);
    setError('');

    try {
      await signIn('password', { email, flow: 'reset' });
      setReset(true);
    } catch (err: unknown) {
      logger.warn('Auth', 'Send reset code failed', err);
      setError(getUserErrorMessage(err, 'auth-reset'));
    } finally {
      setLoading(false);
    }
  };

  // Phase 2: Reset password with code
  const handleResetPassword = async (email: string, code: string, password: string, confirmPassword: string) => {
    if (password !== confirmPassword) {
      setError('Die Passwörter stimmen nicht überein.');
      return;
    }

    if (password.length < 8) {
      setError('Das Passwort muss mindestens 8 Zeichen lang sein.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await signIn('password', { email, code, newPassword: password, flow: 'reset-verification' });
      if (!result?.signingIn) {
        setError('Passwort zurücksetzen hat nicht geklappt. Bitte versuche es erneut.');
        setLoading(false);
        return;
      }
      recordLastAuthMethod('password', { email });
      capture('password_reset_completed');
      // Weiterleitung übernimmt der isAuthenticated-Effect, sobald der Server den Token bestätigt.
    } catch (err: unknown) {
      logger.warn('Auth', 'Reset password failed', err);
      setError(getUserErrorMessage(err, 'auth-reset'));
      setLoading(false);
    }
  };

  return (
    <ForgotPasswordView
      lastAuth={lastAuth}
      error={error}
      loading={loading}
      reset={reset}
      onSendCode={handleSendCode}
      onResetPassword={handleResetPassword}
    />
  );
};

export default ForgotPasswordPage;
