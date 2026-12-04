import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { partnerService } from "../../services/partnerService";
import { MediaPage } from "./MediaPage";

vi.mock("../../services/partnerService", () => ({
  hasPartnerPermission: () => true,
  partnerMediaUrl: (path: string) => path,
  partnerService: {
    listMedia: vi.fn(),
    uploadMedia: vi.fn(),
  },
}));

function renderPage() {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <I18nextProvider i18n={i18n}>
        <MediaPage />
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe("MediaPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    vi.mocked(partnerService.listMedia).mockResolvedValue([]);
  });

  it("réinitialise le champ après l'envoi pour permettre de sélectionner à nouveau le même fichier", async () => {
    const user = userEvent.setup();
    vi.mocked(partnerService.uploadMedia).mockResolvedValue({
      id: "image-1",
      url: "/media/image-1",
      mimeType: "image/png",
      sizeBytes: 3,
      createdAt: "2026-12-03T00:00:00.000Z",
    });
    renderPage();
    const input = screen.getByLabelText("Fichier image") as HTMLInputElement;
    const image = new File(["png"], "image.png", { type: "image/png" });
    await user.upload(input, image);
    await user.click(screen.getByRole("button", { name: "Téléverser" }));

    expect(await screen.findByText("Image téléversée.")).toBeInTheDocument();
    expect(input.files).toHaveLength(0);
    await user.upload(input, image);
    expect(screen.getByRole("button", { name: "Téléverser" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Téléverser" }));
    await waitFor(() =>
      expect(partnerService.uploadMedia).toHaveBeenCalledTimes(2),
    );
  });

  it("refuse un fichier vide avant l'envoi", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.upload(
      screen.getByLabelText("Fichier image"),
      new File([], "empty.png", { type: "image/png" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Le fichier est vide.");
    expect(screen.getByRole("button", { name: "Téléverser" })).toBeDisabled();
    expect(partnerService.uploadMedia).not.toHaveBeenCalled();
  });
});
