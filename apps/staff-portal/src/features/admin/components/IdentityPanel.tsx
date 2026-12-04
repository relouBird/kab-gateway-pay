import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  type AdminIdentity,
  type AdminRole,
  type IdentityStatus,
} from "@kgpay/contracts/transport";
import { adminService } from "../../../services/adminService";
import { statusLabel, statusClass } from "../formatters";
import { fieldClass, stackClass } from "@kgpay/ui/styles/recipes";
import {
  actionsClass,
  buttonBaseClass,
  controlClass,
  emptyClass,
  fieldInputClass,
  iconButtonClass,
  monoClass,
  mutedClass,
  secondaryButtonClass,
  statusPillClass,
  tableClass,
  tableScrollClass,
  tdClass,
  thClass,
} from "./adminClasses";
import { XIcon } from "lucide-react";

const dangerSmallButtonClass = `${buttonBaseClass} min-h-12 rounded-md bg-transparent px-2.5 py-1.5 text-sm text-status-failed-fg border-status-failed-fg hover:bg-line`;

const filtersClass =
  "grid grid-cols-[minmax(200px,1fr)_minmax(160px,240px)_auto] items-end gap-3 max-[720px]:grid-cols-1";

const inlineFormClass = "mt-2 flex flex-wrap items-center gap-2";

const inlineSelectClass = `${controlClass} mt-2 min-h-10 w-auto max-w-[220px] text-sm`;

const paginationClass = "my-2 flex flex-wrap items-center justify-center gap-2";

const roleTagClass =
  "inline-flex items-center gap-1 rounded-full border border-line py-[3px] pr-1.5 pl-2.5 text-[0.8rem] [overflow-wrap:anywhere]";

const roleTagsClass = "flex max-w-[280px] flex-wrap items-center gap-2";

const smallButtonClass = `${buttonBaseClass} min-h-12 rounded-md bg-transparent px-2.5 py-1.5 text-sm text-fg border-line-strong hover:bg-line`;

const tdSmallClass = "mt-1 block [overflow-wrap:anywhere]";

