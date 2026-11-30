import { loadWorkspaceEnvironment } from '@kgpay/runtime';

export function loadEnvironment(): void {
  loadWorkspaceEnvironment('auth-service', __dirname);
}
