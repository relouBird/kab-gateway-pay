import { describe, expect, it } from "vitest";
import {
  compareMoney,
  currencyExponent,
  formatMoney,
  parseMoneyInput,
  toMoneyInput,
} from "./money";

describe("money", () => {
  it("utilise l'exposant de la devise", () => {
    expect(currencyExponent("XAF")).toBe(0);
    expect(currencyExponent("EUR")).toBe(2);
  });

  it("formate sans flottant, même au-delà de 2^53", () => {
    const text = formatMoney(
      { amountMinor: "9007199254740993", currencyCode: "XAF" },
      "fr",
    );
    expect(text.replace(/\D/g, "")).toBe("9007199254740993");
    expect(
      formatMoney({ amountMinor: "12345", currencyCode: "EUR" }, "en"),
    ).toBe("€123.45");
  });

  it("analyse une saisie selon l'exposant et refuse les décimales de trop", () => {
    expect(parseMoneyInput("1 000", "XAF")).toBe("1000");
    expect(parseMoneyInput("1000,5", "XAF")).toBeNull();
    expect(parseMoneyInput("12,5", "EUR")).toBe("1250");
    expect(parseMoneyInput("0,05", "EUR")).toBe("5");
    expect(parseMoneyInput("-3", "EUR")).toBeNull();
    expect(toMoneyInput({ amountMinor: "5", currencyCode: "EUR" })).toBe(
      "0.05",
    );
  });

  it("refuse de comparer deux devises", () => {
    const xaf = { amountMinor: "10", currencyCode: "XAF" } as const;
    expect(compareMoney(xaf, { ...xaf, amountMinor: "11" })).toBe(-1);
    expect(() =>
      compareMoney(xaf, { amountMinor: "10", currencyCode: "EUR" }),
    ).toThrow();
  });
});
