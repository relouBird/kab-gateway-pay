import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useOutletContext } from "react-router";
import { useTranslation } from "react-i18next";
import type {
  CustomerActivationProgress,
  CustomerFileResponse,
  CustomerTimelineEvent,
} from "@kgpay/contracts/transport";
import { CustomerFileStateCard } from "../customer-file/CustomerFileStateCard";
import { Button, Notice, PageTitle, ToastNotice } from "@kgpay/ui";
import { splashClass } from "@kgpay/ui/styles/recipes";
import { toApiError } from "@kgpay/common";
import { customerFileErrorKey } from "../../services/customerFileErrors";
import { customerService } from "../../services/customerService";
import { useSessionStore } from "../../stores/sessionStore";

// Icones
import { FileText, User, FolderOpen, ClipboardCheck } from "lucide-react";
import { customerFileStateClass } from "../customer-file/customerFileClasses";

const customerFileHeadingClass =
  "mb-3 font-display text-lg leading-[1.35] font-medium";

const customerFileLinkClass =
  "inline-flex min-h-12 items-center rounded-md border border-line px-4 font-semibold text-fg no-underline aria-[current=page]:border-kg-green-900 aria-[current=page]:bg-kg-green-900 aria-[current=page]:text-kg-sand-50 forced-colors:aria-[current=page]:border-[CanvasText]";

const customerFileTabClass = `${customerFileLinkClass} max-[480px]:justify-center max-[480px]:px-2`;

const customerFileTabsClass =
  "flex flex-wrap items-center gap-2 max-[480px]:grid max-[480px]:grid-cols-2";

const spinnerLargeClass =
  "inline-block size-8 animate-spin rounded-full border-[2.5px] border-current border-r-transparent [animation-duration:0.8s]";

type LoadState = "loading" | "ready" | "preparing" | "repair" | "error";
type FileStateTone = "confirmed" | "pending" | "unknown" | "failed" | "action";
type CustomerFileCatalog = NonNullable<CustomerFileResponse["catalog"]>;

interface CustomerFileContext {
  file: CustomerFileResponse;
  timeline: CustomerTimelineEvent[];
  catalog: CustomerFileCatalog;
  allowedItems: Set<string>;
  profile: Record<string, unknown>;
  dirtyValues: Record<string, unknown>;
  setProfileValue: (code: string, value: unknown) => void;
  reload: () => Promise<void>;
  reportError: (error: unknown) => void;
  showError: (key: string) => void;
  clearError: () => void;
  setNotice: (notice: string | null) => void;
  setFilePickerOpen: (open: boolean) => void;
}

export function useCustomerFileContext() {
  return useOutletContext<CustomerFileContext>();
}

function statusTone(status: CustomerFileResponse["status"]): FileStateTone {
  if (status === "VALIDE") return "confirmed";
  if (status === "REJETE" || status === "CLOTURE") return "failed";
  if (status === "SUSPENDU") return "action";
  if (status === "INCOMPLET") return "action";
  return "pending";
}

function editableItems(
  file: CustomerFileResponse,
  timeline: CustomerTimelineEvent[],
): Set<string> {
  if (file.status === "BROUILLON") {
    return new Set([
      ...(file.catalog?.formFields ?? [])
        .filter((field) => !field.archived && field.type !== "FILE")
        .map((field) => field.code),
      ...(file.catalog?.documentRequirements ?? []).map(
        (requirement) => `DOC:${requirement.code}`,
      ),
    ]);
  }
  if (file.status !== "INCOMPLET") return new Set();
  const complement = [...timeline]
    .reverse()
    .find((event) => event.eventType === "COMPLEMENT_REQUESTED");
  const requested = Array.isArray(complement?.metadata?.items)
    ? complement.metadata.items.filter(
        (item): item is string => typeof item === "string",
      )
    : file.missingItems;
  return new Set(requested);
}

