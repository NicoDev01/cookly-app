import React, { useState } from 'react';
import { createUuid } from '../../utils/uuid';
import Sheet from '../weekly/BottomSheet';
import { input, inputCard, muted, primaryButton } from './profileStyles';

type Props = {
  email?: string;
  /** `true`, wenn angekommen; Fehler meldet die Seite selbst, der Text bleibt dann stehen. */
  onSend: (message: string, email: string, requestId: string) => Promise<boolean>;
  onClose: () => void;
};

/** „Feedback und Hilfe“: Nachricht direkt aus der App, ohne Mailprogramm. */
const FeedbackSheet: React.FC<Props> = ({ email: accountEmail = '', onSend, onClose }) => {
  const [email, setEmail] = useState(accountEmail);
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [requestId] = useState(createUuid);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!message.trim() || state === 'sending') return;
    setState('sending');
    const sent = await onSend(message.trim(), email.trim(), requestId).catch(() => false);
    setState(sent ? 'sent' : 'idle');
  };

  if (state === 'sent') {
    return (
      <Sheet title="Danke für deine Nachricht!" onClose={onClose}>
        <p role="status" className={`break-words pb-2 ${muted}`}>Wir antworten dir an {email.trim()}.</p>
      </Sheet>
    );
  }

  return (
    <Sheet title="Sende uns eine Nachricht" onClose={onClose}>
      <form onSubmit={send} className="space-y-4 pb-2">
        <div>
          <label htmlFor="feedback-email" className={`mb-1.5 block text-sm ${muted}`}>E-Mail-Adresse (für Rückfragen)</label>
          <div className={inputCard}>
            <input id="feedback-email" type="email" required autoComplete="email" className={`${input} h-12`} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <div className={inputCard}>
          <textarea
            aria-label="Nachricht"
            required
            rows={6}
            maxLength={4000}
            className={`${input} resize-none py-3 leading-relaxed`}
            placeholder="Egal ob Lob, Kritik oder Fragen: Schreib uns, was dir auffällt und welche Funktionen dir wichtig wären. Wir lesen und beantworten jede Nachricht."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
        <button type="submit" disabled={!message.trim() || state === 'sending'} className={primaryButton}>{state === 'sending' ? 'Wird gesendet…' : 'Senden'}</button>
      </form>
    </Sheet>
  );
};

export default FeedbackSheet;
