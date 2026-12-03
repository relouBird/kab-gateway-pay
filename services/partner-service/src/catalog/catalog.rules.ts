import {
  ISO_4217_CURRENCY_CODES,
  METHOD_CAPABILITIES,
  type CatalogDraftInput,
  type PartnerStatus,
  type PaymentMethodStatus,
} from "@kgpay/contracts";
import { BadRequestException, ConflictException } from "@nestjs/common";

const MAX_BIGINT = 9_223_372_036_854_775_807n;

export function rangesOverlap(
  firstFrom: string,
  firstTo: string | null,
  secondFrom: string,
  secondTo: string | null,
): boolean {
  return (
    (firstTo === null || secondFrom <= firstTo) &&
    (secondTo === null || firstFrom <= secondTo)
  );
}

function assertDate(value: string, field: string): void {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) ||
    new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) !== value
  ) {
    throw new BadRequestException(`${field} must be a valid ISO date.`);
  }
}

function assertPeriod(from: string, to: string | null, field: string): void {
  assertDate(from, `${field}.validFrom`);
  if (to !== null) {
    assertDate(to, `${field}.validTo`);
    if (to < from) {
      throw new BadRequestException(
        `${field}.validTo must not precede validFrom.`,
      );
    }
  }
}

function assertNoOverlap(
  periods: { from: string; to: string | null }[],
  field: string,
): void {
  for (let first = 0; first < periods.length; first += 1) {
    for (let second = first + 1; second < periods.length; second += 1) {
      if (
        rangesOverlap(
          periods[first].from,
          periods[first].to,
          periods[second].from,
          periods[second].to,
        )
      ) {
        throw new BadRequestException(`${field} periods must not overlap.`);
      }
    }
  }
}

function parseAmount(value: string, field: string): bigint {
  if (!/^(0|[1-9]\d*)$/.test(value)) {
    throw new BadRequestException(
      `${field} must be a non-negative integer string.`,
    );
  }
  const amount = BigInt(value);
  if (amount > MAX_BIGINT) {
    throw new BadRequestException(
      `${field} exceeds the PostgreSQL BIGINT range.`,
    );
  }
  return amount;
}

export function validateCatalogDraft(input: CatalogDraftInput): void {
  if (!Number.isSafeInteger(input.revision) || input.revision < 0) {
    throw new BadRequestException("revision must be a non-negative integer.");
  }

  const countryCodes = new Set<string>();
  for (const country of input.countries) {
    if (!/^[A-Z]{2}$/.test(country.code) || countryCodes.has(country.code)) {
      throw new BadRequestException(
        "Country codes must be unique ISO alpha-2 codes.",
      );
    }
    countryCodes.add(country.code);
  }

  const currencyCodes = new Set<string>();
  const allowedCurrencies = new Set<string>(ISO_4217_CURRENCY_CODES);
  for (const currency of input.currencies) {
    if (
      !allowedCurrencies.has(currency.code) ||
      currencyCodes.has(currency.code)
    ) {
      throw new BadRequestException(
        "Currency codes must be unique ISO 4217 codes.",
      );
    }
    currencyCodes.add(currency.code);
  }

  const partnerCodes = new Set<string>();
  const methodCodes = new Set<string>();
  for (const partner of input.partners) {
    if (
      !/^[A-Z][A-Z0-9_]{1,39}$/.test(partner.code) ||
      partnerCodes.has(partner.code)
    ) {
      throw new BadRequestException(
        "Partner codes must be unique and immutable identifiers.",
      );
    }
    partnerCodes.add(partner.code);
    if (!countryCodes.has(partner.countryCode)) {
      throw new BadRequestException(
        `Partner ${partner.code} must reference a registered country.`,
      );
    }

    for (const contract of partner.contracts) {
      if (!contract.reference.trim()) {
        throw new BadRequestException("Contract references are required.");
      }
      assertPeriod(contract.validFrom, contract.validTo, "contract");
    }
    assertNoOverlap(
      partner.contracts.map(({ validFrom, validTo }) => ({
        from: validFrom,
        to: validTo,
      })),
      `Partner ${partner.code} contract`,
    );

    for (const method of partner.methods) {
      if (
        !/^[A-Z][A-Z0-9_]{1,39}$/.test(method.code) ||
        methodCodes.has(method.code)
      ) {
        throw new BadRequestException(
          "Method codes must be globally unique identifiers.",
        );
      }
      methodCodes.add(method.code);
      if (!method.countryCodes.length || !method.currencyCodes.length) {
        throw new BadRequestException(
          `Method ${method.code} must declare a country and a native currency.`,
        );
      }
      if (new Set(method.countryCodes).size !== method.countryCodes.length) {
        throw new BadRequestException(
          `Method ${method.code} repeats a country.`,
        );
      }
      if (new Set(method.currencyCodes).size !== method.currencyCodes.length) {
        throw new BadRequestException(
          `Method ${method.code} repeats a currency.`,
        );
      }
      for (const countryCode of method.countryCodes) {
        const country = input.countries.find(
          ({ code }) => code === countryCode,
        );
        if (!country?.isOpen) {
          throw new BadRequestException(
            `Method ${method.code} references a country that is not open.`,
          );
        }
      }
      for (const currencyCode of method.currencyCodes) {
        const currency = input.currencies.find(
          ({ code }) => code === currencyCode,
        );
        if (!currency?.isOpen) {
          throw new BadRequestException(
            `Method ${method.code} references a currency that is not open.`,
          );
        }
      }
      if (
        new Set(method.capabilities.map(({ code }) => code)).size !==
        method.capabilities.length
      ) {
        throw new BadRequestException(
          `Method ${method.code} repeats a capability.`,
        );
      }
      for (const capability of method.capabilities) {
        if (
          !(METHOD_CAPABILITIES as readonly string[]).includes(capability.code)
        ) {
          throw new BadRequestException(
            `Method ${method.code} has an unsupported capability.`,
          );
        }
        if (capability.supportsPartial && capability.code !== "REFUND") {
          throw new BadRequestException(
            "Partial support is only valid for the REFUND capability.",
          );
        }
        if (!capability.supported && capability.limits.length) {
          throw new BadRequestException(
            `Unsupported capability ${capability.code} cannot define limits.`,
          );
        }
        const limitsByCurrency = new Map<
          string,
          { from: string; to: string | null }[]
        >();
        for (const limit of capability.limits) {
          if (
            limit.minimum.currencyCode !== limit.currencyCode ||
            limit.maximum.currencyCode !== limit.currencyCode ||
            !method.currencyCodes.includes(limit.currencyCode)
          ) {
            throw new BadRequestException(
              `Capability ${capability.code} limit currency must be supported by its method.`,
            );
          }
          const minimum = parseAmount(
            limit.minimum.amountMinor,
            "minimum.amountMinor",
          );
          const maximum = parseAmount(
            limit.maximum.amountMinor,
            "maximum.amountMinor",
          );
          if (minimum > maximum) {
            throw new BadRequestException(
              "A capability minimum must not exceed its maximum.",
            );
          }
          assertPeriod(limit.validFrom, limit.validTo, "capability limit");
          const periods = limitsByCurrency.get(limit.currencyCode) ?? [];
          periods.push({ from: limit.validFrom, to: limit.validTo });
          limitsByCurrency.set(limit.currencyCode, periods);
        }
        for (const [currencyCode, periods] of limitsByCurrency) {
          assertNoOverlap(
            periods,
            `Method ${method.code} ${capability.code} ${currencyCode}`,
          );
        }
      }
    }
  }
}