export function CustomerFileLayout() {
  const { t } = useTranslation();
  const identityStatus = useSessionStore((state) => state.status);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [file, setFile] = useState<CustomerFileResponse | null>(null);
  const [timeline, setTimeline] = useState<CustomerTimelineEvent[]>([]);
  const [catalog, setCatalog] = useState<CustomerFileCatalog | null>(null);
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [dirtyValues, setDirtyValues] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activation, setActivation] =
    useState<CustomerActivationProgress | null>(null);
  const filePickerOpen = useRef(false);
  const setFilePickerOpen = useCallback((open: boolean) => {
    filePickerOpen.current = open;
  }, []);

  const reportError = useCallback((caught: unknown) => {
    const apiError = toApiError(caught);
    setError(customerFileErrorKey(caught));
    setReference(apiError.correlationId);
  }, []);
  const showError = useCallback((key: string) => {
    setError(key);
    setReference(null);
  }, []);
  const clearError = useCallback(() => {
    setError(null);
    setReference(null);
  }, []);
  const setProfileValue = useCallback((code: string, value: unknown) => {
    setProfile((current) => ({ ...current, [code]: value }));
    setDirtyValues((current) => ({ ...current, [code]: value }));
  }, []);

  const reload = useCallback(async () => {
    setLoadState("loading");
    setError(null);
    setReference(null);
    try {
      const ensured = await customerService.ensureFile();
      if (!("id" in ensured)) {
        setFile(null);
        setTimeline([]);
        setCatalog(null);
        setProfile({});
        setDirtyValues({});
        setLoadState(
          ensured.status === "REPAIR_REQUIRED" ? "repair" : "preparing",
        );
        return;
      }

      const nextFile = ensured;
      const nextTimeline = await customerService.getTimeline();
      setFile(nextFile);
      setTimeline(nextTimeline);
      setCatalog(nextFile.catalog);
      setProfile(nextFile.profile);
      setDirtyValues({});
      setLoadState("ready");
      // L'activation est seulement constatée ; son échec ne bloque pas le dossier.
      customerService
        .getActivations()
        .then((response) => setActivation(response.progress))
        .catch(() => setActivation(null));
    } catch (caught) {
      const apiError = toApiError(caught);
      if (apiError.status === 409) {
        setFile(null);
        setTimeline([]);
        setCatalog(null);
        setProfile({});
        setDirtyValues({});
        setLoadState("preparing");
        return;
      }
      setError(customerFileErrorKey(caught));
      setReference(apiError.correlationId);
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    void reload();
    const handleFocus = () => {
      if (!filePickerOpen.current) void reload();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [reload]);

  const allowedItems = useMemo(
    () => (file ? editableItems(file, timeline) : new Set<string>()),
    [file, timeline],
  );
  const context = useMemo<CustomerFileContext | null>(() => {
    if (!file || !catalog || loadState !== "ready") return null;
    return {
      file,
      timeline,
      catalog,
      allowedItems,
      profile,
      dirtyValues,
      setProfileValue,
      reload,
      reportError,
      showError,
      clearError,
      setNotice,
      setFilePickerOpen,
    };
  }, [
    allowedItems,
    catalog,
    dirtyValues,
    file,
    reportError,
    showError,
    clearError,
    loadState,
    profile,
    reload,
    setNotice,
    setFilePickerOpen,
    setProfileValue,
    timeline,
  ]);

  const stateText =
    loadState === "ready" && file
      ? t(`file.status.${file.status}`)
      : t("file.preparing");
  const stateTone =
    loadState === "ready" && file ? statusTone(file.status) : "pending";
  const activationText = activation
    ? t("file.activationSummary", {
        status: t(`file.activationStatus.${activation.globalStatus}`, {
          defaultValue: t("file.activationUnavailable"),
        }),
        active: activation.activeMethods,
        configured: activation.configuredMethods,
      })
    : t("file.activationUnavailable");
  const activationTone: FileStateTone =
    activation?.globalStatus === "ACTIF"
      ? "confirmed"
      : activation?.globalStatus === "SUSPENDU"
        ? "action"
        : activation?.globalStatus === "CLOTURE" ||
            activation?.globalStatus === "REJETE"
          ? "failed"
          : activation
            ? "pending"
            : "unknown";

  return (
    <section className="grid gap-5">
      <PageTitle title={t("file.title")} subtitle={t("file.subtitle")} />
      <div
        className="grid grid-cols-3 gap-3 max-[840px]:grid-cols-1"
        aria-label={t("file.statesLabel")}
      >
        <CustomerFileStateCard
          title={t("file.identity")}
          status={
            identityStatus === "authenticated"
              ? t("file.identityActive")
              : t("file.identityUnavailable")
          }
          tone={identityStatus === "authenticated" ? "confirmed" : "unknown"}
        />
        <CustomerFileStateCard
          title={t("file.dossier")}
          status={stateText}
          tone={stateTone}
        />
        <CustomerFileStateCard
          title={t("file.activation")}
          status={activationText}
          tone={activationTone}
        />
      </div>

      {/* Custom file navigation tabs */}
      <CustomFileTabs t={t} />
      {error ? (
        <Notice tone="error" correlationId={reference}>
          {t(error)}
        </Notice>
      ) : null}
      <ToastNotice message={notice} onDismiss={() => setNotice(null)} />
      {loadState === "loading" ? (
        <div className={splashClass} role="status">
          <span className={spinnerLargeClass} aria-hidden="true" />
          <p>{t("common.loading")}</p>
        </div>
      ) : null}
      {loadState === "error" ? (
        <div className={customerFileStateClass}>
          <p>{t("file.loadFailed")}</p>
          <Button onClick={() => void reload()} variant="secondary">
            {t("common.retry")}
          </Button>
        </div>
      ) : null}
      {loadState === "preparing" ? (
        <div className={customerFileStateClass} role="status">
          <h2 className={customerFileHeadingClass}>
            {t("file.preparingTitle")}
          </h2>
          <p>{t("file.preparingDescription")}</p>
          <Button onClick={() => void reload()} variant="secondary">
            {t("common.retry")}
          </Button>
        </div>
      ) : null}
      {loadState === "repair" ? (
        <div className={customerFileStateClass} role="status">
          <h2 className={customerFileHeadingClass}>{t("file.repairTitle")}</h2>
          <p>{t("file.repairDescription")}</p>
          <Button onClick={() => void reload()} variant="secondary">
            {t("common.retry")}
          </Button>
        </div>
      ) : null}
      {loadState === "ready" && file && (!file.catalog || !catalog) ? (
        <div className={customerFileStateClass}>
          <h2 className={customerFileHeadingClass}>
            {t("file.noCatalogTitle")}
          </h2>
          <p>{t("file.noCatalogDescription")}</p>
          <Button onClick={() => void reload()} variant="secondary">
            {t("common.retry")}
          </Button>
        </div>
      ) : null}
      {context ? <Outlet context={context} /> : null}
    </section>
  );
}

/***
 * CustomFileTabs component renders the navigation tabs for the customer file section.
 * @param t - Translation function for localizing tab labels.
 */
function CustomFileTabs({ t }: { t: (key: string) => string }) {
  const customerFileTabsClass =
    "inline-flex items-center gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1 py-1.5 shadow-sm backdrop-blur-sm";

  const customerFileTabClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200 md:rounded-full
     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 focus-visible:ring-offset-2`;

  return (
    <nav className={customerFileTabsClass} aria-label={t("file.navigation")}>
      <NavLink end to="/file" className={customerFileTabClass}>
        <FileText className="h-4 w-4" />
        {t("file.views.overview")}
      </NavLink>

      <NavLink to="/file/profile" className={customerFileTabClass}>
        <User className="h-4 w-4" />
        {t("file.views.profile")}
      </NavLink>

      <NavLink to="/file/documents" className={customerFileTabClass}>
        <FolderOpen className="h-4 w-4" />
        {t("file.views.documents")}
      </NavLink>

      <NavLink to="/file/review" className={customerFileTabClass}>
        <ClipboardCheck className="h-4 w-4" />
        {t("file.views.review")}
      </NavLink>
    </nav>
  );
}
