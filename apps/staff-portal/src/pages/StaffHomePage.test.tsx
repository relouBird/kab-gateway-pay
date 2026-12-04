import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { AuthTokensResponse } from "@kgpay/contracts/transport";
import { ThemeProvider } from "@kgpay/ui";
import i18n from "../i18n";
import { useSessionStore } from "../stores/sessionStore";
import { StaffHomePage } from "./StaffHomePage";

/** Jeton factice (signature non vérifiée) utilisé uniquement pour la lecture des claims côté interface. */
function tokenFor(payload: Record<string, unknown>): string {
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${body}.signature`;
}

function session(tokens: AuthTokensResponse): void {
  useSessionStore.getState().setSession(tokens);
}

describe("StaffHomePage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("fr");
  });

  beforeEach(() => {
    useSessionStore.getState().clearSession();
  });

  function renderHome() {
    return render(
      <ThemeProvider>
        <MemoryRouter>
          <StaffHomePage />
        </MemoryRouter>
      </ThemeProvider>,
    );
  }

  it("affiche l'espace du personnel avec une session active et la tuile « Mes sessions »", () => {
    renderHome();

    expect(
      screen.getByRole("heading", { name: "Votre espace du personnel" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Session active")).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /Mes sessions/ }).length,
    ).toBeGreaterThan(0);
  });

  it("masque l'administration, la gestion de dossiers et le catalogue sans permission", () => {
    renderHome();

    expect(screen.queryByRole("link", { name: /Administration/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Dossiers clients/ })).toBeNull();
    expect(
      screen.queryByRole("link", { name: /Catalogue partenaires/ }),
    ).toBeNull();
  });

  it("affiche les raccourcis correspondant aux permissions de l'agent", () => {
    session({
      accessToken: tokenFor({
        sub: "staff-1",
        typ: "STAFF",
        roles: ["OPERATIONS_ADMIN"],
        permissions: ["customer.file.read", "partner.catalog.read"],
      }),
      tokenType: "Bearer",
      expiresIn: 600,
      subjectType: "STAFF",
      roles: ["OPERATIONS_ADMIN"],
      sessionId: "s-1",
    });

    renderHome();

    expect(
      screen.getAllByRole("link", { name: /Dossiers clients/ }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: /Catalogue partenaires/ }).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: /Administration/ })).toBeNull();
  });
});
