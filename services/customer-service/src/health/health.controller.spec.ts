import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('reports liveness without claiming database readiness', () => {
    expect(new HealthController().getHealth()).toEqual({ status: 'ok' });
  });
});
