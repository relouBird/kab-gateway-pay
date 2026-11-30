export function createCustomerCorsOptions(origins: readonly string[]) {
  return {
    origin: origins.length ? [...origins] : false,
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'X-Correlation-Id',
      'X-KGPay-Step-Up',
    ],
  };
}
