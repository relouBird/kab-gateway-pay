import type { CurrencyCode, Money } from "@kgpay/contracts/transport";

/** Nombre de décimales de l'unité mineure (ISO 4217), fourni par la plateforme : XAF = 0, EUR = 2. */
export function currencyExponent(currencyCode: string): number {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currencyCode,
  }).resolvedOptions().maximumFractionDigits as number;
}

function toDecimalString(amountMinor: string, exponent: number): string {
  if (exponent === 0) return amountMinor;
  const padded = amountMinor.padStart(exponent + 1, "0");
  return `${padded.slice(0, -exponent)}.${padded.slice(-exponent)}`;
}

/** Montant localisé dans sa devise native, sans passer par un flottant ni convertir. */
export function formatMoney(money: Money, locale: string): string {
  if (!/^(0|[1-9]\d*)$/.test(money.amountMinor)) return "";
  const exponent = currencyExponent(money.currencyCode);
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currencyCode,
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  });
  return formatter.format(
    toDecimalString(money.amountMinor, exponent) as unknown as number,
  );
}

/** Convertit une saisie (« 1 000,50 ») en chaîne d'unités mineures ; `null` si invalide pour la devise. */
export function parseMoneyInput(
  input: string,
  currencyCode: CurrencyCode,
): string | null {
  const exponent = currencyExponent(currencyCode);
  const cleaned = input.replace(/[\s\u00a0\u202f]/g, "");
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1] ?? "";
  const fraction = match[2] ?? "";
  if (fraction.length > exponent) return null;
  const minor = `${whole}${fraction.padEnd(exponent, "0")}`.replace(
    /^0+(?=\d)/,
    "",
  );
  return minor;
}

/** Saisie éditable correspondant à un montant mineur (l'inverse de `parseMoneyInput`). */
export function toMoneyInput(money: Money): string {
  return toDecimalString(
    money.amountMinor,
    currencyExponent(money.currencyCode),
  );
}

/** Compare deux montants de même devise ; refuse toute comparaison implicite entre devises. */
export function compareMoney(left: Money, right: Money): -1 | 0 | 1 {
  if (left.currencyCode !== right.currencyCode) {
    throw new RangeError("Money currencies differ.");
  }
  const a = BigInt(left.amountMinor);
  const b = BigInt(right.amountMinor);
  return a === b ? 0 : a < b ? -1 : 1;
}
