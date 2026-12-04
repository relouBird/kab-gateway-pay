import { useTranslation } from "react-i18next";
import {
  CUSTOMER_PROFILES,
  METHOD_CHANNELS,
  METHOD_ENVIRONMENTS,
  PAYMENT_METHOD_STATUSES,
  PAYMENT_METHOD_TYPES,
} from "@kgpay/contracts/transport";
import type { PartnerMediaAsset } from "@kgpay/contracts/transport";
import { Button } from "@kgpay/ui";
import { noticeClass, stackClass } from "@kgpay/ui/styles/recipes";
import {
  emptyLimit,
  toggle,
  type CapabilityForm,
  type MethodForm,
} from "../draftModel";
import {
  CheckboxInput,
  CheckGroup,
  SelectInput,
  TextArea,
  TextInput,
  fieldsetClass,
  formGridClass,
  inlineClass,
} from "./EditorFields";

interface Props {
  method: MethodForm;
  media: PartnerMediaAsset[];
  onChange: (method: MethodForm) => void;
  onRemove: () => void;
  /** DESACTIVEE est définitive : la page demande une confirmation avant d'appliquer. */
  onConfirmDeactivate: (apply: () => void) => void;
}

export function MethodEditor({
  method,
  media,
  onChange,
  onRemove,
  onConfirmDeactivate,
}: Props) {
  const { t } = useTranslation("catalog");
  const patch = (value: Partial<MethodForm>) =>
    onChange({ ...method, ...value });
  const patchCapability = (index: number, value: Partial<CapabilityForm>) =>
    patch({
      capabilities: method.capabilities.map((item, i) =>
        i === index ? { ...item, ...value } : item,
      ),
    });

  return (
    <div className={stackClass.md}>
      <div className={formGridClass}>
        <TextInput
          label={t("editor.code")}
          value={method.code}
          onChange={(code) => patch({ code })}
          hint={t("editor.codeHint")}
          maxLength={40}
        />
        <SelectInput
          label={t("editor.type")}
          value={method.type}
          options={PAYMENT_METHOD_TYPES.map((value) => ({
            value,
            label: t(`category.${value}`),
          }))}
          onChange={(type) => patch({ type: type as MethodForm["type"] })}
        />
        <TextInput
          label={t("editor.nameFr")}
          value={method.nameFr}
          onChange={(nameFr) => patch({ nameFr })}
          maxLength={120}
        />
        <TextInput
          label={t("editor.nameEn")}
          value={method.nameEn}
          onChange={(nameEn) => patch({ nameEn })}
          maxLength={120}
        />
        <SelectInput
          label={t("editor.status")}
          value={method.status}
          options={PAYMENT_METHOD_STATUSES.map((value) => ({
            value,
            label: t(`methodStatus.${value}`),
          }))}
          onChange={(status) => {
            const apply = () =>
              patch({ status: status as MethodForm["status"] });
            if (status === "DESACTIVEE" && method.status !== "DESACTIVEE") {
              onConfirmDeactivate(apply);
            } else apply();
          }}
        />
        <SelectInput
          label={t("editor.image")}
          value={method.imageId}
          options={[
            { value: "", label: t("editor.noImage") },
            ...media.map((asset) => ({ value: asset.id, label: asset.id })),
          ]}
          onChange={(imageId) => patch({ imageId })}
        />
        <TextInput
          label={t("editor.countryCodes")}
          value={method.countryCodes}
          onChange={(countryCodes) => patch({ countryCodes })}
          hint={t("editor.listHint")}
        />
        <TextInput
          label={t("editor.currencyCodes")}
          value={method.currencyCodes}
          onChange={(currencyCodes) => patch({ currencyCodes })}
          hint={t("editor.listHint")}
        />
      </div>
      {method.type === "QR_CODE" ? (
        <p className={noticeClass("info")}>{t("category.qrNote")}</p>
      ) : null}
      <CheckGroup
        legend={t("editor.channels")}
        options={METHOD_CHANNELS}
        selected={method.channels}
        onToggle={(value) =>
          patch({ channels: toggle(method.channels, value) })
        }
      />
      <CheckGroup
        legend={t("editor.profiles")}
        options={CUSTOMER_PROFILES}
        selected={method.customerProfiles}
        onToggle={(value) =>
          patch({ customerProfiles: toggle(method.customerProfiles, value) })
        }
      />
      <CheckGroup
        legend={t("editor.environments")}
        options={METHOD_ENVIRONMENTS}
        selected={method.environments}
        onToggle={(value) =>
          patch({ environments: toggle(method.environments, value) })
        }
      />
      <TextArea
        label={t("editor.restrictions")}
        hint={t("editor.restrictionsHint")}
        value={method.restrictions}
        maxLength={1000}
        onChange={(restrictions) => patch({ restrictions })}
      />

      <h4>{t("editor.capabilities")}</h4>
      {method.capabilities.map((capability, index) => (
        <fieldset className={fieldsetClass} key={capability.code}>
          <legend>{t(`capability.${capability.code}`)}</legend>
          <div className={inlineClass}>
            <CheckboxInput
              label={t("editor.supported")}
              checked={capability.supported}
              onChange={(supported) => patchCapability(index, { supported })}
            />
            <CheckboxInput
              label={t("editor.partial")}
              checked={capability.supportsPartial}
              onChange={(supportsPartial) =>
                patchCapability(index, { supportsPartial })
              }
            />
          </div>
          {capability.limits.map((limit, limitIndex) => {
            const setLimit = (value: Partial<typeof limit>) =>
              patchCapability(index, {
                limits: capability.limits.map((item, i) =>
                  i === limitIndex ? { ...item, ...value } : item,
                ),
              });
            return (
              <div className={formGridClass} key={limitIndex}>
                <TextInput
                  label={t("editor.limitCurrency")}
                  value={limit.currencyCode}
                  maxLength={3}
                  onChange={(currencyCode) =>
                    setLimit({ currencyCode: currencyCode.toUpperCase() })
                  }
                />
                <TextInput
                  label={t("editor.limitMin")}
                  value={limit.min}
                  hint={t("editor.amountHint")}
                  onChange={(min) => setLimit({ min })}
                />
                <TextInput
                  label={t("editor.limitMax")}
                  value={limit.max}
                  hint={t("editor.amountHint")}
                  onChange={(max) => setLimit({ max })}
                />
                <TextInput
                  label={t("editor.validFrom")}
                  type="date"
                  value={limit.validFrom}
                  onChange={(validFrom) => setLimit({ validFrom })}
                />
                <TextInput
                  label={t("editor.validTo")}
                  type="date"
                  value={limit.validTo}
                  onChange={(validTo) => setLimit({ validTo })}
                />
                <Button
                  variant="secondary"
                  onClick={() =>
                    patchCapability(index, {
                      limits: capability.limits.filter(
                        (_, i) => i !== limitIndex,
                      ),
                    })
                  }
                >
                  {t("editor.removeLimit")}
                </Button>
              </div>
            );
          })}
          <Button
            variant="secondary"
            onClick={() =>
              patchCapability(index, {
                limits: [
                  ...capability.limits,
                  emptyLimit(method.currencyCodes.split(/[\s,;]+/)[0] ?? ""),
                ],
              })
            }
          >
            {t("editor.addLimit")}
          </Button>
        </fieldset>
      ))}
      <Button variant="danger" onClick={onRemove}>
        {t("editor.removeMethod")}
      </Button>
    </div>
  );
}
