import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useAuthActions } from '@convex-dev/auth/react';
import { AppleSignIn, ErrorCode, SignInScope } from '@capawesome/capacitor-apple-sign-in';
import { capture } from '../services/analytics';
import { logger } from '../utils/logger';
import { createUuid } from '../utils/uuid';
import { recordLastAuthMethod } from '../utils/lastAuthMethod';
import { AppleSignInButtonView } from './auth/AppleSignInButtonView';

export { AppleSignInButtonView };

const isIos = Capacitor.getPlatform() === 'ios';

interface AppleSignInButtonProps {
  className?: string;
  label?: string;
  onError?: (message: string) => void;
}

/**
 * Native Sign in with Apple (nur iOS, App Store Guideline 4.8).
 * Nach erfolgreichem signIn navigieren die Seiten selbst über isAuthenticated.
 */
export const AppleSignInButton: React.FC<AppleSignInButtonProps> = ({ className, label, onError }) => {
  const { signIn } = useAuthActions();
  const [loading, setLoading] = useState(false);

  if (!isIos) return null;

  const handleClick = async () => {
    capture('signin_started', { method: 'apple' });
    onError?.('');
    setLoading(true);
    try {
      const nonce = createUuid();
      const result = await AppleSignIn.signIn({ scopes: [SignInScope.Email, SignInScope.FullName], nonce });
      const authResult = await signIn('apple', {
        idToken: result.idToken,
        nonce,
        authorizationCode: result.authorizationCode,
        givenName: result.givenName ?? '',
        familyName: result.familyName ?? '',
      });
      if (!authResult?.signingIn) {
        capture('signin_failed', { method: 'apple', errorCode: 'AUTH_REJECTED' });
        onError?.('Die Anmeldung mit Apple hat nicht geklappt. Bitte versuche es erneut.');
        return;
      }
      recordLastAuthMethod('apple');
      capture('signin_succeeded', { method: 'apple' });
    } catch (error) {
      if ((error as { code?: string })?.code === ErrorCode.SignInCanceled) return;
      logger.warn('Auth', 'Apple sign-in failed', error);
      capture('signin_failed', { method: 'apple', errorCode: 'AUTH_REJECTED' });
      onError?.('Die Anmeldung mit Apple hat nicht geklappt. Bitte versuche es erneut.');
    } finally {
      setLoading(false);
    }
  };

  return <AppleSignInButtonView className={className} label={label} loading={loading} onClick={handleClick} />;
};

export default AppleSignInButton;
