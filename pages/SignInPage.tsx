import React, { useMemo, useState } from 'react';
import { SignInView } from '../components/auth/SignInView';
import ExternalLink from '../components/ExternalLink';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth } from 'convex/react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useLocation, useNavigate } from 'react-router-dom';
import { getPasswordSignInErrorMessage } from '../utils/authErrors';
import { logger } from '../utils/logger';
import { capture } from '../services/analytics';
import { startGoogleOAuth } from '../services/googleOAuth';
import AppleSignInButton from '../components/AppleSignInButton';
import { AUTH_CONFIRM_TIMEOUT_MS, safeReturnPath } from '../utils/authGate';
import { getLastAuthInfo, recordLastAuthMethod } from '../utils/lastAuthMethod';

const isIos = Capacitor.getPlatform() === 'ios';

export const SignInPage: React.FC = () => {
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const lastAuth = useMemo(() => getLastAuthInfo(), []);
  const returnTo = safeReturnPath((location.state as { from?: unknown } | null)?.from);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(returnTo, { replace: true });
    }
  }, [isAuthenticated, navigate, returnTo]);

  React.useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    if (Capacitor.getPlatform() === 'android') void StatusBar.setBackgroundColor({ color: '#f0f2f5' });
    void StatusBar.setStyle({ style: Style.Light });
  }, []);

  const handleGoogleSignIn = async () => {
    capture('signin_started', { method: 'google' });
    setError('');
    setGoogleLoading(true);
    try {
      await startGoogleOAuth(() => signIn('google'));
    } catch (error) {
      logger.warn('Auth', 'Google OAuth failed', error);
      setError('Die Anmeldung mit Google hat nicht geklappt. Bitte versuche es erneut.');
    } finally {
      setGoogleLoading(false);
    }
  };

  React.useEffect(() => {
    if (!loading || isAuthenticated) return;
    const timer = window.setTimeout(() => {
      setLoading(false);
      setError('Anmeldung konnte nicht bestätigt werden. Bitte versuche es erneut.');
    }, AUTH_CONFIRM_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [loading, isAuthenticated]);

  const handleSignIn = async (email: string, password: string) => {
    setLoading(true);
    setError('');
    capture('signin_started', { method: 'password' });

    try {
      const result = await signIn('password', { email, password, flow: 'signIn' });
      if (!result?.signingIn) {
        capture('signin_failed', { method: 'password', errorCode: 'AUTH_REJECTED' });
        setError('Anmeldung fehlgeschlagen. Bitte versuche es erneut.');
        setLoading(false);
        return;
      }
      recordLastAuthMethod('password', { email });
      capture('signin_succeeded', { method: 'password' });
      // Weiterleitung übernimmt der isAuthenticated-Effect, sobald der Server den Token bestätigt.
    } catch (err: unknown) {
      logger.warn('Auth', 'Password sign-in failed', err);
      capture('signin_failed', { method: 'password', errorCode: 'AUTH_REJECTED' });
      setError(getPasswordSignInErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <SignInView
      lastAuth={lastAuth}
      error={error}
      loading={loading}
      LegalLink={ExternalLink}
      appleButton={isIos && <AppleSignInButton className="rounded-full py-3 mb-4" onError={setError} />}
      googleLoading={googleLoading}
      onGoogle={handleGoogleSignIn}
      onSignIn={handleSignIn}
    />
  );
};

export default SignInPage;
