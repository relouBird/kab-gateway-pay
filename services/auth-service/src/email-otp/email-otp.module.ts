import { Module } from '@nestjs/common';
import { MailerModule, MailerService } from '@kgpay/runtime';
import { EMAIL_FROM_ADDRESS, EMAIL_TRANSPORT } from './email-otp.tokens';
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
    EmailOtpService,
    InvitationEmailService,
  ],
  exports: [EmailOtpService, InvitationEmailService],
})
export class EmailOtpModule {}
