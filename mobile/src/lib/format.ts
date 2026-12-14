const eur = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const eurWhole = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const formatEUR = (n: number) => eur.format(n);
export const formatEURWhole = (n: number) => eurWhole.format(n);
export const formatSigned = (n: number) =>
  (n > 0 ? "+" : n < 0 ? "−" : "") + eur.format(Math.abs(n));
export const formatPct = (n: number) => `${Math.round(n * 100)}%`;
