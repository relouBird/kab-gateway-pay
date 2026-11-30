import { Injectable } from '@nestjs/common';

export const CLOSURE_ELIGIBILITY = Symbol('CLOSURE_ELIGIBILITY');

export interface ClosureEligibility {
  assertEligible(customerId: string): Promise<void>;
}

@Injectable()
export class NoFinancialObligationsEligibility implements ClosureEligibility {
  async assertEligible(_customerId: string): Promise<void> {
    return;
  }
}
