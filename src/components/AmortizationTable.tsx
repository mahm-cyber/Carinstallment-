import React, { useState } from 'react';
import { ChevronDown, Copy, Check } from 'lucide-react';
import type { LoanCalculationResult } from '../types';
import { formatEGP } from '../utils/finance';

interface AmortizationTableProps {
  result: LoanCalculationResult;
  onCopySummary: () => void;
  copied: boolean;
}

export const AmortizationTable: React.FC<AmortizationTableProps> = ({
  result,
  onCopySummary,
  copied,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [granularity, setGranularity] = useState<'yearly' | 'monthly'>('yearly');

  const rows = granularity === 'yearly' ? result.yearlySchedule : result.monthlySchedule;

  return (
    <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex items-center gap-2.5 text-right cursor-pointer group"
        >
          <ChevronDown
            className={`w-5 h-5 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-[#0f2942] dark:group-hover:text-emerald-400 transition-colors">
              جدول السداد التفصيلي
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {result.yearlySchedule.length} سنوات · {result.months} قسطاً شهرياً
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          {isOpen && (
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => setGranularity('yearly')}
                className={`px-3 py-1.5 sm:py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  granularity === 'yearly'
                    ? 'bg-white dark:bg-slate-900 text-[#0f2942] dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                سنوي
              </button>
              <button
                type="button"
                onClick={() => setGranularity('monthly')}
                className={`px-3 py-1.5 sm:py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  granularity === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-[#0f2942] dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                شهري
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onCopySummary}
            disabled={!result.isValid}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>نسخ ملخص الحسبة</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800">
          {!result.isValid || rows.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              أدخل بيانات تمويل صحيحة لعرض جدول السداد.
            </div>
          ) : (
            <>
              <div className="px-4 py-1.5 bg-slate-50/80 dark:bg-slate-800/40 text-[11px] text-slate-500 dark:text-slate-400 sm:hidden border-b border-slate-100 dark:border-slate-800">
                اسحب الجدول أفقياً لعرض كافة التفاصيل
              </div>
              <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/95 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 z-10">
                    <tr>
                      <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-right font-semibold whitespace-nowrap">
                        {granularity === 'yearly' ? 'السنة' : 'الشهر'}
                      </th>
                      <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-semibold whitespace-nowrap">
                        {granularity === 'yearly' ? 'إجمالي الأقساط' : 'القسط الشهري'}
                      </th>
                      <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-semibold whitespace-nowrap">
                        أصل الدين
                      </th>
                      <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-semibold whitespace-nowrap">
                        الفائدة
                      </th>
                      <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-semibold whitespace-nowrap">
                        المتبقي
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 tabular-nums">
                    {rows.map((row) => (
                      <tr
                        key={row.period}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 sm:px-4 text-right font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {row.label}
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 text-left font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {formatEGP(row.payment)}
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 text-left text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatEGP(row.principal)}
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 text-left text-amber-700 dark:text-amber-400 whitespace-nowrap">
                          {formatEGP(row.interest)}
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 text-left font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatEGP(row.remainingBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};
