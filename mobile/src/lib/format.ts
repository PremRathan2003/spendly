const eur = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

export const formatEUR = (n: number) => eur.format(n);
export const formatSigned = (n: number) =>
  (n > 0 ? "+" : n < 0 ? "−" : "") + eur.format(Math.abs(n));
