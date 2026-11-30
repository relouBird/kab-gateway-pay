import type { MailMessage } from '@kgpay/runtime';

export type OtpEmailPurpose =
  'contact_verification' | 'login' | 'password_recovery' | 'step_up';

export type OtpEmailLocale = 'en' | 'fr';

export interface SendOtpEmailInput {
  to: string;
  code: string;
  purpose: OtpEmailPurpose;
  locale: OtpEmailLocale;
  expiresInMinutes: number;
}

export type EmailMessage = MailMessage;

export interface EmailTransport {
  sendMail(message: EmailMessage): Promise<unknown>;
}
