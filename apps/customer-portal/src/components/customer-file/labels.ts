import type {
  CustomerDocumentRequirement,
  CustomerFormField,
} from "@kgpay/contracts/transport";

export function labelFor(
  labels: { fr: string; en: string },
  language: string,
): string {
  return language.startsWith("fr") ? labels.fr : labels.en;
}

export function customerFileItemLabel(
  item: string,
  fields: CustomerFormField[],
  documents: CustomerDocumentRequirement[],
  language: string,
): string {
  const isDocument = item.startsWith("DOC:");
  const code = isDocument ? item.slice(4) : item;
  const definition = isDocument
    ? documents.find((document) => document.code === code)
    : fields.find((field) => field.code === code);
  return definition ? labelFor(definition.label, language) : item;
}
