import type { AmortizationRow, InterestType, LoanCalculationResult, LoanOffer } from '../types';

export const TENURE_OPTIONS = [1, 2, 3, 4, 5, 7, 8] as const;

export const MIN_CAR_PRICE = 100000;
export const MAX_CAR_PRICE = 5000000;

export const MARKET_RATE_BENCHMARKS = {
  reducing: { min: 21, max: 27 },
  flat: { min: 11, max: 16 },
} as const;

export interface MarketRateAlert {
  isAboveMarket: boolean;
  message: string;
  suggestSwitchToReducing: boolean;
}

export function getMarketRateAlert(
  interestType: InterestType,
  annualRate: number
): MarketRateAlert | null {
  if (interestType === 'reducing' && annualRate > MARKET_RATE_BENCHMARKS.reducing.max) {
    return {
      isAboveMarket: true,
      message: `معدل الفائدة المدخل (${annualRate}%) أعلى من متوسط قروض السيارات البنكية الحالي في مصر (${MARKET_RATE_BENCHMARKS.reducing.min}% – ${MARKET_RATE_BENCHMARKS.reducing.max}% متناقصة). يُنصح بمراجعة النسبة مع البنك لضمان دقة الحسبة.`,
      suggestSwitchToReducing: false,
    };
  }

  if (interestType === 'flat' && annualRate > MARKET_RATE_BENCHMARKS.flat.max) {
    const looksLikeReducing = annualRate >= 18;
    return {
      isAboveMarket: true,
      message: looksLikeReducing
        ? `معدل الفائدة الثابتة (${annualRate}%) يتجاوز متوسط السوق في مصر (${MARKET_RATE_BENCHMARKS.flat.min}% – ${MARKET_RATE_BENCHMARKS.flat.max}% ثابتة). إذا كانت هذه النسبة من بنك، فعلى الأغلب هي «فائدة متناقصة» وليست ثابتة.`
        : `معدل الفائدة الثابتة (${annualRate}%) أعلى من متوسط أسعار المعارض وشركات التمويل في مصر (${MARKET_RATE_BENCHMARKS.flat.min}% – ${MARKET_RATE_BENCHMARKS.flat.max}% ثابتة). تأكد من شروط العرض.`,
      suggestSwitchToReducing: looksLikeReducing,
    };
  }

  return null;
}

export const DEFAULT_OFFER_A: LoanOffer = {
  label: 'قرض البنك الأهلي',
  carPrice: 300000,
  downPaymentMode: 'percent',
  downPaymentValue: 50,
  years: 3,
  interestType: 'reducing',
  annualRate: 21,
  adminFeePercent: 2,
  insurancePercent: 0,
  insuranceManualOverride: false,
};

export const DEFAULT_OFFER_B: LoanOffer = {
  label: 'تقسيط المعرض',
  carPrice: 300000,
  downPaymentMode: 'percent',
  downPaymentValue: 50,
  years: 3,
  interestType: 'flat',
  annualRate: 12,
  adminFeePercent: 2,
  insurancePercent: 0,
  insuranceManualOverride: false,
};

const integerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return integerFormatter.format(Math.round(value));
}

export function formatEGP(value: number): string {
  return `${formatNumber(value)} ج.م`;
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0%';
  const fixed = Number(value.toFixed(decimals));
  return `${fixed}%`;
}

/**
 * Exact annuity / IRR conversion from Flat Annual Rate (%) to Equivalent Reducing Annual Rate (%).
 * Solves r * (1 + r)^n / ((1 + r)^n - 1) = (1 + flat * years) / n using binary search.
 */