export function assertPartnerTransition(
  previous: PartnerStatus | undefined,
  next: PartnerStatus,
  wasEverActive: boolean,
): void {
  if (previous === next || previous === undefined) {
    if (next === "ARCHIVE" && wasEverActive) {
      throw new ConflictException(
        "A previously active partner cannot be archived.",
      );
    }
    return;
  }
  const allowed: Record<PartnerStatus, readonly PartnerStatus[]> = {
    BROUILLON: ["ACTIF", "ARCHIVE"],
    ACTIF: ["SUSPENDU"],
    SUSPENDU: ["ACTIF"],
    ARCHIVE: [],
  };
  if (!allowed[previous].includes(next)) {
    throw new ConflictException(
      `Partner transition ${previous} -> ${next} is not permitted.`,
    );
  }
  if (next === "ARCHIVE" && wasEverActive) {
    throw new ConflictException(
      "A previously active partner cannot be archived.",
    );
  }
}

export function assertMethodTransition(
  previous: PaymentMethodStatus | undefined,
  next: PaymentMethodStatus,
): void {
  if (previous === next || previous === undefined) return;
  const allowed: Record<PaymentMethodStatus, readonly PaymentMethodStatus[]> = {
    BROUILLON: ["EN_QUALIFICATION"],
    EN_QUALIFICATION: ["ACTIVE"],
    ACTIVE: ["SUSPENDUE", "DESACTIVEE"],
    SUSPENDUE: ["ACTIVE", "DESACTIVEE"],
    DESACTIVEE: [],
  };
  if (!allowed[previous].includes(next)) {
    throw new ConflictException(
      `Method transition ${previous} -> ${next} is not permitted.`,
    );
  }
}

export function assertDistinctApprover(
  requesterId: string,
  approverId: string,
): void {
  if (requesterId === approverId) {
    throw new ConflictException(
      "A requester cannot approve their own publication.",
    );
  }
}

export function contractIsCurrent(
  contracts: { validFrom: Date; validTo: Date | null }[],
  at = new Date(),
): boolean {
  const date = at.toISOString().slice(0, 10);
  return contracts.some(
    ({ validFrom, validTo }) =>
      validFrom.toISOString().slice(0, 10) <= date &&
      (validTo === null || validTo.toISOString().slice(0, 10) >= date),
  );
}
