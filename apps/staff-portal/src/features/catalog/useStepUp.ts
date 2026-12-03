import { createElement, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StepUpDialog } from "../admin/components/StepUpDialog";
import { authService } from "../../services/authService";
import { correlationId } from "../../services/correlationId";
import { i18nLanguage } from "../../i18n/language";
import { catalogErrorKey } from "./catalogUtils";

interface StepUpControl {
  /** Lance le step-up puis exécute `complete` avec la preuve ; la preuve ne quitte pas cette fonction. */
  start: (complete: (proof: string) => Promise<void>) => Promise<void>;
  dialog: ReactNode;
  busy: boolean;
}

/**
 * Parcours step-up partagé (publication, approbation, suspension).
 * Une erreur de code reste dans la boîte ; une erreur de l'action elle-même est remontée à la page.
 */
export function useStepUp(
  action: string,
  onActionError: (caught: unknown) => void,
): StepUpControl {
  const { t } = useTranslation("catalog");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const completeRef = useRef<((proof: string) => Promise<void>) | null>(null);

  async function runAction(proof: string) {
    try {
      await completeRef.current?.(proof);
    } catch (caught) {
      onActionError(caught);
    } finally {
      completeRef.current = null;
      setChallengeId(null);
    }
  }

  async function start(complete: (proof: string) => Promise<void>) {
    completeRef.current = complete;
    setBusy(true);
    setError(null);
    try {
      const result = await authService.stepUp({
        action,
        locale: i18nLanguage(),
      });
      if ("proof" in result) await runAction(result.proof);
      else setChallengeId(result.challengeId);
    } catch (caught) {
      completeRef.current = null;
      onActionError(caught);
    } finally {
      setBusy(false);
    }
  }

  async function confirm(code: string) {
    if (!challengeId) return;
    setBusy(true);
    setError(null);
    let proof: string;
    try {
      const result = await authService.stepUp({
        action,
        challengeId,
        code,
        locale: i18nLanguage(),
      });
      if (!("proof" in result)) throw new Error("Missing step-up proof.");
      proof = result.proof;
    } catch (caught) {
      setError(t(catalogErrorKey(caught)));
      setReference(correlationId(caught));
      setBusy(false);
      return;
    }
    await runAction(proof);
    setBusy(false);
  }

  const dialog = challengeId
    ? createElement(StepUpDialog, {
        pending: busy,
        error,
        reference,
        onCancel: () => {
          completeRef.current = null;
          setChallengeId(null);
          setError(null);
        },
        onConfirm: (code: string) => void confirm(code),
      })
    : null;

  return { start, dialog, busy };
}
