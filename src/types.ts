export type InterestType = 'reducing' | 'flat';
export type DownPaymentMode = 'percent' | 'amount';
export type AppMode = 'single' | 'compare';
export type ThemeMode = 'light' | 'dark';

export interface LoanOffer {
  label: string;
  carPrice: number;
  downPaymentMode: DownPaymentMode;
  downPaymentValue: number;
  years: number;
  interestType: InterestType;
  annualRate: number;
  adminFeePercent: number;
  insurancePercent: number;
  insuranceManualOverride: boolean;
}

export interface AmortizationRow {
  period: number;
  label: string;
  payment: number;
  principal: number;
  interest: number;
  remainingBalance: number;
}

export interface LoanCalculationResult {
  isValid: boolean;
  validationError: string | null;
  carPrice: number;
  downPaymentAmount: number;
  downPaymentPercent: number;
  financedAmount: number;
  months: number;
  monthlyInstallment: number;
  totalInterest: number;
  adminFees: number;
  annualInsurance: number;
  totalInsurance: number;
  totalFeesAndInsurance: number;
  upfrontCashNeeded: number;
  totalPayable: number;
  minRequiredSalary: number;
  equivalentRate: number;
  monthlySchedule: AmortizationRow[];
  yearlySchedule: AmortizationRow[];
}

export interface UserFinancialProfile {
  monthlyIncome: number;
  existingObligations: number;
}

export interface SavedCalculation {
  id: string;
  savedAt: string;
  offer: LoanOffer;
  monthlyInstallment: number;
  totalPayable: number;
  downPaymentAmount: number;
  downPaymentPercent: number;
}
