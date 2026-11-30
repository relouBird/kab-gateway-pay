const allowedHeaders = [
  "Authorization",
  "Content-Type",
  "X-Correlation-Id",
  "X-CSRF-Token",
  "X-KGPay-Portal",
  "X-KGPay-Step-Up",
  "X-Step-Up-Proof",
];

const allowedMethods = [
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
];

export function readCorsOrigins(env: NodeJS.ProcessEnv): readonly string[] {
  return (env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => {
      let parsed: URL;
      try {
        parsed = new URL(origin);
      } catch {
        throw new Error("CORS_ORIGINS must contain valid origin URLs.");
      }
      if (
        !["http:", "https:"].includes(parsed.protocol) ||
        parsed.origin !== origin ||
        (env.NODE_ENV === "production" && parsed.protocol !== "https:")
      ) {
        throw new Error("CORS_ORIGINS contains an unsafe origin.");
      }
      return parsed.origin;
    });
}

export function createCorsOptions(
  env: NodeJS.ProcessEnv,
  options: { credentials?: boolean } = {},
) {
  const origins = readCorsOrigins(env);
  return {
    origin: origins.length ? [...origins] : false,
    credentials: options.credentials ?? false,
    methods: [...allowedMethods],
    allowedHeaders: [...allowedHeaders],
  };
}
