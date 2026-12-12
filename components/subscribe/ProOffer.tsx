import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Infinity as Unlimited, Sparkles } from 'lucide-react';
import { ONB_IMG } from '@/components/onboarding/onboardingData';
import ExternalLink from '@/components/ExternalLink';
import { LEGAL_LINKS } from '@/utils/legalLinks';
import pancakes from '@/assets/pancakes.webp';
import bowl from '@/assets/bowl.webp';
import type { PlanId } from '@/services/billing';
import type { OfferPrices } from './offerPrices';
import './subscribe.css';

type Props = {
  quota?: { remaining: number; limit: number } | null;
  prices: OfferPrices | null;
  loading?: PlanId | 'restore' | null;
  notice?: string | null;
  onBack: () => void;
  onPurchase: (plan: PlanId) => void;
  onRestore?: () => void;
  onRetry?: () => void;
};

export default function ProOffer({ quota, prices, loading, notice, onBack, onPurchase, onRestore, onRetry }: Props) {
  const [selected, setSelected] = useState<PlanId>('pro_monthly');
  const offers = [
    { id: 'pro_monthly', label: 'Monatlich', detail: 'Monatlich kündbar' },
    { id: 'pro_yearly', label: 'Jährlich', detail: prices?.yearlyPerMonth ? '≈ ' + prices.yearlyPerMonth + ' pro Monat' : 'Jährliche Abrechnung' },
  ] as const;
  const savings = prices?.yearlySavingsPercent ?? 0;
  const busy = !!loading;
  const purchaseLabel = onRetry ? 'Preise erneut laden'
    : busy && loading !== 'restore' ? 'Wird vorbereitet …'
    : prices || notice ? 'Pro freischalten' : 'Preise werden geladen …';
  return (
    <main className="cookly-paywall font-sans">
      <div className="pw-wrap">
        <header>
          <button type="button" aria-label="Zurück zum Profil" onClick={onBack} disabled={busy}><ArrowLeft size={20} /></button>
          <span>Cookly <em>Pro</em></span>
        </header>
        <div className="pw-hero" aria-hidden="true">
          <img alt="" src={pancakes} />
          <img alt="" src={ONB_IMG.pro} />
          <img alt="" src={bowl} />
        </div>
        <h1>Koche wie ein <em>Profi</em></h1>
        <p className="pw-intro">Importiere unbegrenzt Rezepte aus Social&nbsp;Media, von Websites und aus Fotos.</p>
        <div className="pw-compare">
          <div>
            <span>Free</span>
            <strong>{!quota ? 'Begrenzt' : quota.remaining ? `${quota.remaining} von ${quota.limit} übrig` : 'Aufgebraucht'}</strong>
          </div>
          <ArrowRight size={19} aria-hidden="true" />
          <div>
            <span>Cookly Pro</span>
            <strong><Unlimited size={22} strokeWidth={2.3} aria-hidden="true" /> Unbegrenzt</strong>
          </div>
        </div>

        <fieldset disabled={busy || !prices}>
          <legend>Wähle dein Abo</legend>
          <div className="pw-offers">
            {offers.map(offer => (
              <label key={offer.id}>
                <input type="radio" name="plan" checked={selected === offer.id}
                  onChange={() => setSelected(offer.id)} />
                {offer.id === 'pro_yearly' && savings > 0 && <span className="pw-saving">{savings} % sparen</span>}
                <span className="pw-period"><i aria-hidden="true"><Check size={13} strokeWidth={3.5} /></i>{offer.label}</span>
                <strong>{prices?.[offer.id] ?? '–'}</strong>
                <span className="pw-detail">{offer.detail}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className="pw-buy" disabled={busy || (!prices && !onRetry)} onClick={onRetry ?? (() => onPurchase(selected))}>
          <Sparkles size={20} aria-hidden="true" />
          {purchaseLabel}
        </button>
        {notice && <p className="pw-notice" role="status">{notice}</p>}
        {prices && <p className="pw-terms" aria-live="polite">
          {prices[selected]} pro {selected === 'pro_yearly' ? 'Jahr' : 'Monat'} · Jederzeit kündbar<br />Das Abo verlängert sich automatisch.
        </p>}
        <button type="button" className="pw-free" onClick={onBack} disabled={busy}>Kostenlos weitermachen</button>
        {onRestore && (
          <button type="button" className="pw-restore" disabled={busy} onClick={onRestore}>
            {loading === 'restore' ? 'Wird wiederhergestellt …' : 'Käufe wiederherstellen'}
          </button>
        )}
        <footer>
          <ExternalLink href={LEGAL_LINKS.terms}>Nutzungsbedingungen</ExternalLink>
          <span aria-hidden="true">·</span>
          <ExternalLink href={LEGAL_LINKS.privacy}>Datenschutz</ExternalLink>
        </footer>
      </div>
    </main>
  );
}
