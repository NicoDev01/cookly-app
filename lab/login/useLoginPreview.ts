import { useLocation } from 'react-router-dom';
import { useNotification } from '../../contexts/NotificationContext';
import type { LastAuthInfo } from '../../utils/lastAuthMethod';

function previewAuth(last: string | null): LastAuthInfo | null {
  if (last === 'none') return null;
  if (last === 'password') {
    return { primary: last, methods: [last], email: 'carina@beispiel.de', at: 0 };
  }
  const primary = last === 'google' ? 'google' : 'apple';
  return { primary, methods: [primary], at: 0 };
}

export function useLoginPreview() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const { showToast } = useNotification();
  const linkTo = (screen: string) => {
    const next = new URLSearchParams(params);
    next.set('screen', screen);
    return '?' + next;
  };

  return {
    screen: params.get('screen'),
    ios: (params.get('os') ?? 'ios') === 'ios',
    lastAuth: previewAuth(params.get('last')),
    signInTo: linkTo('signin'),
    signUpTo: linkTo('signup'),
    forgotTo: linkTo('forgot'),
    simulate: (action: string) => showToast('Labor: ' + action + ' simuliert.'),
  };
}
