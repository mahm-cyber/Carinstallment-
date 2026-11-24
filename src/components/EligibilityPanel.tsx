import React from 'react';
import { CheckCircle2, AlertCircle, Wallet } from 'lucide-react';
import type { LoanCalculationResult, UserFinancialProfile } from '../types';
import { formatEGP, formatPercent } from '../utils/finance';

interface OfferEligibilityTarget {
  name: string;
  result: LoanCalculationResult;
}

interface EligibilityPanelProps {
  profile: UserFinancialProfile;
  onChange: (next: UserFinancialProfile) => void;
  targets: OfferEligibilityTarget[];
}

export const EligibilityPanel: React.FC<EligibilityPanelProps> = ({
  profile,
  onChange,
  targets,
}) => {
  const income = Math.max(0, Number(profile.monthlyIncome) || 0);
  const obligations = Math.max(0, Number(profile.existingObligations) || 0);
  const maxAllowedTotal = income * 0.5;
  const availableForCar = Math.max(0, maxAllowedTotal - obligations);

  const handleIncomeChange = (val: string) => {
    const parsed = val === '' ? 0 : Math.max(0, Number(val) || 0);
    onChange({ ...profile, monthlyIncome: parsed });
  };

  const handleObligationsChange = (val: string) => {
    const parsed = val === '' ? 0 : Math.max(0, Number(val) || 0);
    onChange({ ...profile, existingObligations: parsed });
  };

  return (
    <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            حساب الملاءة المالية والتزاماتك الحالية
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            أدخل دخلك الشهري وأقساطك أو ديونك الحالية للتحقق من قاعدة البنك المركزي (50% من الدخل)
          </p>
        </div>
      </div>

      {/* Inputs: Current Income & Current Debts/Obligations */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="user-monthly-income"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            صافي الدخل الشهري الحالي
          </label>
          <div className="relative flex items-center">
            <input
              id="user-monthly-income"
              type="number"
              min={0}
              step={500}
              placeholder="مثال: 25000"
              value={profile.monthlyIncome === 0 ? '' : profile.monthlyIncome}
              onChange={(e) => handleIncomeChange(e.target.value)}
              className="w-full text-left pl-11 pr-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-bold text-sm tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 dark:focus:ring-emerald-500/30 focus:border-[#0f2942] dark:focus:border-emerald-500"
            />
            <span className="absolute left-3 text-xs font-medium text-slate-500 dark:text-slate-400 pointer-events-none">
              ج.م
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="user-existing-obligations"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            الديون والأقساط والالتزامات الشهرية الحالية
          </label>
          <div className="relative flex items-center">
            <input
              id="user-existing-obligations"
              type="number"
              min={0}
              step={500}
              placeholder="قروض، بطاقات ائتمان، جمعيات..."
              value={profile.existingObligations === 0 ? '' : profile.existingObligations}
              onChange={(e) => handleObligationsChange(e.target.value)}
              className="w-full text-left pl-11 pr-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-bold text-sm tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[#0f2942]/20 dark:focus:ring-emerald-500/30 focus:border-[#0f2942] dark:focus:border-emerald-500"
            />
            <span className="absolute left-3 text-xs font-medium text-slate-500 dark:text-slate-400 pointer-events-none">
              ج.م
            </span>
          </div>
        </div>
      </div>

      {/* Results per offer target */}
      <div
        className={`grid grid-cols-1 ${
          targets.length > 1 ? 'md:grid-cols-2' : ''
        } gap-4 pt-1`}
      >
        {targets.map((target) => {
          if (!target.result.isValid) return null;

          const carInstallment = target.result.monthlyInstallment;
          const totalObligationsWithCar = obligations + carInstallment;
          const requiredIncomeWithDebts = totalObligationsWithCar * 2;

          if (income <= 0) {
            return (
              <div
                key={target.name}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {targets.length > 1 ? target.name : 'الحد الأدنى للدخل المطلوب'}
                  </span>
                  <Wallet className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatEGP(requiredIncomeWithDebts)}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400 mr-1.5">
                    شهرياً
                  </span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed tabular-nums">
                  {obligations > 0
                    ? `باحتساب التزاماتك الحالية (${formatEGP(obligations)}) + قسط السيارة (${formatEGP(carInstallment)}) وفقاً لقاعدة 50%.`
                    : `أدخل صافي دخلك الشهري أعلاه لمعرفة نسبة الاستقطاع والمتبقي من راتبك بعد القسط.`}
                </p>
              </div>
            );
          }

          const existingSharePct = Math.min(100, (obligations / income) * 100);
          const carSharePct = Math.min(100 - existingSharePct, (carInstallment / income) * 100);
          const totalDbrPct = (totalObligationsWithCar / income) * 100;
          const isEligible = totalDbrPct <= 50.001;
          const remainingIncome = income - totalObligationsWithCar;
          const deficitAmount = Math.max(0, totalObligationsWithCar - maxAllowedTotal);

          return (
            <div
              key={target.name}
              className={`p-4 rounded-xl border space-y-3 ${
                isEligible
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-red-50/60 dark:bg-red-950/25 border-red-200 dark:border-red-900/60'
              }`}
            >
              {/* Status Line */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  {isEligible ? (
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    {targets.length > 1 && (
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                        {target.name}
                      </p>
                    )}
                    <p
                      className={`text-xs sm:text-sm font-bold ${
                        isEligible
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-red-700 dark:text-red-300'
                      }`}
                    >
                      {isEligible
                        ? 'مناسب ومطابق لقاعدة البنك المركزي (≤ 50%)'
                        : 'يتجاوز الحد الأقصى للبنك المركزي (50%)'}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-extrabold tabular-nums shrink-0 ${
                    isEligible
                      ? 'text-emerald-800 dark:text-emerald-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {formatPercent(totalDbrPct, 1)}
                </span>
              </div>

              {/* DBR Visual Meter with 50% Marker */}
              <div className="space-y-1.5">
                <div className="relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                  {existingSharePct > 0 && (
                    <div
                      style={{ width: `${existingSharePct}%` }}
                      className="h-full bg-slate-500 dark:bg-slate-400 transition-all duration-200"
                      title={`الالتزامات الحالية: ${formatEGP(obligations)}`}
                    />
                  )}
                  <div
                    style={{ width: `${carSharePct}%` }}
                    className={`h-full transition-all duration-200 ${
                      isEligible
                        ? 'bg-[#0f2942] dark:bg-emerald-500'
                        : 'bg-red-600 dark:bg-red-500'
                    }`}
                    title={`قسط السيارة: ${formatEGP(carInstallment)}`}
                  />
                  {/* 50% CBE Threshold Line */}
                  <div
                    className="absolute top-0 bottom-0 right-1/2 w-0.5 bg-slate-900/70 dark:bg-white/80"
                    title="الحد الأقصى للبنك المركزي 50%"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                  <span>إجمالي الالتزامات: {formatEGP(totalObligationsWithCar)}</span>
                  <span>الحد المسموح (50%): {formatEGP(maxAllowedTotal)}</span>
                </div>
              </div>

              {/* Actionable Breakdown */}
              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80 grid grid-cols-2 gap-3 text-xs tabular-nums">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">
                    المتبقي من دخلك شهرياً
                  </span>
                  <span
                    className={`font-bold text-sm ${
                      remainingIncome >= 0
                        ? 'text-slate-900 dark:text-slate-100'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatEGP(remainingIncome)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">
                    أقصى قسط سيارة مسموح لك
                  </span>
                  <span className="font-bold text-sm text-[#0f2942] dark:text-emerald-400">
                    {formatEGP(availableForCar)}
                  </span>
                </div>
              </div>

              {!isEligible && (
                <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed tabular-nums">
                  قسط السيارة والالتزامات الحالية يتجاوزان حد الـ 50% بمقدار{' '}
                  <strong>{formatEGP(deficitAmount)}</strong> شهرياً. جرب زيادة المقدم أو إطالة
                  مدة التقسيط لتقليل القسط إلى {formatEGP(availableForCar)} أو أقل.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
