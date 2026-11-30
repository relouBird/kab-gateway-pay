export type CustomerFieldType =
  | 'TEXT'
  | 'DATE'
  | 'COUNTRY'
  | 'SINGLE_SELECT'
  | 'MULTI_SELECT'
  | 'BOOLEAN'
  | 'FILE';

export interface CatalogField {
  code: string;
  type: CustomerFieldType;
  label: { fr: string; en: string };
  required: boolean;
  archived: boolean;
  options?: Array<{ code: string; label: { fr: string; en: string } }>;
  validation?: { minLength?: number; maxLength?: number };
}

export interface DocumentRequirement {
  code: string;
  label: { fr: string; en: string };
  required: boolean;
  allowedMimeTypes: Array<'application/pdf' | 'image/jpeg' | 'image/png'>;
}

export interface RejectionReason {
  code: string;
  label: { fr: string; en: string };
  help: { fr: string; en: string };
  detailRequired: boolean;
}

const fieldTypes = new Set<CustomerFieldType>([
  'TEXT',
  'DATE',
  'COUNTRY',
  'SINGLE_SELECT',
  'MULTI_SELECT',
  'BOOLEAN',
  'FILE',
]);
const acceptedMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

export function parseCatalog(
  fieldsValue: unknown,
  documentsValue: unknown,
  reasonsValue: unknown,
): {
  fields: CatalogField[];
  documents: DocumentRequirement[];
  reasons: RejectionReason[];
} {
  const fields = parseFields(fieldsValue);
  const documents = parseDocuments(documentsValue);
  const reasons = parseReasons(reasonsValue);
  const documentCodes = new Set(documents.map(({ code }) => code));
  if (
    fields.some(
      (field) => field.type === 'FILE' && !documentCodes.has(field.code),
    )
  ) {
    throw new Error('Each FILE field must reference a document requirement.');
  }
  if (!reasons.some((reason) => reason.code === 'OTHER')) {
    throw new Error('The rejection catalog must include OTHER.');
  }
  return { fields, documents, reasons };
}

export function validateProfile(
  values: Record<string, unknown>,
  fields: readonly CatalogField[],
): string[] {
  const activeFields = fields.filter(
    (field) => !field.archived && field.type !== 'FILE',
  );
  const activeCodes = new Set(activeFields.map(({ code }) => code));
  if (Object.keys(values).some((key) => !activeCodes.has(key))) {
    throw new Error('Profile contains a field outside the active catalog.');
  }
  const missing: string[] = [];
  for (const field of activeFields) {
    const value = values[field.code];
    if (value === undefined || value === null || value === '') {
      if (field.required) {
        missing.push(field.code);
      }
      continue;
    }
    if (!isValidValue(value, field)) {
      throw new Error(`Profile field "${field.code}" is invalid.`);
    }
  }
  return missing;
}

function parseFields(value: unknown): CatalogField[] {
  if (!Array.isArray(value) || value.length > 200) {
    throw new Error('Catalog fields must be an array with at most 200 items.');
  }
  const fields = value.map((item) => {
    if (!isRecord(item)) {
      throw new Error('Catalog field definition is invalid.');
    }
    const code = readCode(item.code);
    const type = item.type;
    if (
      typeof type !== 'string' ||
      !fieldTypes.has(type as CustomerFieldType)
    ) {
      throw new Error(`Catalog field "${code}" has an unsupported type.`);
    }
    const field: CatalogField = {
      code,
      type: type as CustomerFieldType,
      label: readTranslations(item.label, `field ${code} label`),
      required: readBoolean(item.required, `field ${code} required`),
      archived:
        item.archived === undefined
          ? false
          : readBoolean(item.archived, `field ${code} archived`),
    };
    if (type === 'SINGLE_SELECT' || type === 'MULTI_SELECT') {
      field.options = parseOptions(item.options, code);
    } else if (item.options !== undefined) {
      throw new Error(`Catalog field "${code}" cannot have options.`);
    }
    if (type === 'TEXT' && item.validation !== undefined) {
      field.validation = parseTextValidation(item.validation, code);
    } else if (item.validation !== undefined) {
      throw new Error(`Catalog field "${code}" cannot have text validation.`);
    }
    return field;
  });
  assertUniqueCodes(fields, 'field');
  return fields;
}

function parseDocuments(value: unknown): DocumentRequirement[] {
  if (!Array.isArray(value) || value.length > 50) {
    throw new Error(
      'Document requirements must be an array with at most 50 items.',
    );
  }
  const documents = value.map((item) => {
    if (!isRecord(item) || !Array.isArray(item.allowedMimeTypes)) {
      throw new Error('Document requirement definition is invalid.');
    }
    const allowedMimeTypes = item.allowedMimeTypes.map((mimeType) => {
      if (typeof mimeType !== 'string' || !acceptedMimeTypes.has(mimeType)) {
        throw new Error('Document requirement has an unsupported media type.');
      }
      return mimeType as DocumentRequirement['allowedMimeTypes'][number];
    });
    if (
      !allowedMimeTypes.length ||
      new Set(allowedMimeTypes).size !== allowedMimeTypes.length
    ) {
      throw new Error('Document media types must be non-empty and unique.');
    }
    return {
      code: readCode(item.code),
      label: readTranslations(item.label, 'document label'),
      required: readBoolean(item.required, 'document required'),
      allowedMimeTypes,
    };
  });
  assertUniqueCodes(documents, 'document');
  return documents;
}

