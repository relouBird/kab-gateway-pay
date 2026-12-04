import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomerFileResponse } from "@kgpay/contracts/transport";
import { ApiError } from "@kgpay/common";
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
    ensureFile: vi.fn(),
    getTimeline: vi.fn(),
    getActivations: vi.fn(),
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

const catalog: NonNullable<CustomerFileResponse["catalog"]> = {
  version: 1,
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
  catalogVersionId: "catalog-1",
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
  catalog,
};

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
  vi.mocked(customerService.ensureFile).mockResolvedValue(file);
  vi.mocked(customerService.getTimeline).mockResolvedValue([]);
  vi.mocked(customerService.getActivations).mockResolvedValue({
    progress: {
      globalStatus: "EN_PREPARATION",
      activeMethods: 0,
      configuredMethods: 0,
      progressPercent: 0,
    },
    items: [],
  });
});

describe("CustomerFileRoutes", () => {
  it("constate l'activation sans la demander", async () => {
    vi.mocked(customerService.getActivations).mockResolvedValue({
      progress: {
        globalStatus: "ACTIF",
        activeMethods: 2,
        configuredMethods: 3,
        progressPercent: 66,
      },
      items: [],
    });

    renderAt();

    expect(
      await screen.findByText("Actif — 2 sur 3 méthode(s) active(s)"),
    ).toBeInTheDocument();
  });

  it("affiche l’état de préparation sans créer le dossier", async () => {
    vi.mocked(customerService.ensureFile).mockResolvedValue({
      status: "EN_PREPARATION",
    });

    renderAt();

    expect(
      await screen.findByText("Votre dossier se prépare"),
    ).toBeInTheDocument();
    expect(customerService.getTimeline).not.toHaveBeenCalled();
  });

  it("affiche distinctement un dossier validé sans activation", async () => {
    vi.mocked(customerService.ensureFile).mockResolvedValue({
      ...file,
      status: "VALIDE",
    });

    renderAt();

    expect(
      await screen.findByText("Validé, sans activation"),
    ).toBeInTheDocument();
  });

  it("affiche le motif de rejet depuis le catalogue associé au dossier", async () => {
    vi.mocked(customerService.ensureFile).mockResolvedValue({
      ...file,
      status: "REJETE",
      rejectionReasonCode: "OTHER",
    });

    renderAt();

    expect(await screen.findByText("Autre")).toBeInTheDocument();
  });

  it("indique clairement qu’aucun catalogue n’est publié", async () => {
    vi.mocked(customerService.ensureFile).mockResolvedValue({
      ...file,
      catalog: null,
      catalogVersionId: null,
    });

    renderAt();

    expect(
      await screen.findByText("Formulaire en préparation"),
    ).toBeInTheDocument();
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

  it("conserve le sélecteur au retour de la fenêtre de fichiers et téléverse le document", async () => {
    vi.mocked(customerService.uploadDocument).mockResolvedValue({
      documentId: "document-1",
      version: 1,
    });
    renderAt("/file/documents");
    const input = await screen.findByLabelText("Choisir un fichier");
    const selected = new File(["synthetic"], "sample.pdf", {
      type: "application/pdf",
    });

    fireEvent.click(input);
    fireEvent.focus(window);
    expect(screen.getByLabelText("Choisir un fichier")).toBe(input);
    expect(customerService.ensureFile).toHaveBeenCalledTimes(1);
    fireEvent.change(input, { target: { files: [selected] } });

    await waitFor(() =>
      expect(customerService.uploadDocument).toHaveBeenCalledWith(
        "IDENTITY_DOCUMENT",
        selected,
        expect.any(Function),
      ),
    );
    expect(
      await screen.findByText("Document reçu par le serveur."),
    ).toBeInTheDocument();
  });

  it("reprend le rafraîchissement au focus après annulation du sélecteur", async () => {
    renderAt("/file/documents");
    const input = await screen.findByLabelText("Choisir un fichier");
    fireEvent.click(input);
    fireEvent.focus(window);
    fireEvent(input, new Event("cancel", { bubbles: true }));
    fireEvent.focus(window);
    await waitFor(() =>
      expect(customerService.ensureFile).toHaveBeenCalledTimes(2),
    );
    expect(customerService.uploadDocument).not.toHaveBeenCalled();
  });

  it("signale le blocage serveur des documents synthétiques", async () => {
    vi.mocked(customerService.uploadDocument).mockRejectedValue(
      new ApiError({ kind: "http", status: 503 }),
    );
    renderAt("/file/documents");
    const input = await screen.findByLabelText("Choisir un fichier");
    fireEvent.change(input, {
      target: {
        files: [
          new File(["synthetic"], "sample.pdf", { type: "application/pdf" }),
        ],
      },
    });

    expect(
      await screen.findByText(/Le téléversement est désactivé/),
    ).toBeInTheDocument();
  });

  it("affiche l’état de chargement pendant l’appel", () => {
    vi.mocked(customerService.ensureFile).mockReturnValue(
      new Promise(() => undefined),
    );

    renderAt();

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("propose une reprise explicite après erreur réseau", async () => {
    vi.mocked(customerService.ensureFile).mockRejectedValue(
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
    const user = userEvent.setup();
    renderAt("/file/review");

    await user.click(
      await screen.findByRole("button", { name: "Soumettre mon dossier" }),
    );
    expect(customerService.submit).not.toHaveBeenCalled();

    const dialog = await screen.findByRole("dialog", {
      name: "Soumettre votre dossier ?",
    });
    await user.click(
      within(dialog).getByRole("button", { name: "Soumettre mon dossier" }),
    );
    expect(customerService.submit).toHaveBeenCalledOnce();
    expect(
      await screen.findByText("Votre dossier a été transmis au serveur."),
    ).toBeInTheDocument();
  });

  it("demande confirmation avant de créer une nouvelle demande", async () => {
    const user = userEvent.setup();
    vi.mocked(customerService.ensureFile).mockResolvedValue({
      ...file,
      status: "REJETE",
      rejectionReasonCode: "OTHER",
    });
    vi.mocked(customerService.reapply).mockResolvedValue({
      fileId: "file-2",
    });

    renderAt();

    await user.click(
      await screen.findByRole("button", {
        name: "Créer une nouvelle demande",
      }),
    );
    expect(customerService.reapply).not.toHaveBeenCalled();

    const dialog = await screen.findByRole("dialog", {
      name: "Créer une nouvelle demande ?",
    });
    await user.click(
      within(dialog).getByRole("button", {
        name: "Créer une nouvelle demande",
      }),
    );
    expect(customerService.reapply).toHaveBeenCalledOnce();
    expect(
      await screen.findByText("Une nouvelle demande a été créée."),
    ).toBeInTheDocument();
  });
});
