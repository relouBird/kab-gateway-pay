import { fireEvent, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  CustomerCatalogVersion,
  CustomerFileResponse,
  CustomerSelfResponse,
} from "@kgpay/contracts/transport";
import { ApiError } from "../services/http/apiError";
import { customerService } from "../services/customerService";
import { useSessionStore } from "../stores/sessionStore";
import i18n from "../i18n";
import { CustomerFileDocumentsPage } from "./CustomerFileDocumentsPage";
import { CustomerFileLayout } from "../components/layout/CustomerFileLayout";
import { CustomerFilePage } from "./CustomerFilePage";
import { CustomerFileProfilePage } from "./CustomerFileProfilePage";
import { CustomerFileReviewPage } from "./CustomerFileReviewPage";

vi.mock("../services/customerService", () => ({
  customerService: {
    getMe: vi.fn(),
    getFile: vi.fn(),
    getTimeline: vi.fn(),
    getCatalog: vi.fn(),
    saveProfile: vi.fn(),
    uploadDocument: vi.fn(),
    readDocument: vi.fn(),
    deleteDocument: vi.fn(),
    submit: vi.fn(),
    reapply: vi.fn(),
  },
}));

const formField = {
  code: "DISPLAY_NAME",
  type: "TEXT" as const,
  label: { fr: "Nom d’affichage", en: "Display name" },
  required: false,
  archived: false,
};

const catalog: CustomerCatalogVersion = {
  id: "catalog-1",
  version: 1,
  status: "PUBLISHED",
  formFields: [formField],
  documentRequirements: [
    {
      code: "IDENTITY_DOCUMENT",
      label: { fr: "Pièce d’identité", en: "Identity document" },
      required: false,
      allowedMimeTypes: ["application/pdf"],
    },
  ],
  rejectionReasons: [
    {
      code: "OTHER",
      label: { fr: "Autre", en: "Other" },
      help: { fr: "Autre", en: "Other" },
      detailRequired: true,
    },
  ],
};

const file: CustomerFileResponse = {
  id: "file-1",
  status: "BROUILLON",
  version: 0,
  profileVersion: 0,
  catalogVersionId: catalog.id,
  assignedTo: null,
  previousFileId: null,
  rejectionReasonCode: null,
  rejectionDetail: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  submittedAt: null,
  profile: {},
  missingItems: [],
  documents: [],
  catalog: {
    version: catalog.version,
    formFields: catalog.formFields,
    documentRequirements: catalog.documentRequirements,
  },
};

function selfResponse(
  value: CustomerFileResponse | null = file,
): CustomerSelfResponse {
  return value
    ? {
        customerId: "customer-1",
        globalStatus: "EN_PREPARATION",
        file: value,
      }
    : { status: "EN_PREPARATION" };
}

function renderAt(path = "/file") {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/file" element={<CustomerFileLayout />}>
            <Route index element={<CustomerFilePage />} />
            <Route path="profile" element={<CustomerFileProfilePage />} />
            <Route path="documents" element={<CustomerFileDocumentsPage />} />
            <Route path="review" element={<CustomerFileReviewPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage("fr");
  vi.clearAllMocks();
  useSessionStore.setState({ status: "authenticated" });
  vi.mocked(customerService.getMe).mockResolvedValue(selfResponse());
  vi.mocked(customerService.getFile).mockResolvedValue(file);
  vi.mocked(customerService.getTimeline).mockResolvedValue([]);
  vi.mocked(customerService.getCatalog).mockResolvedValue(catalog);
});

describe("CustomerFileRoutes", () => {
  it("affiche l’état de préparation sans créer le dossier", async () => {
    vi.mocked(customerService.getMe).mockResolvedValue(selfResponse(null));

    renderAt();

    expect(
      await screen.findByText("Votre dossier se prépare"),
    ).toBeInTheDocument();
    expect(customerService.getFile).not.toHaveBeenCalled();
  });

  it("affiche distinctement un dossier validé sans activation", async () => {
    vi.mocked(customerService.getFile).mockResolvedValue({
      ...file,
      status: "VALIDE",
    });

    renderAt();

    expect(
      await screen.findByText("Validé, sans activation"),
    ).toBeInTheDocument();
  });

  it("indique clairement qu’aucun catalogue n’est publié", async () => {
    vi.mocked(customerService.getFile).mockResolvedValue({
      ...file,
      catalog: null,
      catalogVersionId: null,
    });

    renderAt();

    expect(
      await screen.findByText("Formulaire en préparation"),
    ).toBeInTheDocument();
    expect(customerService.getCatalog).not.toHaveBeenCalled();
  });

  it("signale un conflit de version sans prétendre avoir enregistré", async () => {
    vi.mocked(customerService.saveProfile).mockRejectedValue(
      new ApiError({ kind: "http", status: 409 }),
    );

    renderAt("/file/profile");

    fireEvent.change(await screen.findByLabelText("Nom d’affichage"), {
      target: { value: "Profil de test" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Enregistrer les modifications" }),
    );

    expect(
      await screen.findByText(/Le dossier a changé ou n’accepte plus/),
    ).toBeInTheDocument();
  });

  it("refuse un type de fichier non déclaré sans appeler le serveur", async () => {
    renderAt("/file/documents");
    const fileInput = await screen.findByLabelText("Choisir un fichier");
    fireEvent.change(fileInput, {
      target: {
        files: [new File(["synthetic"], "sample.txt", { type: "text/plain" })],
      },
    });

    expect(
      await screen.findByText(/ne correspond pas au type accepté/),
    ).toBeInTheDocument();
    expect(customerService.uploadDocument).not.toHaveBeenCalled();
  });

  it("affiche l’état de chargement pendant l’appel", () => {
    vi.mocked(customerService.getMe).mockReturnValue(
      new Promise(() => undefined),
    );

    renderAt();

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("propose une reprise explicite après erreur réseau", async () => {
    vi.mocked(customerService.getMe).mockRejectedValue(
      new ApiError({ kind: "network" }),
    );

    renderAt();

    expect(
      await screen.findByText("Le dossier n’a pas pu être chargé."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Réessayer" }),
    ).toBeInTheDocument();
  });

  it("demande confirmation avant de soumettre le dossier", async () => {
    renderAt("/file/review");

    fireEvent.click(
      await screen.findByRole("button", { name: "Soumettre mon dossier" }),
    );
    expect(customerService.submit).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "Soumettre mon dossier" }),
    );
    expect(customerService.submit).toHaveBeenCalledOnce();
  });
});