function parseReasons(value: unknown): RejectionReason[] {
  if (!Array.isArray(value) || value.length > 50) {
    throw new Error(
      'Rejection reasons must be an array with at most 50 items.',
    );
  }
  const reasons = value.map((item) => {
    if (!isRecord(item)) {
      throw new Error('Rejection reason definition is invalid.');
    }
    const code = readCode(item.code);
    return {
      code,
      label: readTranslations(item.label, `reason ${code} label`),
      help: readTranslations(item.help, `reason ${code} help`),
      detailRequired: readBoolean(
        item.detailRequired,
        `reason ${code} detailRequired`,
      ),
    };
  });
  assertUniqueCodes(reasons, 'reason');
  return reasons;
}

function parseOptions(value: unknown, fieldCode: string) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 100) {
    throw new Error(`Catalog field "${fieldCode}" needs 1 to 100 options.`);
  }
  const options = value.map((item) => {
    if (!isRecord(item)) {
      throw new Error(`Catalog field "${fieldCode}" has an invalid option.`);
    }
    return {
      code: readCode(item.code),
      label: readTranslations(item.label, `field ${fieldCode} option label`),
    };
  });
  assertUniqueCodes(options, `option in ${fieldCode}`);
  return options;
}

function parseTextValidation(
  value: unknown,
  fieldCode: string,
): NonNullable<CatalogField['validation']> {
  if (!isRecord(value)) {
    throw new Error(`Catalog field "${fieldCode}" validation is invalid.`);
  }
  const minLength =
    value.minLength === undefined
      ? undefined
      : readBoundedInteger(value.minLength, 0, 2000, 'minLength');
  const maxLength =
    value.maxLength === undefined
      ? undefined
      : readBoundedInteger(value.maxLength, 1, 2000, 'maxLength');
  if (
    minLength !== undefined &&
    maxLength !== undefined &&
    minLength > maxLength
  ) {
    throw new Error(`Catalog field "${fieldCode}" length bounds are invalid.`);
  }
  return {
    ...(minLength === undefined ? {} : { minLength }),
    ...(maxLength === undefined ? {} : { maxLength }),
  };
}

function isValidValue(value: unknown, field: CatalogField): boolean {
  switch (field.type) {
    case 'TEXT':
      return (
        typeof value === 'string' &&
        value.length <= (field.validation?.maxLength ?? 2000) &&
        value.length >= (field.validation?.minLength ?? 0)
      );
    case 'DATE':
      return (
        typeof value === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) &&
        new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value
      );
    case 'COUNTRY':
      return typeof value === 'string' && /^[A-Z]{2}$/.test(value);
    case 'SINGLE_SELECT':
      return (
        typeof value === 'string' &&
        field.options?.some((option) => option.code === value) === true
      );
    case 'MULTI_SELECT':
      return (
        Array.isArray(value) &&
        value.length <= 100 &&
        value.every(
          (code) =>
            typeof code === 'string' &&
            field.options?.some((option) => option.code === code) === true,
        ) &&
        new Set(value).size === value.length
      );
    case 'BOOLEAN':
      return typeof value === 'boolean';
    case 'FILE':
      return false;
  }
}

function readCode(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Z][A-Z0-9_]{0,63}$/.test(value)) {
    throw new Error('Catalog codes must use uppercase letters, digits and _ .');
  }
  return value;
}

function readTranslations(
  value: unknown,
  label: string,
): { fr: string; en: string } {
  if (
    !isRecord(value) ||
    typeof value.fr !== 'string' ||
    typeof value.en !== 'string' ||
    !value.fr.trim() ||
    !value.en.trim() ||
    value.fr.length > 200 ||
    value.en.length > 200
  ) {
    throw new Error(`${label} requires non-empty French and English text.`);
  }
  return { fr: value.fr.trim(), en: value.en.trim() };
}

function readBoolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`${label} must be a boolean.`);
  }
  return value;
}

function readBoundedInteger(
  value: unknown,
  minimum: number,
  maximum: number,
  label: string,
): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new Error(
      `${label} must be an integer from ${minimum} to ${maximum}.`,
    );
  }
  return value;
}

function assertUniqueCodes(
  values: readonly { code: string }[],
  label: string,
): void {
  const codes = values.map(({ code }) => code);
  if (new Set(codes).size !== codes.length) {
    throw new Error(`Catalog ${label} codes must be unique.`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
