import React, { useState } from 'react';
import { ChevronDown, AlertTriangle, RotateCcw, HelpCircle } from 'lucide-react';
import type { DownPaymentMode, InterestType, LoanCalculationResult, LoanOffer, ThemeMode } from '../types';
import {
  MAX_CAR_PRICE,
  MIN_CAR_PRICE,
  TENURE_OPTIONS,
  formatEGP,
  formatPercent,
  getEffectiveInsurancePercent,
  getMarketRateAlert,
} from '../utils/finance';

interface OfferInputCardProps {
  offer: LoanOffer;
  result: LoanCalculationResult;
  theme: ThemeMode;
  onChange: (nextOffer: LoanOffer) => void;
  titlePrefix?: string;
  compactSummary?: boolean;
  isWinner?: boolean;
  onSaveOffer?: () => void;
  onOpenInterestGuide?: () => void;
}

function sliderBackground(percent: number, theme: ThemeMode): React.CSSProperties {
  const clamped = Math.min(100, Math.max(0, percent));
  const fill = theme === 'dark' ? '#10b981' : '#0f2942';
  const track = theme === 'dark' ? '#1e293b' : '#e2e8f0';
  return {
    background: `linear-gradient(to left, ${fill} 0%, ${fill} ${clamped}%, ${track} ${clamped}%, ${track} 100%)`,
  };
}

