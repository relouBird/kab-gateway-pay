import { useTranslation } from "react-i18next";
import { PARTNER_STATUSES } from "@kgpay/contracts/transport";
import type { PartnerMediaAsset } from "@kgpay/contracts/transport";
import { Button } from "@kgpay/ui";
import { fieldClass, stackClass } from "@kgpay/ui/styles/recipes";
import { emptyMethod, type PartnerForm } from "../draftModel";
import { summaryTriggerClass } from "../catalogUtils";
import { SelectInput, Section, TextInput, formGridClass } from "./EditorFields";
import { MethodEditor } from "./MethodEditor";

interface Props {
  partner: PartnerForm;
  media: PartnerMediaAsset[];
  onChange: (partner: PartnerForm) => void;
  onRemove: () => void;
  onConfirmDeactivate: (apply: () => void) => void;
}

export function PartnerEditor({
  partner,
  media,
  onChange,
  onRemove,
  onConfirmDeactivate,
}: Props) {
  const { t } = useTranslation("catalog");
  const patch = (value: Partial<PartnerForm>) =>
    onChange({ ...partner, ...value });

  return (
    <div className={stackClass.md}>
      <Section title={t("editor.partner")}>
        <div className={formGridClass}>
          <TextInput
            label={t("editor.code")}
            value={partner.code}
            hint={t("editor.codeHint")}
            maxLength={40}
            onChange={(code) => patch({ code })}
          />
          <TextInput
            label={t("editor.nameFr")}
            value={partner.nameFr}
            maxLength={120}
            onChange={(nameFr) => patch({ nameFr })}
          />
          <TextInput
            label={t("editor.nameEn")}
            value={partner.nameEn}
            maxLength={120}
            onChange={(nameEn) => patch({ nameEn })}
          />
          <TextInput
            label={t("editor.country")}
            value={partner.countryCode}
            maxLength={2}
            onChange={(countryCode) =>
              patch({ countryCode: countryCode.toUpperCase() })
            }
          />
          <SelectInput
            label={t("editor.status")}
            value={partner.status}
            options={PARTNER_STATUSES.map((value) => ({
              value,
              label: t(`partnerStatus.${value}`),
            }))}
            onChange={(status) =>
              patch({ status: status as PartnerForm["status"] })
            }
          />
        </div>
        <Button variant="danger" onClick={onRemove}>
          {t("editor.removePartner")}
        </Button>
      </Section>

      <Section
        title={t("editor.contacts")}
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              patch({
                contacts: [
                  ...partner.contacts,
                  { label: "", email: "", phone: "" },
                ],
              })
            }
          >
            {t("editor.add")}
          </Button>
        }
      >
        <p className={fieldClass.hint}>{t("editor.contactsHint")}</p>
        {partner.contacts.map((contact, index) => {
          const set = (value: Partial<typeof contact>) =>
            patch({
              contacts: partner.contacts.map((item, i) =>
                i === index ? { ...item, ...value } : item,
              ),
            });
          return (
            <div className={formGridClass} key={index}>
              <TextInput
                label={t("editor.contactLabel")}
                value={contact.label}
                maxLength={80}
                onChange={(label) => set({ label })}
              />
              <TextInput
                label={t("editor.contactEmail")}
                type="email"
                value={contact.email}
                onChange={(email) => set({ email })}
              />
              <TextInput
                label={t("editor.contactPhone")}
                type="tel"
                value={contact.phone}
                onChange={(phone) => set({ phone })}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  patch({
                    contacts: partner.contacts.filter((_, i) => i !== index),
                  })
                }
              >
                {t("editor.remove")}
              </Button>
            </div>
          );
        })}
      </Section>

      <Section
        title={t("editor.contracts")}
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              patch({
                contracts: [
                  ...partner.contracts,
                  {
                    reference: "",
                    validFrom: "",
                    validTo: "",
                    externalLocation: "",
                  },
                ],
              })
            }
          >
            {t("editor.add")}
          </Button>
        }
      >
        {partner.contracts.map((contract, index) => {
          const set = (value: Partial<typeof contract>) =>
            patch({
              contracts: partner.contracts.map((item, i) =>
                i === index ? { ...item, ...value } : item,
              ),
            });
          return (
            <div className={formGridClass} key={index}>
              <TextInput
                label={t("editor.contractReference")}
                value={contract.reference}
                maxLength={120}
                onChange={(reference) => set({ reference })}
              />
              <TextInput
                label={t("editor.validFrom")}
                type="date"
                value={contract.validFrom}
                onChange={(validFrom) => set({ validFrom })}
              />
              <TextInput
                label={t("editor.validTo")}
                type="date"
                value={contract.validTo}
                onChange={(validTo) => set({ validTo })}
              />
              <TextInput
                label={t("editor.externalLocation")}
                value={contract.externalLocation}
                maxLength={500}
                onChange={(externalLocation) => set({ externalLocation })}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  patch({
                    contracts: partner.contracts.filter((_, i) => i !== index),
                  })
                }
              >
                {t("editor.remove")}
              </Button>
            </div>
          );
        })}
      </Section>

      <Section
        title={t("editor.methods")}
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              patch({ methods: [...partner.methods, emptyMethod()] })
            }
          >
            {t("editor.addMethod")}
          </Button>
        }
      >
        {partner.methods.map((method, index) => (
          <details className="border-t border-line py-2" key={index}>
            <summary className={summaryTriggerClass}>
              {method.code || t("editor.newMethod")} —{" "}
              {t(`category.${method.type}`)}
            </summary>
            <MethodEditor
              method={method}
              media={media}
              onConfirmDeactivate={onConfirmDeactivate}
              onChange={(next) =>
                patch({
                  methods: partner.methods.map((item, i) =>
                    i === index ? next : item,
                  ),
                })
              }
              onRemove={() =>
                patch({
                  methods: partner.methods.filter((_, i) => i !== index),
                })
              }
            />
          </details>
        ))}
      </Section>
    </div>
  );
}
