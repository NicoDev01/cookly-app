export type OfferPrices = {
  pro_monthly: string;
  pro_yearly: string;
  yearlyPerMonth: string | null;
  yearlySavingsPercent: number | null;
};

type EuroPrice = { unitAmount: number; displayPrice: string };

/** Webpreise in Cent. Native Preise und Währungen werden direkt aus dem Store übernommen. */
export function webOfferPrices(pricing: { pro_monthly: EuroPrice; pro_yearly: EuroPrice }): OfferPrices {
  const { pro_monthly: monthly, pro_yearly: yearly } = pricing;
  return {
    pro_monthly: monthly.displayPrice,
    pro_yearly: yearly.displayPrice,
    yearlyPerMonth: new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(yearly.unitAmount / 1200),
    yearlySavingsPercent: monthly.unitAmount > 0
      ? Math.floor((1 - yearly.unitAmount / (monthly.unitAmount * 12)) * 100)
      : null,
  };
}