export function flatToReducingRate(flatAnnualPercent: number, years: number): number {
  const n = Math.round(years * 12);
  if (flatAnnualPercent <= 0 || n <= 0) return 0;

  const targetMonthlyFactor = (1 + (flatAnnualPercent / 100) * years) / n;
  const zeroRateFactor = 1 / n;
  if (targetMonthlyFactor <= zeroRateFactor) return 0;

  let low = 0;
  let high = 1.0; // 1200% annual upper bound

  for (let i = 0; i < 64; i++) {
    const mid = (low + high) / 2;
    const growth = Math.pow(1 + mid, n);
    const annuityFactor = (mid * growth) / (growth - 1);
    if (annuityFactor < targetMonthlyFactor) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return ((low + high) / 2) * 12 * 100;
}

/**
 * Exact conversion from Reducing Annual Rate (%) to Equivalent Flat Annual Rate (%).
 */
export function reducingToFlatRate(reducingAnnualPercent: number, years: number): number {
  const n = Math.round(years * 12);
  if (reducingAnnualPercent <= 0 || n <= 0) return 0;

  const monthlyRate = reducingAnnualPercent / 100 / 12;
  const growth = Math.pow(1 + monthlyRate, n);
  const monthlyFactor = (monthlyRate * growth) / (growth - 1);
  const totalInterestRatio = monthlyFactor * n - 1;
  return (totalInterestRatio / years) * 100;
}

export function getEffectiveInsurancePercent(offer: LoanOffer, downPaymentPercent: number): number {
  if (offer.insuranceManualOverride) {
    return Math.max(0, offer.insurancePercent);
  }
  return downPaymentPercent >= 50 ? 0 : 3;
}

export function calculateLoan(offer: LoanOffer): LoanCalculationResult {
  const carPrice = Math.max(0, Number(offer.carPrice) || 0);
  const years = Math.max(1, Number(offer.years) || 1);
  const months = Math.round(years * 12);
  const annualRate = Math.max(0, Number(offer.annualRate) || 0);
  const adminFeePercent = Math.max(0, Number(offer.adminFeePercent) || 0);

  let downPaymentAmount = 0;
  let downPaymentPercent = 0;

  if (offer.downPaymentMode === 'percent') {
    downPaymentPercent = Math.max(0, Number(offer.downPaymentValue) || 0);
    downPaymentAmount = (carPrice * downPaymentPercent) / 100;
  } else {
    downPaymentAmount = Math.max(0, Number(offer.downPaymentValue) || 0);
    downPaymentPercent = carPrice > 0 ? (downPaymentAmount / carPrice) * 100 : 0;
  }

  const effectiveInsurancePercent = getEffectiveInsurancePercent(offer, downPaymentPercent);

  if (carPrice <= 0) {
    return createInvalidResult('يرجى إدخال سعر سيارة صحيح أكبر من صفر.', offer, 0, 0, months);
  }

  if (downPaymentAmount >= carPrice) {
    return createInvalidResult(
      'قيمة المقدم تساوي أو تتجاوز سعر السيارة. يرجى تقليل المقدم لحساب التمويل والأقساط.',
      offer,
      downPaymentAmount,
      downPaymentPercent,
      months
    );
  }

  const financedAmount = carPrice - downPaymentAmount;
  let monthlyInstallment = 0;
  let totalInterest = 0;

  if (offer.interestType === 'reducing') {
    const r = annualRate / 100 / 12;
    if (r === 0) {
      monthlyInstallment = financedAmount / months;
      totalInterest = 0;
    } else {
      const factor = Math.pow(1 + r, months);
      monthlyInstallment = (financedAmount * r * factor) / (factor - 1);
      totalInterest = monthlyInstallment * months - financedAmount;
    }
  } else {
    totalInterest = financedAmount * (annualRate / 100) * years;
    monthlyInstallment = (financedAmount + totalInterest) / months;
  }

  const adminFees = financedAmount * (adminFeePercent / 100);
  const annualInsurance = carPrice * (effectiveInsurancePercent / 100);
  const totalInsurance = annualInsurance * years;
  const totalFeesAndInsurance = adminFees + totalInsurance;
  const upfrontCashNeeded = downPaymentAmount + adminFees;
  const totalPayable = carPrice + totalInterest + totalFeesAndInsurance;
  const minRequiredSalary = monthlyInstallment * 2;

  const equivalentRate =
    offer.interestType === 'flat'
      ? flatToReducingRate(annualRate, years)
      : reducingToFlatRate(annualRate, years);

  const monthlySchedule: AmortizationRow[] = [];
  const yearlySchedule: AmortizationRow[] = [];

  let balance = financedAmount;
  const monthlyReducingRate = annualRate / 100 / 12;
  const flatPrincipalPerMonth = financedAmount / months;
  const flatInterestPerMonth = totalInterest / months;

  let yearPayment = 0;
  let yearPrincipal = 0;
  let yearInterest = 0;

  for (let m = 1; m <= months; m++) {
    let interestForMonth = 0;
    let principalForMonth = 0;

    if (offer.interestType === 'reducing') {
      interestForMonth = balance * monthlyReducingRate;
      principalForMonth = monthlyInstallment - interestForMonth;
    } else {
      interestForMonth = flatInterestPerMonth;
      principalForMonth = flatPrincipalPerMonth;
    }

    balance = Math.max(0, balance - principalForMonth);
    if (m === months) balance = 0;

    monthlySchedule.push({
      period: m,
      label: `الشهر ${m}`,
      payment: monthlyInstallment,
      principal: principalForMonth,
      interest: interestForMonth,
      remainingBalance: balance,
    });

    yearPayment += monthlyInstallment;
    yearPrincipal += principalForMonth;
    yearInterest += interestForMonth;

    if (m % 12 === 0 || m === months) {
      const yearNum = Math.ceil(m / 12);
      yearlySchedule.push({
        period: yearNum,
        label: `السنة ${yearNum}`,
        payment: yearPayment,
        principal: yearPrincipal,
        interest: yearInterest,
        remainingBalance: balance,
      });
      yearPayment = 0;
      yearPrincipal = 0;
      yearInterest = 0;
    }
  }

  return {
    isValid: true,
    validationError: null,
    carPrice,
    downPaymentAmount,
    downPaymentPercent,
    financedAmount,
    months,
    monthlyInstallment,
    totalInterest,
    adminFees,
    annualInsurance,
    totalInsurance,
    totalFeesAndInsurance,
    upfrontCashNeeded,
    totalPayable,
    minRequiredSalary,
    equivalentRate,
    monthlySchedule,
    yearlySchedule,
  };
}

function createInvalidResult(
  error: string,
  offer: LoanOffer,
  downPaymentAmount: number,
  downPaymentPercent: number,
  months: number
): LoanCalculationResult {
  return {
    isValid: false,
    validationError: error,
    carPrice: Math.max(0, Number(offer.carPrice) || 0),
    downPaymentAmount,
    downPaymentPercent,
    financedAmount: 0,
    months,
    monthlyInstallment: 0,
    totalInterest: 0,
    adminFees: 0,
    annualInsurance: 0,
    totalInsurance: 0,
    totalFeesAndInsurance: 0,
    upfrontCashNeeded: downPaymentAmount,
    totalPayable: Math.max(0, Number(offer.carPrice) || 0),
    minRequiredSalary: 0,
    equivalentRate: 0,
    monthlySchedule: [],
    yearlySchedule: [],
  };
}

export function buildWhatsAppSummary(offer: LoanOffer, res: LoanCalculationResult): string {
  const rateTypeText = offer.interestType === 'reducing' ? 'فائدة متناقصة' : 'فائدة ثابتة';
  const eqTypeText = offer.interestType === 'reducing' ? 'ثابتة' : 'متناقصة';
  const lines = [
    `ملخص حسبة قسط السيارة — ${offer.label || 'عرض التمويل'}`,
    `━━━━━━━━━━━━━━━━━━`,
    `• سعر السيارة: ${formatEGP(res.carPrice)}`,
    `• المقدم: ${formatEGP(res.downPaymentAmount)} (${formatPercent(res.downPaymentPercent, 1)})`,
    `• مبلغ التمويل: ${formatEGP(res.financedAmount)}`,
    `• المدة: ${offer.years} سنوات (${res.months} شهر)`,
    `• الفائدة: ${formatPercent(offer.annualRate, 2)} ${rateTypeText} (تعادل ~${formatPercent(res.equivalentRate, 1)} ${eqTypeText})`,
    `━━━━━━━━━━━━━━━━━━`,
    `• القسط الشهري: ${formatEGP(res.monthlyInstallment)}`,
    `• إجمالي الفوائد: ${formatEGP(res.totalInterest)}`,
    `• المصاريف الإدارية (${offer.adminFeePercent}%): ${formatEGP(res.adminFees)}`,
    `• إجمالي التأمين: ${formatEGP(res.totalInsurance)}`,
    `• الكاش المطلوب مقدماً: ${formatEGP(res.upfrontCashNeeded)}`,
    `• الحد الأدنى لصافي الدخل (50%): ${formatEGP(res.minRequiredSalary)}`,
    `• إجمالي التكلفة النهائية: ${formatEGP(res.totalPayable)}`,
  ];
  return lines.join('\n');
}

export function buildComparisonWhatsAppSummary(
  offerA: LoanOffer,
  resA: LoanCalculationResult,
  offerB: LoanOffer,
  resB: LoanCalculationResult
): string {
  const savings = Math.abs(resA.totalPayable - resB.totalPayable);
  const monthlyDiff = Math.abs(resA.monthlyInstallment - resB.monthlyInstallment);
  const winnerName =
    resA.totalPayable < resB.totalPayable
      ? offerA.label || 'العرض الأول'
      : resB.totalPayable < resA.totalPayable
      ? offerB.label || 'العرض الثاني'
      : 'متساويان في التكلفة الإجمالية';

  const lines = [
    `مقارنة عروض تقسيط السيارات في مصر`,
    `━━━━━━━━━━━━━━━━━━`,
    `1) ${offerA.label || 'العرض الأول'}:`,
    `   سعر السيارة: ${formatEGP(resA.carPrice)} | المقدم: ${formatEGP(resA.downPaymentAmount)}`,
    `   المدة: ${offerA.years} سنوات | الفائدة: ${offerA.annualRate}% ${offerA.interestType === 'reducing' ? 'متناقصة' : 'ثابتة'}`,
    `   القسط الشهري: ${formatEGP(resA.monthlyInstallment)}`,
    `   إجمالي التكلفة: ${formatEGP(resA.totalPayable)}`,
    ``,
    `2) ${offerB.label || 'العرض الثاني'}:`,
    `   سعر السيارة: ${formatEGP(resB.carPrice)} | المقدم: ${formatEGP(resB.downPaymentAmount)}`,
    `   المدة: ${offerB.years} سنوات | الفائدة: ${offerB.annualRate}% ${offerB.interestType === 'reducing' ? 'متناقصة' : 'ثابتة'}`,
    `   القسط الشهري: ${formatEGP(resB.monthlyInstallment)}`,
    `   إجمالي التكلفة: ${formatEGP(resB.totalPayable)}`,
    `━━━━━━━━━━━━━━━━━━`,
    `• العرض الأوفر إجمالاً: ${winnerName}`,
    `• فرق القسط الشهري: ${formatEGP(monthlyDiff)}`,
    `• إجمالي التوفير الكلي: ${formatEGP(savings)}`,
  ];
  return lines.join('\n');
}
