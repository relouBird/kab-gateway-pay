export function createCustomerCorsOptions(origins: readonly string[]) {
  return {
    origin: origins.length ? [...origins] : false,
    credentials: false,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Correlation-Id'],
  };
}