export const OfferInputCard: React.FC<OfferInputCardProps> = ({
  offer,
  result,
  theme,
  onChange,
  titlePrefix,
  compactSummary = false,
  isWinner = false,
  onSaveOffer,
  onOpenInterestGuide,
}) => {
  const [costsOpen, setCostsOpen] = useState(false);

  const effectiveInsurance = getEffectiveInsurancePercent(offer, result.downPaymentPercent);
  const marketRateAlert = getMarketRateAlert(offer.interestType, offer.annualRate);

  const applyAutoInsurance = (draft: LoanOffer): LoanOffer => {
    if (draft.insuranceManualOverride) return draft;
    const dpPct =
      draft.downPaymentMode === 'percent'
        ? draft.downPaymentValue
        : draft.carPrice > 0
        ? (draft.downPaymentValue / draft.carPrice) * 100
        : 0;
    return {
      ...draft,
      insurancePercent: dpPct >= 50 ? 0 : 3,
    };
  };

  const handleCarPriceChange = (newPrice: number) => {
    const cleanPrice = Math.max(0, Number.isFinite(newPrice) ? newPrice : 0);
    onChange(applyAutoInsurance({ ...offer, carPrice: cleanPrice }));
  };

  const handleDownPaymentModeChange = (mode: DownPaymentMode) => {
    if (mode === offer.downPaymentMode) return;
    let nextValue = offer.downPaymentValue;
    if (mode === 'amount') {
      nextValue = Math.round((offer.carPrice * offer.downPaymentValue) / 100);
    } else {
      nextValue =
        offer.carPrice > 0
          ? Number(((offer.downPaymentValue / offer.carPrice) * 100).toFixed(1))
          : 0;
    }
    onChange(
      applyAutoInsurance({
        ...offer,
        downPaymentMode: mode,
        downPaymentValue: nextValue,
      })
    );
  };

  const handleDownPaymentValueChange = (val: number) => {
    const cleanVal = Math.max(0, Number.isFinite(val) ? val : 0);
    onChange(applyAutoInsurance({ ...offer, downPaymentValue: cleanVal }));
  };

  const handleInterestTypeChange = (nextType: InterestType) => {
    if (nextType === offer.interestType) return;
    let nextRate = offer.annualRate;
    if (nextType === 'reducing' && offer.annualRate === 12) {
      nextRate = 21;
    } else if (nextType === 'flat' && offer.annualRate === 21) {
      nextRate = 12;
    }
    onChange({
      ...offer,
      interestType: nextType,
      annualRate: nextRate,
    });
  };

  const handleInsuranceChange = (val: number) => {
    const cleanVal = Math.max(0, Math.min(15, Number.isFinite(val) ? val : 0));
    onChange({
      ...offer,
      insurancePercent: cleanVal,
      insuranceManualOverride: true,
    });
  };

  const resetInsuranceAuto = () => {
    const autoPct = result.downPaymentPercent >= 50 ? 0 : 3;
    onChange({
      ...offer,
      insurancePercent: autoPct,
      insuranceManualOverride: false,
    });
  };

  const carPriceSliderPct =
    ((Math.min(MAX_CAR_PRICE, Math.max(MIN_CAR_PRICE, offer.carPrice)) - MIN_CAR_PRICE) /
      (MAX_CAR_PRICE - MIN_CAR_PRICE)) *
    100;

  const dpSliderMax = offer.downPaymentMode === 'percent' ? 90 : Math.max(offer.carPrice, 100000);
  const dpSliderStep = offer.downPaymentMode === 'percent' ? 1 : 5000;
  const dpSliderPct = dpSliderMax > 0 ? (Math.min(dpSliderMax, offer.downPaymentValue) / dpSliderMax) * 100 : 0;

  const rateSliderMax = 40;
  const rateSliderPct = (Math.min(rateSliderMax, offer.annualRate) / rateSliderMax) * 100;

  return (
    <section
      className={`rounded-xl bg-white dark:bg-slate-900 border transition-colors ${
        isWinner
          ? 'border-[#0f2942] dark:border-emerald-500/70'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      {/* Header & Editable Offer Name */}
      <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 min-w-0">
            {titlePrefix && <span>{titlePrefix}</span>}
            {isWinner && (
              <>
                {titlePrefix && <span aria-hidden="true">·</span>}
                <span className="text-[#0f2942] dark:text-emerald-400 font-semibold">
                  العرض الأوفر إجمالاً
                </span>
              </>
            )}
          </div>
          {onSaveOffer && (
            <button
              type="button"
              onClick={onSaveOffer}
              disabled={!result.isValid}
              className="text-xs font-semibold text-[#0f2942] dark:text-emerald-400 hover:underline disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              حفظ في السجل
            </button>
          )}
        </div>

        <label className="block">
          <span className="sr-only">اسم العرض</span>
          <input
            type="text"
            value={offer.label}
            onChange={(e) => onChange({ ...offer, label: e.target.value })}
            placeholder="مثال: قرض البنك الأهلي"
            className="w-full text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 bg-transparent border-b border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-[#0f2942] dark:focus:border-emerald-500 focus:outline-none pb-1 transition-colors"
          />
        </label>

        {/* Compact Comparison KPI Strip */}
        {compactSummary && result.isValid && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">القسط الشهري</p>
              <p className="text-lg font-extrabold text-[#0f2942] dark:text-emerald-400 tabular-nums mt-0.5">
                {formatEGP(result.monthlyInstallment)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">إجمالي الفوائد</p>
              <p className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                {formatEGP(result.totalInterest)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">إجمالي التكلفة</p>
              <p className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                {formatEGP(result.totalPayable)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Validation Alert */}
      {!result.isValid && result.validationError && (
        <div
          role="alert"
          className="mx-4 sm:mx-6 mt-4 sm:mt-5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{result.validationError}</span>
        </div>
      )}

      {/* Main Inputs Body */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* 1. Car Price */}
        <div>
          <div className="flex items-center justify-between gap-3 mb-2">
            <label
              htmlFor={`car-price-${titlePrefix || 'main'}`}
              className="text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              سعر السيارة
            </label>
            <div className="relative flex items-center">
              <input
                id={`car-price-${titlePrefix || 'main'}`}
                type="number"
                min={0}
                step={5000}
                value={offer.carPrice === 0 ? '' : offer.carPrice}
                onChange={(e) => handleCarPriceChange(Number(e.target.value))}
                className="w-36 sm:w-40 text-left pl-10 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-bold text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 dark:focus:ring-emerald-500/30 focus:border-[#0f2942] dark:focus:border-emerald-500"
              />
              <span className="absolute left-3 text-xs font-medium text-slate-500 dark:text-slate-400 pointer-events-none">
                ج.م
              </span>
            </div>
          </div>
          <input
            type="range"
            aria-label="شريط تحديد سعر السيارة"
            min={MIN_CAR_PRICE}
            max={MAX_CAR_PRICE}
            step={5000}
            value={Math.min(MAX_CAR_PRICE, Math.max(MIN_CAR_PRICE, offer.carPrice))}
            onChange={(e) => handleCarPriceChange(Number(e.target.value))}
            style={sliderBackground(carPriceSliderPct, theme)}
            className="w-full fintech-slider"
          />
          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1.5">
            <span>100,000 ج.م</span>
            <span>5,000,000 ج.م</span>
          </div>
        </div>

        {/* 2. Down Payment */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-2.5">
            <div className="flex items-center justify-between sm:justify-start gap-2">
              <label
                htmlFor={`down-payment-${titlePrefix || 'main'}`}
                className="text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                المقدم
              </label>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {offer.downPaymentMode === 'percent'
                  ? `(${formatEGP(result.downPaymentAmount)})`
                  : `(${formatPercent(result.downPaymentPercent, 1)})`}
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2">
              {/* Toggle % vs EGP */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownPaymentModeChange('percent')}
                  className={`px-2.5 py-1.5 sm:py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    offer.downPaymentMode === 'percent'
                      ? 'bg-white dark:bg-slate-900 text-[#0f2942] dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  نسبة %
                </button>
                <button
                  type="button"
                  onClick={() => handleDownPaymentModeChange('amount')}
                  className={`px-2.5 py-1.5 sm:py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    offer.downPaymentMode === 'amount'
                      ? 'bg-white dark:bg-slate-900 text-[#0f2942] dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  مبلغ ج.م
                </button>
              </div>

              <div className="relative flex items-center flex-1 sm:flex-none">
                <input
                  id={`down-payment-${titlePrefix || 'main'}`}
                  type="number"
                  min={0}
                  step={offer.downPaymentMode === 'percent' ? 1 : 5000}
                  value={offer.downPaymentValue === 0 ? '' : offer.downPaymentValue}
                  onChange={(e) => handleDownPaymentValueChange(Number(e.target.value))}
                  className="w-full sm:w-32 text-left pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-bold text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 dark:focus:ring-emerald-500/30 focus:border-[#0f2942] dark:focus:border-emerald-500"
                />
                <span className="absolute left-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 pointer-events-none">
                  {offer.downPaymentMode === 'percent' ? '%' : 'ج.م'}
                </span>
              </div>
            </div>
          </div>

          <input
            type="range"
            aria-label="شريط تحديد المقدم"
            min={0}
            max={dpSliderMax}
            step={dpSliderStep}
            value={Math.min(dpSliderMax, offer.downPaymentValue)}
            onChange={(e) => handleDownPaymentValueChange(Number(e.target.value))}
            style={sliderBackground(dpSliderPct, theme)}
            className="w-full fintech-slider"
          />
          <div className="flex flex-wrap justify-between gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1.5">
            <span>{offer.downPaymentMode === 'percent' ? '0%' : '0 ج.م'}</span>
            <span>مبلغ التمويل: {formatEGP(result.financedAmount)}</span>
          </div>
        </div>

        {/* 3. Loan Tenure */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              مدة التقسيط
            </span>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              {offer.years} {offer.years === 1 ? 'سنة' : offer.years === 2 ? 'سنتان' : 'سنوات'} ·{' '}
              {offer.years * 12} شهراً
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {TENURE_OPTIONS.map((yr) => {
              const active = offer.years === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onChange({ ...offer, years: yr })}
                  className={`py-2 text-sm font-bold rounded-lg border transition-colors tabular-nums cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0f2942] dark:bg-emerald-500 text-white dark:text-slate-950 border-[#0f2942] dark:border-emerald-500'
                      : 'bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Interest Type & Rate */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              نوع ونسبة الفائدة السنوية
            </span>
            {onOpenInterestGuide && (
              <button
                type="button"
                onClick={onOpenInterestGuide}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2942] dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer py-0.5"
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>ما الفرق بينهما؟</span>
              </button>
            )}
          </div>

          {/* Segmented Interest Type */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 mb-3.5">
            <button
              type="button"
              onClick={() => handleInterestTypeChange('reducing')}
              className={`py-2 px-2 sm:px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors text-center leading-snug cursor-pointer ${
                offer.interestType === 'reducing'
                  ? 'bg-white dark:bg-slate-900 text-[#0f2942] dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              فائدة متناقصة <span className="hidden min-[380px]:inline">(البنوك)</span>
            </button>
            <button
              type="button"
              onClick={() => handleInterestTypeChange('flat')}
              className={`py-2 px-2 sm:px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors text-center leading-snug cursor-pointer ${
                offer.interestType === 'flat'
                  ? 'bg-white dark:bg-slate-900 text-[#0f2942] dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              فائدة ثابتة <span className="hidden min-[380px]:inline">(المعارض)</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 mb-2">
            <label
              htmlFor={`rate-${titlePrefix || 'main'}`}
              className="text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              معدل الفائدة السنوي
            </label>
            <div className="relative flex items-center">
              <input
                id={`rate-${titlePrefix || 'main'}`}
                type="number"
                min={0}
                max={60}
                step={0.25}
                value={offer.annualRate === 0 ? '' : offer.annualRate}
                onChange={(e) =>
                  onChange({
                    ...offer,
                    annualRate: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                  })
                }
                className="w-28 text-left pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-bold text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 dark:focus:ring-emerald-500/30 focus:border-[#0f2942] dark:focus:border-emerald-500"
              />
              <span className="absolute left-3 text-xs font-medium text-slate-500 dark:text-slate-400 pointer-events-none">
                %
              </span>
            </div>
          </div>

          <input
            type="range"
            aria-label="شريط تحديد نسبة الفائدة السنوية"
            min={0}
            max={rateSliderMax}
            step={0.25}
            value={Math.min(rateSliderMax, offer.annualRate)}
            onChange={(e) => onChange({ ...offer, annualRate: Number(e.target.value) })}
            style={sliderBackground(rateSliderPct, theme)}
            className="w-full fintech-slider"
          />

          {/* Market Rate Benchmark Warning */}
          {marketRateAlert && (
            <div
              role="status"
              className="mt-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed"
            >
              <AlertTriangle
                className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1.5 min-w-0">
                <p>{marketRateAlert.message}</p>
                {marketRateAlert.suggestSwitchToReducing && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...offer, interestType: 'reducing' })}
                    className="inline-flex items-center font-bold text-amber-950 dark:text-amber-300 underline underline-offset-2 hover:opacity-80 cursor-pointer"
                  >
                    التحويل إلى فائدة متناقصة بنفس النسبة ({offer.annualRate}%)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Live Equivalent Rate Converter */}
          {result.isValid && (
            <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-700 dark:text-slate-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
              <span className="text-slate-500 dark:text-slate-400">المعدل المكافئ الفعلي:</span>
              <span className="font-bold text-[#0f2942] dark:text-emerald-400 tabular-nums leading-relaxed">
                {offer.interestType === 'flat'
                  ? `${formatPercent(offer.annualRate, 2)} ثابتة تعادل تقريباً ~${formatPercent(
                      result.equivalentRate,
                      1
                    )} متناقصة`
                  : `${formatPercent(offer.annualRate, 2)} متناقصة تعادل تقريباً ~${formatPercent(
                      result.equivalentRate,
                      1
                    )} ثابتة`}
              </span>
            </div>
          )}
        </div>

        {/* 5. Additional Costs Accordion */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setCostsOpen((prev) => !prev)}
            aria-expanded={costsOpen}
            className="w-full flex items-center justify-between gap-2 py-2 text-right text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-[#0f2942] dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3 min-w-0">
              <span>المصاريف الإضافية والتأمين</span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 sm:mt-0">
                إدارية {formatPercent(offer.adminFeePercent, 1)} · تأمين{' '}
                {formatPercent(effectiveInsurance, 1)}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${
                costsOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {costsOpen && (
            <div className="pt-4 pb-1 space-y-4">
              {/* Admin Fees */}
              <div>
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <div>
                    <label
                      htmlFor={`admin-fee-${titlePrefix || 'main'}`}
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      المصاريف الإدارية (% من مبلغ التمويل)
                    </label>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      تُدفع مقدماً: {formatEGP(result.adminFees)}
                    </p>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id={`admin-fee-${titlePrefix || 'main'}`}
                      type="number"
                      min={0}
                      max={10}
                      step={0.25}
                      value={offer.adminFeePercent}
                      onChange={(e) =>
                        onChange({
                          ...offer,
                          adminFeePercent: Math.max(0, Math.min(10, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-24 text-left pl-7 pr-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-bold text-sm tabular-nums focus:outline-none focus:border-[#0f2942] dark:focus:border-emerald-500"
                    />
                    <span className="absolute left-2.5 text-xs text-slate-500 dark:text-slate-400 pointer-events-none">
                      %
                    </span>
                  </div>
                </div>
              </div>

              {/* Annual Insurance */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <div>
                    <label
                      htmlFor={`insurance-${titlePrefix || 'main'}`}
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      التأمين السنوي (% من سعر السيارة)
                    </label>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      سنوياً: {formatEGP(result.annualInsurance)} · إجمالي المدة:{' '}
                      {formatEGP(result.totalInsurance)}
                    </p>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id={`insurance-${titlePrefix || 'main'}`}
                      type="number"
                      min={0}
                      max={15}
                      step={0.25}
                      value={effectiveInsurance}
                      onChange={(e) => handleInsuranceChange(Number(e.target.value))}
                      className="w-24 text-left pl-7 pr-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-bold text-sm tabular-nums focus:outline-none focus:border-[#0f2942] dark:focus:border-emerald-500"
                    />
                    <span className="absolute left-2.5 text-xs text-slate-500 dark:text-slate-400 pointer-events-none">
                      %
                    </span>
                  </div>
                </div>

                {result.downPaymentPercent >= 50 && (
                  <p className="text-xs text-[#0f2942] dark:text-emerald-400 mt-1">
                    ملاحظة: يُعفى غالباً عند مقدم 50% فأكثر (يمكنك التعديل يدوياً إذا اشترط البنك التأمين).
                  </p>
                )}

                {offer.insuranceManualOverride && (
                  <button
                    type="button"
                    onClick={resetInsuranceAuto}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#0f2942] dark:hover:text-emerald-400 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>استعادة الحساب التلقائي للتأمين</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
