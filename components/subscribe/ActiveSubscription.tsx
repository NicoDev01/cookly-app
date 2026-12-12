import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { showsExternalPaymentBranding } from "@/utils/paymentBranding";
import ExternalLink from "@/components/ExternalLink";
import { LEGAL_LINKS } from "@/utils/legalLinks";
import { ONB_IMG } from "@/components/onboarding/onboardingData";

/** Was Pro wirklich freischaltet: Free hat nur Kontingente für Importe und Scans. */
const PRO_FEATURES = [
  { label: "Unbegrenzt Rezepte importieren", hint: "Instagram, TikTok, Facebook und Websites" },
  { label: "Unbegrenzt Rezepte scannen", hint: "Kochbuchseiten, Rezeptkarten und Fotos" },
  { label: "Jederzeit kündbar" },
];

type Props = {
  onBack: () => void;
  onManage: () => void;
  onRestore?: () => void;
  loading?: string | null;
  notice?: string | null;
  unavailable?: string;
  price: string;
  period: string;
  billingLabel: string;
  status: string;
  paymentFailed: boolean;
};

export default function ActiveSubscription({
  onBack, onManage, onRestore, loading, notice, unavailable, price, period, billingLabel, status, paymentFailed,
}: Props) {
  return (
    <div className="min-h-screen bg-muted text-foreground font-sans pb-20">
      <div className="container mx-auto px-4 pb-8" style={{ paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 1rem)' }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-12">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="rounded-full bg-background/50 backdrop-blur-sm border shadow-sm"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </div>

        {/* Hero Section */}
        <div className="text-center mb-16 space-y-4">
          <img src={ONB_IMG.pro} alt="" className="mx-auto h-24 w-auto" />
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            Koche wie ein <span className="text-primary italic">Profi</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Importe und Rezept-Scans sind für dich unbegrenzt.
          </p>
        </div>

        {/* Single Pro Pricing Card */}
        <div className="max-w-xl mx-auto">
          <Card className="flex flex-col border-2 border-primary bg-primary/5 backdrop-blur-sm shadow-2xl shadow-primary/10 relative overflow-hidden group">

            <CardHeader className="pb-8">
              <CardTitle className="text-2xl font-bold flex items-center gap-2">
                Pro
                <Sparkles className="h-5 w-5 text-primary fill-primary/20" />
              </CardTitle>
              <CardDescription>Für leidenschaftliche Köche</CardDescription>
              <div className="mt-4 flex flex-col">
                <div className="flex items-baseline gap-1">
                  <span className="text-6xl font-bold tracking-tight text-primary transition-all duration-300">
                    {price}
                  </span>
                  <span className="text-muted-foreground text-xl">/{period}</span>
                </div>
                <p className="text-sm font-medium mt-2 text-primary">
                  {billingLabel}
                </p>
                {status && (
                  <p className={cn("mt-3 text-sm font-semibold", paymentFailed ? "text-destructive" : "text-foreground")}>
                    {status}
                  </p>
                )}
                {unavailable && (
                  <p className="mt-4 rounded-xl border border-primary/20 bg-background/70 p-3 text-sm text-muted-foreground">
                    {unavailable}
                  </p>
                )}
                {notice && (
                  <p className="mt-3 text-sm font-medium text-primary">
                    {notice}
                  </p>
                )}
              </div>
            </CardHeader>

            <CardContent className="flex-grow">
              <Separator className="mb-8 bg-primary/20" />
              <ul className="space-y-4">
                {PRO_FEATURES.map((feature) => (
                  <li key={feature.label} className="flex items-start gap-3 text-base group-hover:translate-x-1 transition-transform">
                    <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span>
                      <span className="block font-medium">{feature.label}</span>
                      {feature.hint && <span className="block text-sm text-muted-foreground">{feature.hint}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>

            <CardFooter className="pt-8 flex-col gap-3">
              <Button
                onClick={onManage}
                disabled={!!unavailable || !!loading}
                className="w-full h-14 text-lg font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 rounded-full"
              >
                {loading === 'manage' ? "Lädt..." : unavailable ? "Noch nicht verfügbar" : "Abo verwalten"}
              </Button>
              {onRestore && (
                <Button variant="ghost" onClick={onRestore} disabled={!!loading} className="w-full h-12 rounded-full">
                  {loading === "restore" ? "Wird wiederhergestellt..." : "Käufe wiederherstellen"}
                </Button>
              )}
            </CardFooter>
          </Card>
        </div>

        {/* Footer Info */}
        <div className="mt-20 text-center max-w-2xl mx-auto space-y-6">
          <div className="flex items-start justify-center gap-4 mb-4">
            <div className="flex flex-col items-center gap-1 opacity-50 grayscale hover:grayscale-0 transition-all">
              <span className="material-symbols-outlined text-4xl">lock</span>
              <span className="whitespace-nowrap text-[10px] font-bold uppercase tracking-wider">Sicher</span>
            </div>
            <div className="flex flex-col items-center gap-1 opacity-50 grayscale hover:grayscale-0 transition-all">
              <span className="material-symbols-outlined text-4xl">payments</span>
              <span className="whitespace-nowrap text-[10px] font-bold uppercase tracking-wider">
                {showsExternalPaymentBranding ? "Stripe" : "Store Billing"}
              </span>
            </div>
            {showsExternalPaymentBranding && (
              <div className="flex flex-col items-center gap-1 opacity-50 grayscale hover:grayscale-0 transition-all">
                <span className="material-symbols-outlined text-4xl">account_balance_wallet</span>
                <span className="whitespace-nowrap text-[10px] font-bold uppercase tracking-wider">PayPal</span>
              </div>
            )}
            {showsExternalPaymentBranding && (
              <div className="flex flex-col items-center gap-1 opacity-50 grayscale hover:grayscale-0 transition-all">
                <span className="material-symbols-outlined text-4xl">contactless</span>
                <span className="whitespace-nowrap text-[10px] font-bold uppercase tracking-wider">Google Pay</span>
              </div>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {showsExternalPaymentBranding
              ? "Sichere Zahlung über Stripe. Deine Daten werden verschlüsselt übertragen. Jederzeit kündbar über die Profileinstellungen."
              : "Die Zahlung erfolgt über deinen Store-Account. Das Abo verlängert sich automatisch um den gewählten Zeitraum zum angezeigten Preis, wenn es nicht spätestens 24 Stunden vor Ablauf gekündigt wird. Kündigen und verwalten kannst du es jederzeit in den Abo-Einstellungen deines Store-Accounts."}
          </p>
          <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground pt-1">
            <ExternalLink href={LEGAL_LINKS.terms} className="hover:underline">
              Nutzungsbedingungen (EULA)
            </ExternalLink>
            <span>•</span>
            <ExternalLink href={LEGAL_LINKS.privacy} className="hover:underline">
              Datenschutzerklärung
            </ExternalLink>
          </div>
          <div className="pt-2">
            <a
              href="mailto:hallo@cookly-app.com"
              className="text-xs font-bold text-primary hover:underline underline-offset-4"
            >
              Fragen? hallo@cookly-app.com
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
