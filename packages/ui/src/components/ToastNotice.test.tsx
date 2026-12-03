import { act, render, screen } from "@testing-library/react";
import { useState } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../test/i18n";
import { ToastNotice } from "./ToastNotice";

function ToastHarness() {
  const [message, setMessage] = useState<string | null>(
    "Modifications enregistrées.",
  );
  return (
    <I18nextProvider i18n={i18n}>
      <ToastNotice message={message} onDismiss={() => setMessage(null)} />
    </I18nextProvider>
  );
}

describe("ToastNotice", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("annonce le succès puis le retire après cinq secondes", async () => {
    render(<ToastHarness />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Modifications enregistrées.",
    );
    await act(async () => vi.advanceTimersByTime(4999));
    expect(screen.getByRole("status")).toBeInTheDocument();

    await act(async () => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
