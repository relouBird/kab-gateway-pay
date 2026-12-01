import {
  Inject,
  Injectable,
  Module,
  type OnApplicationShutdown,
} from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  requireTLS: boolean;
  user?: string;
  password?: string;
  from: string;
}

export interface MailMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: MailAttachment[];
}

export interface MailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
  contentDisposition: "inline";
  cid: string;
}

export const SMTP_CONFIG = Symbol("SMTP_CONFIG");

function readBoolean(
  env: NodeJS.ProcessEnv,
  name: string,
  defaultValue: boolean,
): boolean {
  const value = env[name];
  if (value === undefined || value === "") {
    return defaultValue;
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  throw new Error(`${name} must be "true" or "false".`);
}

export function readSmtpConfig(env: NodeJS.ProcessEnv): SmtpConfig {
  const production = env.NODE_ENV === "production";
  const host = env.SMTP_HOST?.trim() || (production ? "" : "127.0.0.1");
  const rawPort = env.SMTP_PORT ?? (production ? "465" : "1025");
  const port = Number(rawPort);
  const from =
    env.SMTP_FROM?.trim() || (production ? "" : "no-reply@kgpay.local");
  const user = env.SMTP_USER?.trim() || undefined;
  const password = env.SMTP_PASSWORD || undefined;
  const secure = readBoolean(env, "SMTP_SECURE", production);
  const requireTLS = readBoolean(env, "SMTP_REQUIRE_TLS", production);

  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be an integer between 1 and 65535.");
  }
  if (!host || !/^[A-Za-z0-9.:-]{1,253}$/.test(host)) {
    throw new Error("SMTP_HOST must be a valid hostname.");
  }
  if (!from || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(from)) {
    throw new Error("SMTP_FROM must be a valid email address.");
  }
  if (Boolean(user) !== Boolean(password)) {
    throw new Error("SMTP_USER and SMTP_PASSWORD must be configured together.");
  }
  if (production && !secure && !requireTLS) {
    throw new Error(
      "Production SMTP must use implicit TLS or require STARTTLS.",
    );
  }

  return {
    host,
    port,
    secure,
    requireTLS,
    ...(user ? { user } : {}),
    ...(password ? { password } : {}),
    from,
  };
}

@Injectable()
export class MailerService implements OnApplicationShutdown {
  private readonly transport: Transporter;

  constructor(@Inject(SMTP_CONFIG) private readonly config: SmtpConfig) {
    this.transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: config.requireTLS,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      ...(config.user && config.password
        ? { auth: { user: config.user, pass: config.password } }
        : {}),
    });
  }

  get from(): string {
    return this.config.from;
  }

  sendMail(message: MailMessage): Promise<unknown> {
    return this.transport.sendMail(message);
  }

  onApplicationShutdown(): void {
    this.transport.close();
  }
}

@Module({
  providers: [
    {
      provide: SMTP_CONFIG,
      useFactory: () => readSmtpConfig(process.env),
    },
    MailerService,
  ],
  exports: [MailerService, SMTP_CONFIG],
})
export class MailerModule {}
