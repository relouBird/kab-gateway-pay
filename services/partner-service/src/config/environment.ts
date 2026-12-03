import { loadWorkspaceEnvironment } from "@kgpay/runtime";

export function loadEnvironment(): void {
  loadWorkspaceEnvironment("partner-service", __dirname);
}
