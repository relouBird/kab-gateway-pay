import {
  assertMethodTransition,
  assertDistinctApprover,
  assertPartnerTransition,
  contractIsCurrent,
  rangesOverlap,
  validateCatalogDraft,
} from "./catalog.rules";

describe("catalog rules", () => {
  it("rejects overlapping contract and technical limit periods", () => {
    expect(rangesOverlap("2026-01-01", "2026-03-31", "2026-03-31", null)).toBe(
      true,
    );
    expect(rangesOverlap("2026-01-01", "2026-03-30", "2026-03-31", null)).toBe(
      false,
    );
  });

  it("permits a period that is current on its inclusive end date", () => {
    expect(
      contractIsCurrent(
        [
          {
            validFrom: new Date("2026-01-01T00:00:00.000Z"),
            validTo: new Date("2026-01-10T00:00:00.000Z"),
          },
        ],
        new Date("2026-01-10T12:00:00.000Z"),
      ),
    ).toBe(true);
  });

  it("enforces partner and method state transitions and terminal states", () => {
    expect(() =>
      assertPartnerTransition("BROUILLON", "ACTIF", false),
    ).not.toThrow();
    expect(() => assertPartnerTransition("ACTIF", "ARCHIVE", true)).toThrow();
    expect(() => assertMethodTransition("ACTIVE", "DESACTIVEE")).not.toThrow();
    expect(() => assertMethodTransition("DESACTIVEE", "ACTIVE")).toThrow();
  });

  it("requires publication requester and approver to be distinct identities", () => {
    expect(() =>
      assertDistinctApprover("requester-1", "approver-2"),
    ).not.toThrow();
    expect(() =>
      assertDistinctApprover("same-identity", "same-identity"),
    ).toThrow();
  });

  it("rejects native amounts with mismatched currency or invalid period ranges", () => {
    expect(() =>
      validateCatalogDraft({
        revision: 1,
        countries: [{ code: "CM", isOpen: true }],
        currencies: [{ code: "XAF", isOpen: true }],
        partners: [
          {
            code: "TEST_PARTNER_001",
            type: "PROVIDER",
            nameFr: "Partenaire fictif de test",
            nameEn: "Fictitious test partner",
            countryCode: "CM",
            status: "BROUILLON",
            contacts: [],
            contracts: [
              {
                reference: "TEST-CONTRACT-ONLY",
                validFrom: "2026-12-01",
                validTo: "2026-12-31",
                externalLocation: null,
              },
            ],
            methods: [
              {
                code: "TEST_METHOD_001",
                type: "MOBILE_MONEY",
                nameFr: "Méthode fictive",
                nameEn: "Fictitious method",
                status: "BROUILLON",
                countryCodes: ["CM"],
                currencyCodes: ["XAF"],
                channels: ["WEB"],
                customerProfiles: ["INDIVIDUAL"],
                environments: ["SANDBOX"],
                restrictions: null,
                capabilities: [
                  {
                    code: "COLLECTION",
                    supported: true,
                    supportsPartial: false,
                    limits: [
                      {
                        currencyCode: "XAF",
                        minimum: { amountMinor: "1", currencyCode: "XAF" },
                        maximum: { amountMinor: "10", currencyCode: "EUR" },
                        validFrom: "2026-12-01",
                        validTo: null,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
    ).toThrow("limit currency must be supported");
  });
});
