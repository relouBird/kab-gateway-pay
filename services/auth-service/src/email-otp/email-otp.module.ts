import { Module } from '@nestjs/common';
import { MailerModule, MailerService } from '@kgpay/runtime';
import {
  EMAIL_FROM_ADDRESS,
  EMAIL_LOGO_URL,
  EMAIL_TRANSPORT,
} from './email-otp.tokens';
import { EmailOtpService } from './email-otp.service';
import { InvitationEmailService } from './invitation-email.service';

@Module({
  imports: [MailerModule],
  providers: [
    {
      provide: EMAIL_TRANSPORT,
      useExisting: MailerService,
    },
    {
      provide: EMAIL_FROM_ADDRESS,
      inject: [MailerService],
      useFactory: (mailer: MailerService) => mailer.from,
    },
    {
      provide: EMAIL_LOGO_URL,
      useFactory: () => {
        const configuredUrl = process.env.EMAIL_LOGO_URL?.trim();
        if (configuredUrl) {
          const parsedUrl = new URL(configuredUrl);
          if (
            !['http:', 'https:'].includes(parsedUrl.protocol) ||
            (process.env.NODE_ENV === 'production' &&
              parsedUrl.protocol !== 'https:')
          ) {
            throw new Error(
              'EMAIL_LOGO_URL must use HTTPS in production and HTTP(S) elsewhere.',
            );
          }
          return configuredUrl;
        }
        return process.env.NODE_ENV === 'development'
          ? 'http://localhost:5173/brand/kgpay-logotype-clair.png'
          : undefined;
      },
    },
    EmailOtpService,
    InvitationEmailService,
  ],
  exports: [EmailOtpService, InvitationEmailService],
})
export class EmailOtpModule {}
