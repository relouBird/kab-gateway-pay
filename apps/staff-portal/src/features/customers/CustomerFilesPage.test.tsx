import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import {
  customerService,
  hasCustomerPermission,
} from "../../services/customerService";
import { CustomerFilesPage } from "./CustomerFilesPage";

vi.mock("../../services/customerService", () => ({
  customerService: {
    listFiles: vi.fn(),
  },
  hasCustomerPermission: vi.fn(),
}));

function renderPage() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <CustomerFilesPage />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage("fr");
  vi.clearAllMocks();
  vi.mocked(hasCustomerPermission).mockReturnValue(true);
  vi.mocked(customerService.listFiles).mockResolvedValue({
    items: [],
    nextCursor: null,
  });
});

describe("CustomerFilesPage", () => {
  it("affiche l’état vide après le chargement", async () => {
    renderPage();

    expect(
      await screen.findByText("Aucun dossier ne correspond à ces critères."),
    ).toBeInTheDocument();
    expect(customerService.listFiles).toHaveBeenCalledOnce();
  });

  it("n’envoie les filtres qu’après validation du formulaire", async () => {
    renderPage();
    await screen.findByText("Aucun dossier ne correspond à ces critères.");

    fireEvent.change(
      screen.getByLabelText("E-mail exact ou identifiant UUID"),
      {
        target: { value: "client@example.test" },
      },
    );
    await waitFor(() => {
      expect(customerService.listFiles).toHaveBeenCalledOnce();
    });

    fireEvent.click(screen.getByRole("button", { name: "Filtrer" }));

    await waitFor(() => {
      expect(customerService.listFiles).toHaveBeenCalledTimes(2);
    });
    expect(customerService.listFiles).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "client@example.test" }),
    );
  });

  it("ne charge aucun dossier sans la permission de lecture", () => {
    vi.mocked(hasCustomerPermission).mockReturnValue(false);

    renderPage();

    expect(
      screen.getByText("Votre compte ne dispose pas de cette permission."),
    ).toBeInTheDocument();
    expect(customerService.listFiles).not.toHaveBeenCalled();
  });
});
