import { Inject, Injectable } from '@nestjs/common';
import { MailerService } from '@kgpay/runtime';

export const CUSTOMER_NOTIFIER = Symbol('CUSTOMER_NOTIFIER');

export type CustomerNotificationEvent =
  | 'CustomerFileComplementRequested'
  | 'CustomerFileValidated'
  | 'CustomerFileRejected';

export interface Notifier {
  send(input: {
    to: string;
    locale: 'fr' | 'en';
    eventName: CustomerNotificationEvent;
  }): Promise<void>;
}

@Injectable()
export class SmtpCustomerNotifier implements Notifier {
  constructor(
    @Inject(MailerService)
    private readonly mailer: Pick<MailerService, 'from' | 'sendMail'>,
  ) {}

  async send(input: {
    to: string;
    locale: 'fr' | 'en';
    eventName: CustomerNotificationEvent;
  }): Promise<void> {
    const template = createCustomerNotificationTemplate(
      input.eventName,
      input.locale,
    );
    await this.mailer.sendMail({
      from: `"KG Pay, Support" <${this.mailer.from}>`,
      to: input.to,
      ...template,
    });
  }
}

export function createCustomerNotificationTemplate(
  eventName: CustomerNotificationEvent,
  locale: 'fr' | 'en',
): { subject: string; text: string } {
  const templates: Record<
    CustomerNotificationEvent,
    Record<'fr' | 'en', { subject: string; text: string }>
  > = {
    CustomerFileComplementRequested: {
      fr: {
        subject: 'Une action est requise pour votre dossier KG Pay',
        text: 'Un complément est demandé pour votre dossier. Connectez-vous à KG Pay pour consulter les éléments concernés.',
      },
      en: {
        subject: 'Action required for your KG Pay file',
        text: 'A complement has been requested for your file. Sign in to KG Pay to review the requested items.',
      },
    },
    CustomerFileValidated: {
      fr: {
        subject: 'Votre dossier KG Pay a été validé',
        text: 'Votre dossier client a été validé. Connectez-vous à KG Pay pour consulter son statut.',
      },
      en: {
        subject: 'Your KG Pay file has been approved',
        text: 'Your customer file has been approved. Sign in to KG Pay to review its status.',
      },
    },
    CustomerFileRejected: {
      fr: {
        subject: 'Mise à jour de votre dossier KG Pay',
        text: 'Votre demande a été rejetée. Connectez-vous à KG Pay pour consulter le motif.',
      },
      en: {
        subject: 'An update about your KG Pay file',
        text: 'Your application was rejected. Sign in to KG Pay to review the reason.',
      },
    },
  };
  return templates[eventName][locale];
}
