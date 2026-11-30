import { createCustomerCorsOptions } from './cors-options';

describe('createCustomerCorsOptions', () => {
  it('disables CORS without explicit origins', () => {
    expect(createCustomerCorsOptions([])).toMatchObject({
      origin: false,
      credentials: false,
    });
  });

  it('uses the exact allowlist and only browser API headers', () => {
    const options = createCustomerCorsOptions(['http://localhost:5173']);

    expect(options).toMatchObject({
      origin: ['http://localhost:5173'],
      credentials: false,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Authorization',
        'Content-Type',
        'X-Correlation-Id',
        'X-KGPay-Step-Up',
      ],
    });
    expect(options.allowedHeaders).not.toContain('X-KGPay-Signature');
    expect(options.allowedHeaders).not.toContain('X-KGPay-Timestamp');
  });
});
