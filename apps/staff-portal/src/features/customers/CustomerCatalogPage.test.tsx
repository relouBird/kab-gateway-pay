import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomerCatalogVersion } from "@kgpay/contracts/transport";
import i18n from "../../i18n";
import {
  customerService,
  hasCustomerPermission,
} from "../../services/customerService";
import { CustomerCatalogPage } from "./CustomerCatalogPage";

vi.mock("../../services/customerService", () => ({
  customerService: {
    listCatalogs: vi.fn(),
    getCatalog: vi.fn(),
    createCatalogDraft: vi.fn(),
    saveCatalogDraft: vi.fn(),
    publishCatalog: vi.fn(),
  },
  hasCustomerPermission: vi.fn(),
}));

vi.mock("../../services/authService", () => ({
  authService: { stepUp: vi.fn() },
}));

const catalog: CustomerCatalogVersion = {
  id: "catalog-1",
  version: 1,
  status: "DRAFT",
  formFields: [
    {
      code: "FULL_NAME",
      type: "TEXT",
      label: { fr: "Nom complet", en: "Full name" },
      required: true,
      archived: false,
    },
  ],
  documentRequirements: [],
  rejectionReasons: [
    {
      code: "DOCUMENT_EXPIRED",
      label: { fr: "Document expiré", en: "Document expired" },
      help: { fr: "Aide expiré", en: "Expired help" },
      detailRequired: false,
    },
    {
      code: "OTHER",
      label: { fr: "Autre motif", en: "Other reason" },
      help: { fr: "Autre aide", en: "Other help" },
      detailRequired: true,
    },
  ],
};

function renderPage() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <CustomerCatalogPage />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

async function openFirstCatalog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: /Version 1/ }));
}

beforeEach(async () => {
  await i18n.changeLanguage("fr");
  vi.clearAllMocks();
  vi.mocked(hasCustomerPermission).mockReturnValue(true);
  vi.mocked(customerService.listCatalogs).mockResolvedValue([
    {
      id: catalog.id,
      version: catalog.version,
      status: catalog.status,
      createdAt: "2026-12-01T00:00:00.000Z",
      publishedAt: null,
    },
  ]);
  vi.mocked(customerService.getCatalog).mockResolvedValue(catalog);
  vi.mocked(customerService.saveCatalogDraft).mockResolvedValue(catalog);
});

describe("CustomerCatalogPage", () => {
  it("affiche les versions avant de charger leurs détails", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Versions du catalogue" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: /Version 1/ }),
    ).toBeInTheDocument();
    expect(customerService.getCatalog).not.toHaveBeenCalled();
  });

  it("édite les motifs en lignes puis enregistre les tableaux du catalogue", async () => {
    const user = userEvent.setup();
    renderPage();
    await openFirstCatalog(user);

    const reasonRow = await screen.findByRole("group", {
      name: "Document expiré",
    });
    const reasonCode = within(reasonRow).getByLabelText("Code du motif");
    await user.clear(reasonCode);
    await user.type(reasonCode, "DOCUMENT_OUTDATED");
    await user.click(screen.getByRole("button", { name: "Ajouter un motif" }));
    expect(
      await screen.findByRole("group", { name: "Nouveau motif" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Enregistrer le brouillon" }),
    );

    await waitFor(() => {
      expect(customerService.saveCatalogDraft).toHaveBeenCalledWith(
        catalog.id,
        expect.objectContaining({
          formFields: catalog.formFields,
          documentRequirements: [],
          rejectionReasons: [
            expect.objectContaining({ code: "DOCUMENT_OUTDATED" }),
            expect.objectContaining({ code: "OTHER" }),
            expect.objectContaining({ code: "REASON_1" }),
          ],
        }),
      );
    });
    expect(
      screen.queryByRole("textbox", { name: /JSON/i }),
    ).not.toBeInTheDocument();
  });

  it("présente les versions publiées en lecture seule", async () => {
    const publishedCatalog = { ...catalog, status: "PUBLISHED" as const };
    vi.mocked(customerService.listCatalogs).mockResolvedValue([
      {
        id: publishedCatalog.id,
        version: publishedCatalog.version,
        status: publishedCatalog.status,
        createdAt: "2026-12-01T00:00:00.000Z",
        publishedAt: "2026-12-01T00:00:00.000Z",
      },
    ]);
    vi.mocked(customerService.getCatalog).mockResolvedValue(publishedCatalog);

    renderPage();
    await openFirstCatalog(userEvent.setup());

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Version publiée - lecture seule",
    );
    const otherReason = screen.getByRole("group", { name: "Autre motif" });
    expect(within(otherReason).getByLabelText("Code du motif")).toHaveAttribute(
      "readonly",
    );
    expect(
      screen.queryByRole("button", { name: "Enregistrer le brouillon" }),
    ).not.toBeInTheDocument();
  });

  it("met à jour les champs et pièces dans le même brouillon", async () => {
    const user = userEvent.setup();
    renderPage();
    await openFirstCatalog(user);

    const fieldRow = await screen.findByRole("group", { name: "Nom complet" });
    await user.click(
      within(fieldRow).getByLabelText("Archiver pour les nouveaux dossiers"),
    );
    await user.click(screen.getByRole("button", { name: "Ajouter une pièce" }));

    await user.click(
      screen.getByRole("button", { name: "Enregistrer le brouillon" }),
    );

    await waitFor(() => {
      expect(customerService.saveCatalogDraft).toHaveBeenCalledWith(
        catalog.id,
        expect.objectContaining({
          formFields: [
            expect.objectContaining({ code: "FULL_NAME", archived: true }),
          ],
          documentRequirements: [
            expect.objectContaining({
              code: "DOCUMENT_1",
              allowedMimeTypes: ["application/pdf"],
            }),
          ],
        }),
      );
    });
  });

  it("affiche l’aperçu avec les libellés de la langue choisie", async () => {
    const user = userEvent.setup();
    renderPage();
    await openFirstCatalog(user);

    expect(await screen.findByLabelText("Nom complet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Anglais" }));

    expect(screen.getByLabelText("Full name")).toBeInTheDocument();
  });
});
