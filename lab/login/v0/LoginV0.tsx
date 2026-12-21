/** v0 = abgenommener Stand (echte Auth-Views aus components/auth mit simuliertem lastAuth). */
import { useState, type ComponentProps } from 'react';
import { AppleSignInButtonView } from '../../../components/auth/AppleSignInButtonView';
import { SignInView } from '../../../components/auth/SignInView';
import { SignUpView } from '../../../components/auth/SignUpView';
import { ForgotPasswordView } from '../../../components/auth/ForgotPasswordView';
import { useLoginPreview } from '../useLoginPreview';

function LegalLink(props: ComponentProps<'a'>) {
  return <a {...props} target="_blank" rel="noopener noreferrer" />;
}

export default function LoginV0() {
  const preview = useLoginPreview();
  return <Preview key={preview.screen + ':' + preview.lastAuth?.primary} {...preview} />;
}

function Preview({ screen, ios, lastAuth, signInTo, forgotTo, signUpTo, simulate }: ReturnType<typeof useLoginPreview>) {
  const [codeSent, setCodeSent] = useState(false);

  if (screen === 'forgot') {
    return (
      <ForgotPasswordView
        lastAuth={lastAuth}
        signInTo={signInTo}
        reset={codeSent}
        onSendCode={() => { setCodeSent(true); simulate('Codeversand'); }}
        onResetPassword={() => simulate('Zurücksetzen')}
      />
    );
  }
  if (screen === 'signup') {
    return (
      <SignUpView
        lastAuth={lastAuth}
        signInTo={signInTo}
        LegalLink={LegalLink}
        verify={codeSent}
        onSignUp={() => { setCodeSent(true); simulate('Registrierung'); }}
        onVerify={() => simulate('Bestätigung')}
        onBack={() => setCodeSent(false)}
      />
    );
  }
  return (
    <SignInView
      lastAuth={lastAuth}
      LegalLink={LegalLink}
      forgotTo={forgotTo}
      signUpTo={signUpTo}
      appleButton={ios && <AppleSignInButtonView className="rounded-full py-3 mb-4" onClick={() => simulate('Apple-Login')} />}
      onGoogle={() => simulate('Google-Login')}
      onSignIn={() => simulate('Anmeldung')}
    />
  );
}
