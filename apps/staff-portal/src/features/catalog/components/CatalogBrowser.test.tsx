import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import type {
  CatalogMethodView,
  CatalogPartnerView,
} from "@kgpay/contracts/transport";
import i18n from "../../../i18n";
import { rowsFromPartners } from "../catalogUtils";
import { CatalogBrowser } from "./CatalogBrowser";

vi.mock("../../../services/partnerService", () => ({
  partnerMediaUrl: () => null,
}));

function method(
  code: string,
  type: CatalogMethodView["type"],
  currency: CatalogMethodView["currencyCodes"][number],
): CatalogMethodView {
  return {
    code,
    type,
    nameFr: code,
    nameEn: code,
    status: "ACTIVE",
    countryCodes: ["CM"],
    currencyCodes: [currency],
    channels: ["WEB"],
    customerProfiles: ["INDIVIDUAL"],
    environments: ["SANDBOX"],
    imageId: null,
    imageUrl: null,
    capabilities: [
      {
        code: "COLLECTION",
        supported: true,
        supportsPartial: false,
        limits: [
          {
            currencyCode: currency,
            minimumAmountMinor: "1000",
            maximumAmountMinor: "500000",
            validFrom: "2026-01-01",
            validTo: null,
          },
        ],
      },
    ],
  };
}

const partners: CatalogPartnerView[] = [
  {
    code: "PARTNER_A",
    type: "PROVIDER",
    nameFr: "Partenaire A",
    nameEn: "Partner A",
    countryCode: "CM",
    status: "ACTIF",
    methods: [
      method("MM_XAF", "MOBILE_MONEY", "XAF"),
      method("CARD_EUR", "CARD", "EUR"),
      method("QR_XAF", "QR_CODE", "XAF"),
    ],
  },
];

async function renderBrowser() {
  await i18n.changeLanguage("fr");
  const rows = rowsFromPartners(partners);
  render(
    <I18nextProvider i18n={i18n}>
      <CatalogBrowser rows={rows} matrixRows={rows} partners={partners} />
    </I18nextProvider>,
  );
}

describe("CatalogBrowser", () => {
  it("groupe par catégorie et précise que QR est une présentation", async () => {
    await renderBrowser();
    expect(
      screen.getByRole("heading", { name: /Mobile Money/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Card/ })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /QR Code/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/présentation possible/)).toBeInTheDocument();
  });

  it("filtre par devise et affiche la matrice des capacités", async () => {
    const user = userEvent.setup();
    await renderBrowser();
    await user.selectOptions(screen.getByLabelText("Devise"), "EUR");
    expect(screen.getAllByText("CARD_EUR").length).toBeGreaterThan(0);
    expect(screen.queryByText("MM_XAF")).not.toBeInTheDocument();
    expect(screen.queryAllByText("MM_XAF")).toHaveLength(0);
    await user.click(
      screen.getByRole("tab", { name: "Matrice des capacités" }),
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});