export function IdentityPanel(props: {
  identities: AdminIdentity[];
  roles: AdminRole[];
  search: string;
  status: IdentityStatus | "";
  total: number;
  page: number;
  pending: boolean;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: IdentityStatus | "") => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  onPage: (page: number) => void;
  onSensitive: (
    action: string,
    callback: (proof: string) => Promise<void>,
  ) => void;
  onRoleChanged: () => Promise<void>;
  onRecover: (identityId: string) => void;
}) {
  const { t } = useTranslation();
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});
  const assignableRoles = props.roles.filter(
    (role) => role.code !== "CUSTOMER",
  );
  return (
    <section className={stackClass.md}>
      <form className={filtersClass} onSubmit={props.onSearch}>
        <label className={fieldClass.root}>
          <span>{t("search")}</span>
          <input
            className={fieldInputClass}
            onChange={(e) => props.onSearchChange(e.target.value)}
            value={props.search}
          />
        </label>
        <label className={fieldClass.root}>
          <span>{t("status")}</span>
          <select
            className={fieldInputClass}
            onChange={(e) =>
              props.onStatusChange(e.target.value as IdentityStatus | "")
            }
            value={props.status}
          >
            <option value="">{t("allStatuses")}</option>
            {[
              "PENDING_INVITATION",
              "PENDING_VERIFICATION",
              "ACTIVE",
              "SUSPENDED",
              "DISABLED",
            ].map((item) => (
              <option key={item} value={item}>
                {statusLabel(item)}
              </option>
            ))}
          </select>
        </label>
        <button className={secondaryButtonClass} type="submit">
          {t("search")}
        </button>
      </form>
      <p className={mutedClass}>{t("total", { count: props.total })}</p>
      {props.identities.length ? (
        <div
          className={tableScrollClass}
          role="region"
          aria-label={t("identities")}
          tabIndex={0}
        >
          <table className={tableClass}>
            <thead>
              <tr>
                <th className={thClass}>{t("email")}</th>
                <th className={thClass}>{t("status")}</th>
                <th className={thClass}>{t("rolesAssigned")}</th>
                <th className={thClass}>{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {props.identities.map((identity) => (
                <tr key={identity.id}>
                  <td className={tdClass}>
                    <strong>{identity.email}</strong>
                    <small className={`${monoClass} ${tdSmallClass}`}>
                      {identity.id}
                    </small>
                  </td>
                  <td className={tdClass}>
                    <span
                      className={`${statusPillClass} ${statusClass(identity.status)}`}
                    >
                      {statusLabel(identity.status)}
                    </span>
                  </td>
                  <td className={tdClass}>
                    <div className={roleTagsClass}>
                      {identity.roles.map((role) => (
                        <span className={roleTagClass} key={role}>
                          {role}
                          <button
                            aria-label={`${t("revokeRole")} ${role}`}
                            className={iconButtonClass}
                            disabled={props.pending}
                            onClick={() =>
                              props.onSensitive(
                                "iam.role.revoke",
                                async (proof) => {
                                  await adminService.revokeRole(
                                    identity.id,
                                    role,
                                    proof,
                                  );
                                  await props.onRoleChanged();
                                },
                              )
                            }
                            type="button"
                          >
                            <XIcon className="h-5 w-5" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className={inlineFormClass}>
                      <select
                        aria-label={`${t("assignRole")} ${identity.email}`}
                        className={inlineSelectClass}
                        onChange={(e) =>
                          setRoleDrafts((value) => ({
                            ...value,
                            [identity.id]: e.target.value,
                          }))
                        }
                        value={roleDrafts[identity.id] ?? ""}
                      >
                        <option value="">{t("chooseRole")}</option>
                        {assignableRoles.map((role) => (
                          <option key={role.code} value={role.code}>
                            {role.name} ({role.code})
                          </option>
                        ))}
                      </select>
                      <button
                        className={smallButtonClass}
                        disabled={!roleDrafts[identity.id] || props.pending}
                        onClick={() => {
                          const roleCode = roleDrafts[identity.id];
                          if (!roleCode) return;
                          props.onSensitive(
                            "iam.role.assign",
                            async (proof) => {
                              await adminService.assignRole(
                                identity.id,
                                roleCode,
                                proof,
                              );
                              setRoleDrafts((value) => ({
                                ...value,
                                [identity.id]: "",
                              }));
                              await props.onRoleChanged();
                            },
                          );
                        }}
                        type="button"
                      >
                        {t("assignRole")}
                      </button>
                    </div>
                  </td>
                  <td className={tdClass}>
                    <div className={actionsClass}>
                      {identity.status === "PENDING_INVITATION" ? (
                        <button
                          className={smallButtonClass}
                          disabled={props.pending}
                          onClick={() =>
                            props.onSensitive("iam.identity.create", (proof) =>
                              adminService
                                .resendInvitation(identity.id, proof)
                                .then(() => undefined),
                            )
                          }
                          type="button"
                        >
                          {t("resend")}
                        </button>
                      ) : null}
                      {identity.status === "ACTIVE" ||
                      identity.status === "SUSPENDED" ? (
                        <button
                          className={smallButtonClass}
                          disabled={props.pending}
                          onClick={() =>
                            props.onSensitive("iam.identity.unlock", (proof) =>
                              adminService
                                .unlockIdentity(identity.id, proof)
                                .then(() => undefined),
                            )
                          }
                          type="button"
                        >
                          {t("unlock")}
                        </button>
                      ) : null}
                      {identity.status !== "DISABLED" ? (
                        <button
                          className={smallButtonClass}
                          disabled={props.pending}
                          onClick={() => props.onRecover(identity.id)}
                          type="button"
                        >
                          {t("recoverEmail")}
                        </button>
                      ) : null}
                      {identity.status === "ACTIVE" ? (
                        <button
                          className={smallButtonClass}
                          disabled={props.pending}
                          onClick={() =>
                            props.onSensitive("iam.identity.suspend", (proof) =>
                              adminService
                                .changeStatus(identity.id, "suspend", proof)
                                .then(() => undefined),
                            )
                          }
                          type="button"
                        >
                          {t("suspend")}
                        </button>
                      ) : null}
                      {identity.status === "SUSPENDED" ? (
                        <button
                          className={smallButtonClass}
                          disabled={props.pending}
                          onClick={() =>
                            props.onSensitive(
                              "iam.identity.reactivate",
                              (proof) =>
                                adminService
                                  .changeStatus(
                                    identity.id,
                                    "reactivate",
                                    proof,
                                  )
                                  .then(() => undefined),
                            )
                          }
                          type="button"
                        >
                          {t("reactivate")}
                        </button>
                      ) : null}
                      {identity.status !== "DISABLED" ? (
                        <button
                          className={dangerSmallButtonClass}
                          disabled={props.pending}
                          onClick={() =>
                            props.onSensitive("iam.identity.disable", (proof) =>
                              adminService
                                .changeStatus(identity.id, "disable", proof)
                                .then(() => undefined),
                            )
                          }
                          type="button"
                        >
                          {t("disable")}
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={emptyClass}>{t("empty")}</p>
      )}
      <div className={paginationClass}>
        <button
          className={secondaryButtonClass}
          disabled={props.page <= 1}
          onClick={() => props.onPage(props.page - 1)}
          type="button"
        >
          {t("previous")}
        </button>
        <span>{props.page}</span>
        <button
          className={secondaryButtonClass}
          disabled={props.page * 50 >= props.total}
          onClick={() => props.onPage(props.page + 1)}
          type="button"
        >
          {t("next")}
        </button>
      </div>
    </section>
  );
}
