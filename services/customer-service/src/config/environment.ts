import { loadWorkspaceEnvironment } from '@kgpay/runtime';

export function loadEnvironment(): void {
  loadWorkspaceEnvironment('customer-service', __dirname);
}
