import React from 'react';
import { useLocation } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import { useNotification } from '../../contexts/NotificationContext';

/** v0 = echte Komponente aus der App. Labor: ?p= steht für die Quelle aus dem Onboarding, ?os=android für das Gerät. */
const EmptyV0: React.FC = () => {
  const { search } = useLocation();
  const { showToast } = useNotification();
  const query = new URLSearchParams(search);
  const source = query.get('p');
  return (
    <EmptyState
      key={search}
      sources={source ? [source] : undefined}
      os={query.get('os') === 'android' ? 'android' : 'ios'}
      openAddModal={(options) => showToast(`Labor: öffnet ${options?.initialTab === 'manual' ? 'das Formular' : 'den Foto-Scan'}.`)}
    />
  );
};

export default EmptyV0;
