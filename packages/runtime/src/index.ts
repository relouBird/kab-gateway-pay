export { createCorsOptions, readCorsOrigins } from "./cors";
export {
  loadWorkspaceEnvironment,
  resolveWorkspaceEnvironmentFile,
} from "./environment";
export {
  MailerModule,
  MailerService,
  readSmtpConfig,
  SMTP_CONFIG,
  type MailAttachment,
  type MailMessage,
  type SmtpConfig,
} from "./mailer";
