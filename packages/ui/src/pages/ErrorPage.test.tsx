import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import "../test/i18n";
import i18n from "../test/i18n";
import { ThemeProvider } from "../theme/ThemeProvider";
import { ErrorPage } from "./ErrorPage";

function Boom(): never {
  throw new Error("secret-internal-detail");
}

describe("ErrorPage", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("fr");
  });

  it("replaces a crashed route with a generic error screen", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const router = createMemoryRouter([
      { path: "/", element: <Boom />, errorElement: <ErrorPage /> },
    ]);

    render(
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>,
    );

    expect(
      screen.getByRole("heading", { name: "Une erreur est survenue." }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Recharger la page" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/secret-internal-detail/),
    ).not.toBeInTheDocument();
  });
});
