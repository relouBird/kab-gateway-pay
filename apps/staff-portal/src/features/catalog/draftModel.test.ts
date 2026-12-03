import { describe, expect, it } from "vitest";
import type { CatalogDraftDetail } from "@kgpay/contracts/transport";
import {
  activeMethodCodes,
  emptyMethod,
  emptyPartner,
  toForm,
  toInput,
  validateInput,
} from "./draftModel";

const detail: CatalogDraftDetail = {
  id: "d1",
  revision: 3,
  sourceVersion: null,
  createdBy: "u1",
  createdAt: "2026-12-01T00:00:00.000Z",
  countries: [{ code: "CM", isOpen: true }],
  currencies: [{ code: "XAF", isOpen: true }],
  partners: [
    {
      code: "PARTNER_A",
      type: "PROVIDER",
      nameFr: "Partenaire",
      nameEn: "Partner",
      countryCode: "CM",
      status: "ACTIF",
      contacts: [{ label: "Ops", email: "ops@example.org" }],
      contracts: [],
      methods: [
        {
          code: "MM_A",
          type: "QR_CODE",
          nameFr: "MM",
          nameEn: "MM",
          status: "ACTIVE",
          countryCodes: ["CM"],
          currencyCodes: ["XAF"],
          channels: ["WEB"],
          customerProfiles: ["INDIVIDUAL"],
          environments: ["SANDBOX"],
          imageId: null,
          imageUrl: null,
          restrictions: "Note interne",
          capabilities: [
            {
              code: "COLLECTION",
              supported: true,
              supportsPartial: false,
              limits: [
                {
                  currencyCode: "XAF",
                  minimum: { amountMinor: "100", currencyCode: "XAF" },
                  maximum: { amountMinor: "500000", currencyCode: "XAF" },
                  validFrom: "2026-01-01",
                  validTo: null,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

describe("draftModel", () => {
  it("conserve les restrictions et les montants lors d'un aller-retour", () => {
    const result = toInput(toForm(detail), 3);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const method = result.input.partners[0]?.methods[0];
    expect(method?.restrictions).toBe("Note interne");
    expect(method?.type).toBe("QR_CODE");
    expect(method?.capabilities[0]?.limits[0]?.maximum).toEqual({
      amountMinor: "500000",
      currencyCode: "XAF",
    });
  });

  it("convertit la saisie en unités mineures sans flottant", () => {
    const form = toForm(detail);
    const limit = form.partners[0]?.methods[0]?.capabilities[0]?.limits[0];
    if (!limit) throw new Error("limite absente");
    limit.currencyCode = "EUR";
    limit.min = "0,10";
    limit.max = "1 000,05";
    const result = toInput(form, 3);
    if (!result.ok) throw new Error("conversion refusée");
    const converted =
      result.input.partners[0]?.methods[0]?.capabilities[0]?.limits[0];
    expect(converted?.minimum.amountMinor).toBe("10");
    expect(converted?.maximum.amountMinor).toBe("100005");
  });

  it("signale le chemin d'un montant invalide pour la devise", () => {
    const form = toForm(detail);
    const limit = form.partners[0]?.methods[0]?.capabilities[0]?.limits[0];
    if (!limit) throw new Error("limite absente");
    limit.min = "10,5";
    const result = toInput(form, 3);
    expect(result).toEqual({
      ok: false,
      paths: ["partners[0].methods[0].capabilities[0].limits[0].minimum"],
    });
  });

  it("liste uniquement les méthodes ACTIVE pour l'attestation", () => {
    const form = toForm(detail);
    expect(activeMethodCodes(form)).toEqual(["MM_A"]);
    const extra = emptyMethod();
    extra.code = "MM_B";
    form.partners[0]?.methods.push(extra);
    expect(activeMethodCodes(form)).toEqual(["MM_A"]);
  });

  it("rejette un partenaire vide via le schéma partagé", async () => {
    const form = toForm(detail);
    form.partners.push(emptyPartner());
    const result = toInput(form, 3);
    if (!result.ok) throw new Error("conversion refusée");
    const paths = await validateInput(result.input);
    expect(paths.some((path) => path.startsWith("partners[1]"))).toBe(true);
  });
});
