import { useState } from 'react';
import { IconButton } from '../ui/cookly/IconButton';
import { Input } from '../ui/cookly/Input';

type FieldProps = { value: string; onChange: (value: string) => void };

export function EmailField({ value, onChange }: FieldProps) {
  return (
    <Input
      type="email"
      label="E-Mail"
      icon="mail"
      name="email"
      autoComplete="username"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
      placeholder="deine@email.de"
    />
  );
}

export function PasswordField({ value, onChange, current, confirm, reset }: FieldProps & {
  current?: boolean;
  confirm?: boolean;
  reset?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const label = confirm ? 'Passwort bestätigen' : reset ? 'Neues Passwort' : 'Passwort';
  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        label={label}
        icon="lock"
        name={confirm ? 'confirmPassword' : 'password'}
        autoComplete={current ? 'current-password' : 'new-password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        minLength={current ? undefined : 8}
        placeholder={current || reset ? '••••••••' : confirm ? 'Passwort wiederholen' : 'Mindestens 8 Zeichen'}
        helper={reset && !confirm ? 'Mindestens 8 Zeichen' : undefined}
        className="pr-12"
      />
      <div className="absolute right-2 top-[calc(50%+10px)] -translate-y-1/2">
        <IconButton
          icon={visible ? 'visibility_off' : 'visibility'}
          variant="default"
          size="sm"
          onClick={() => setVisible(!visible)}
          aria-label={`${confirm ? 'Passwortbestätigung' : label} ${visible ? 'verbergen' : 'anzeigen'}`}
        />
      </div>
    </div>
  );
}
