import { Prisma } from '../generated/prisma/client';
import type { CatalogField, DocumentRequirement } from './catalog-validation';

export const INITIAL_CUSTOMER_CATALOG_FIELDS = [
  {
    code: 'FULL_NAME',
    type: 'TEXT',
    label: { fr: 'Nom complet', en: 'Full name' },
    required: true,
    archived: false,
  },
  {
    code: 'DATE_OF_BIRTH',
    type: 'DATE',
    label: { fr: 'Date de naissance', en: 'Date of birth' },
    required: true,
    archived: false,
  },
  {
    code: 'ID_NUMBER',
    type: 'TEXT',
    label: { fr: "Numéro d'identification", en: 'ID number' },
    required: true,
    archived: false,
  },
] satisfies CatalogField[];

export const INITIAL_CUSTOMER_CATALOG_DOCUMENTS =
  [] satisfies DocumentRequirement[];

const initialReasons = [
  [
    'REQUIRED_DOCUMENT_MISSING',
    'Document requis manquant',
    'Required document missing',
  ],
  ['DOCUMENT_UNREADABLE', 'Document illisible', 'Document unreadable'],
  ['DOCUMENT_EXPIRED', 'Document expiré', 'Document expired'],
  ['INFORMATION_MISMATCH', 'Informations incohérentes', 'Information mismatch'],
  ['OTHER', 'Autre motif', 'Other reason'],
] as const;

export function defaultCustomerRejectionReasons(): Prisma.InputJsonValue {
  return initialReasons.map(([code, fr, en]) => ({
    code,
    label: { fr, en },
    help: { fr, en },
    detailRequired: code === 'OTHER',
  }));
}

export function catalogJsonInput(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
