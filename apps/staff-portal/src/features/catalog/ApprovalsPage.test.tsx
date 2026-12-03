import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@kgpay/common";
import i18n from "../../i18n";
import { authService } from "../../services/authService";
import { partnerService } from "../../services/partnerService";
import { ApprovalsPage } from "./ApprovalsPage";

vi.mock("../../services/partnerService", () => ({
  partnerService: {
    listPublicationRequests: vi.fn(),
    approvePublication: vi.fn(),
  },
}));
vi.mock("../../services/customerService", () => ({
  getCurrentStaffIdentityId: () => "me",
}));
vi.mock("../../services/authService", () => ({
  authService: { stepUp: vi.fn() },
}));

const request = (id: string, requestedBy: string) => ({
  id,
  catalogVersionId: "v",
  revision: 2,
  requestedBy,
  qualificationAttestation: { MM_A: "Qualification validée" },
  requestedAt: "2026-12-02T10:00:00.000Z",
  expiresAt: "2026-12-05T10:00:00.000Z",
});

function renderPage() {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <I18nextProvider i18n={i18n}>
        <ApprovalsPage />
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe("ApprovalsPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
  });

  it("n'offre pas d'approbation de sa propre demande et aucun rejet", async () => {
    vi.mocked(partnerService.listPublicationRequests).mockResolvedValue([
      request("r1", "me"),
      request("r2", "other"),
    ]);
    renderPage();
    expect(await screen.findByText("Votre demande")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Approuver" })).toHaveLength(
      1,
    );
    expect(
      screen.queryByRole("button", { name: /rejeter|annuler la demande/i }),
    ).toBeNull();
  });

  it("affiche l'état vide", async () => {
    vi.mocked(partnerService.listPublicationRequests).mockResolvedValue([]);
    renderPage();
    expect(
      await screen.findByText("Aucune demande en attente."),
    ).toBeInTheDocument();
  });

  it("approuve après step-up et signale une demande périmée (409)", async () => {
    const user = userEvent.setup();
    vi.mocked(partnerService.listPublicationRequests).mockResolvedValue([
      request("r2", "other"),
    ]);
    vi.mocked(authService.stepUp).mockResolvedValue({
      proof: "proof",
    } as never);
    vi.mocked(partnerService.approvePublication).mockRejectedValue(
      new ApiError({ kind: "http", status: 409 }),
    );
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Approuver" }));
    await user.click(
      (await screen.findAllByRole("button", { name: "Approuver" })).at(
        -1,
      ) as HTMLElement,
    );
    await waitFor(() =>
      expect(partnerService.approvePublication).toHaveBeenCalledWith("r2", {
        stepUpProof: "proof",
      }),
    );
    expect(await screen.findByText(/Le contenu a changé/)).toBeInTheDocument();
  });
});
