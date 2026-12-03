import type { CustomerActivationProgress } from '@kgpay/contracts';

export function createCustomerActivationProgress(
  fileStatus: string,
  configuredMethods: number,
  activeMethods: number,
): CustomerActivationProgress {
  const globalStatus =
    fileStatus === 'VALIDE'
      ? activeMethods > 0
        ? 'ACTIF'
        : 'VALIDE_SANS_ACTIVATION'
      : ['SUSPENDU', 'CLOTURE', 'REJETE'].includes(fileStatus)
        ? fileStatus
        : 'EN_PREPARATION';
  return {
    globalStatus,
    activeMethods,
    configuredMethods,
    progressPercent:
      configuredMethods === 0
        ? 0
        : Math.floor((activeMethods / configuredMethods) * 100),
  };
}
