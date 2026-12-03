import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StaffCustomerFileResponse } from "@kgpay/contracts/transport";
import i18n from "../../i18n";
import {
  customerService,
  getCurrentStaffIdentityId,
  hasCustomerPermission,
} from "../../services/customerService";
import { authService } from "../../services/authService";
import { CustomerFileReviewPage } from "./CustomerFileReviewPage";

vi.mock("../../services/customerService", () => ({
  customerService: {
    getFile: vi.fn(),
    assignToSelf: vi.fn(),
    getCatalog: vi.fn(),
    readDocument: vi.fn(),
    addComment: vi.fn(),
    requestComplement: vi.fn(),
    validateFile: vi.fn(),
    rejectFile: vi.fn(),
    changeLifecycle: vi.fn(),
  },
  getCurrentStaffIdentityId: vi.fn(),
  hasCustomerPermission: vi.fn(),
}));

vi.mock("../../services/authService", () => ({
  authService: { stepUp: vi.fn() },
}));

const staffIdentityId = "staff-identity-1";
const file: StaffCustomerFileResponse = {
  id: "file-1",
  status: "A_VERIFIER",
  version: 1,
  profileVersion: 0,
  catalogVersionId: null,
  assignedTo: null,
  previousFileId: null,
  rejectionReasonCode: null,
  rejectionDetail: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  submittedAt: "2026-12-01T00:00:00.000Z",
  profile: {},
  customer: {
    customerId: "customer-1",
    identityId: "identity-1",
    contact: { email: "customer@example.test", phone: null },
    preferredLocale: "fr",
    globalStatus: "ACTIVE",
    activationProgress: {
      globalStatus: "ACTIVE",
      activeMethods: 1,
      configuredMethods: 1,
      progressPercent: 100,
    },
  },
  comments: [],
  complementRequests: [],
  timeline: [],
  documents: [],
};

function renderAt() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={["/customers/files/file-1"]}>
        <Routes>
          <Route
            path="/customers/files/:fileId"
            element={<CustomerFileReviewPage />}
          />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage("fr");
  vi.clearAllMocks();
  vi.mocked(hasCustomerPermission).mockReturnValue(true);
  vi.mocked(getCurrentStaffIdentityId).mockReturnValue(staffIdentityId);
  vi.mocked(customerService.getFile).mockResolvedValue(file);
  vi.mocked(customerService.assignToSelf).mockResolvedValue({
    assignedTo: staffIdentityId,
  });
});

describe("CustomerFileReviewPage", () => {
  it("n’affecte pas un dossier sans action explicite", async () => {
    vi.mocked(customerService.getFile).mockResolvedValue(file);

    renderAt();

    expect(await screen.findAllByText("Non affecté")).toHaveLength(2);
    expect(customerService.assignToSelf).not.toHaveBeenCalled();
  });

  it("propose une affectation manuelle explicite depuis le dossier", async () => {
    const user = userEvent.setup();
    vi.mocked(customerService.getFile)
      .mockResolvedValueOnce(file)
      .mockResolvedValueOnce(file)
      .mockResolvedValueOnce({ ...file, assignedTo: staffIdentityId });

    renderAt();

    await user.click(
      await screen.findByRole("button", {
        name: "M’affecter ce dossier",
      }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Confirmer la prise en charge",
    });
    await user.click(
      within(dialog).getByRole("button", {
        name: "M’affecter ce dossier",
      }),
    );

    expect(customerService.assignToSelf).toHaveBeenCalledWith(file.id);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Vous êtes responsable de ce dossier",
    );
  });

  it("demande confirmation avant de reprendre un dossier attribué à un autre agent", async () => {
    const user = userEvent.setup();
    const assignedToOther = { ...file, assignedTo: "another-staff" };
    vi.mocked(customerService.getFile)
      .mockResolvedValueOnce(assignedToOther)
      .mockResolvedValueOnce(assignedToOther)
      .mockResolvedValueOnce({
        ...assignedToOther,
        assignedTo: staffIdentityId,
      });

    renderAt();

    await user.type(
      await screen.findByLabelText("Nouvelle note interne"),
      "Vérification en cours",
    );
    await user.click(screen.getByRole("button", { name: "Ajouter la note" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Prise en charge du dossier",
    });
    expect(customerService.addComment).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole("button", {
        name: "M’affecter et continuer",
      }),
    );

    expect(customerService.assignToSelf).toHaveBeenCalledWith(file.id);
    expect(customerService.addComment).toHaveBeenCalledWith(
      file.id,
      "Vérification en cours",
    );
    expect(
      await screen.findByText("Le serveur a confirmé l’action."),
    ).toBeInTheDocument();
  });

  it("confirme une décision avant de lancer le step-up", async () => {
    const user = userEvent.setup();
    vi.mocked(customerService.getFile).mockResolvedValue({
      ...file,
      assignedTo: staffIdentityId,
    });

    renderAt();

    await user.click(
      await screen.findByRole("button", { name: "Valider le dossier" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Valider ce dossier ?" }),
    ).toBeInTheDocument();
    expect(authService.stepUp).not.toHaveBeenCalled();
  });
});
