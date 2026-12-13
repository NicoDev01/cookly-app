import React, { useState } from 'react';
import { ChevronRight, Pencil } from 'lucide-react';
import Sheet from '../weekly/BottomSheet';
import { input, inputCard, muted, primaryButton, row, rowIcon } from './profileStyles';

type Props = {
  name?: string;
  isPro: boolean;
  /** Wo das Abo in dieser App läuft; ohne Store (Web) geht es ins Stripe-Kundenportal. */
  store?: 'App Store' | 'Play Store';
  /** `true`, wenn gespeichert; Fehler meldet die Seite selbst. */
  onRename: (name: string) => Promise<boolean>;
  /** `true`, wenn Pro danach aktiv ist; Fehler meldet die Seite selbst. */
  onRestore: () => Promise<boolean>;
  onManage: () => void;
  /** Nur Web-Abos lassen sich direkt hier kündigen. */
  onCancel?: () => void;
  onSignOut: () => void;
  /** Öffnet die Sicherheitsabfrage der Seite. */
  onDelete: () => void;
  onClose: () => void;
};

/** „Mein Account“: Nutzername und Abo mit eigener Ansicht, dazu Abmelden und Konto löschen. */
const AccountSheet: React.FC<Props> = ({ name, isPro, store, onRename, onRestore, onManage, onCancel, onSignOut, onDelete, onClose }) => {
  const [view, setView] = useState<'home' | 'name' | 'plan'>('home');
  const home = () => setView('home');

  if (view === 'name') {
    return <Sheet title="Nutzername ändern" onBack={home} onClose={onClose}><NameForm name={name} onRename={onRename} onSaved={home} /></Sheet>;
  }
  if (view === 'plan') {
    return (
      <Sheet title="Abo verwalten" onBack={home} onClose={onClose}>
        {store ? <StorePlan store={store} onRestore={onRestore} onManage={onManage} /> : !isPro ? <p className={muted}>Du hast kein laufendes Abo.</p> : (
          <div className="space-y-3 pb-2">
            <button type="button" onClick={onManage} className={primaryButton}>Kundenportal öffnen</button>
            {onCancel && <button type="button" onClick={onCancel} className={`block min-h-11 w-full font-semibold ${muted}`}>Abo kündigen</button>}
          </div>
        )}
      </Sheet>
    );
  }
  return (
    <Sheet title="Mein Account" onClose={onClose}>
      <div className="space-y-3 pb-2">
        <button type="button" onClick={() => setView('name')} aria-label={`Nutzername ändern, aktuell ${name || 'kein Name'}`} className={row}>
          <span className="min-w-0 truncate">{name || 'Name hinzufügen'}</span>
          <Pencil className={rowIcon} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => setView('plan')} className={row}>
          Abo verwalten
          <ChevronRight className={rowIcon} aria-hidden="true" />
        </button>
        <button type="button" onClick={onSignOut} className={row}>Abmelden</button>
        <button type="button" onClick={onDelete} className={`${row} !text-destructive`}>Konto löschen</button>
      </div>
    </Sheet>
  );
};

const NameForm = ({ name, onRename, onSaved }: { name?: string; onRename: Props['onRename']; onSaved: () => void }) => {
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const next = draft.trim();

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!next || next === name || saving) return;
    setSaving(true);
    const saved = await onRename(next).catch(() => false);
    setSaving(false);
    if (saved) onSaved();
  };

  return (
    <form onSubmit={save} className="space-y-4 pb-2">
      {name && <p className={`truncate ${muted}`}>Aktuell: <span className="font-semibold text-text-primary-light dark:text-text-primary-dark">{name}</span></p>}
      <div className={inputCard}>
        <input
          aria-label="Neuer Name"
          placeholder="Neuer Name"
          className={`${input} h-12`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={40}
        />
      </div>
      <button type="submit" disabled={!next || next === name || saving} className={primaryButton}>{saving ? 'Wird gespeichert…' : 'Speichern'}</button>
    </form>
  );
};

const StorePlan = ({ store, onRestore, onManage }: { store: string; onRestore: Props['onRestore']; onManage: () => void }) => {
  const [state, setState] = useState<'idle' | 'busy' | 'restored' | 'none'>('idle');

  const restore = async () => {
    setState('busy');
    try {
      setState(await onRestore() ? 'restored' : 'none');
    } catch {
      setState('idle');
    }
  };

  return (
    <div className="space-y-4 pb-2">
      <p className={`leading-relaxed ${muted}`}>
        Du hast bereits ein Abo gekauft oder deinen Cookly-Account gewechselt? Oder wird dein Abo nicht richtig angezeigt? Dann stelle deinen Kauf hier wieder her.
      </p>
      <button type="button" onClick={restore} disabled={state === 'busy'} className={primaryButton}>{state === 'busy' ? 'Wird geprüft…' : 'Kauf wiederherstellen'}</button>
      <p role="status" className="text-center font-semibold text-text-primary-light empty:hidden dark:text-text-primary-dark">
        {state === 'restored' && 'Dein Pro-Abo ist aktiv.'}
        {state === 'none' && `Kein Abo gefunden. Bist du im ${store} mit dem richtigen Konto angemeldet?`}
      </p>
      <p className={`text-center text-sm ${muted}`}>
        Weitere Optionen findest du im{' '}
        <button type="button" onClick={onManage} className="inline rounded-none font-semibold underline underline-offset-4">{store}</button>.
      </p>
    </div>
  );
};

export default AccountSheet;
