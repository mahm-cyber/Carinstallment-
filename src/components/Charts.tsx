import React, { useEffect, useRef, useState } from 'react';
import {
  Chart,
  DoughnutController,
  BarController,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js';
import type { LoanCalculationResult, LoanOffer, ThemeMode } from '../types';
import { formatEGP, formatNumber, formatPercent } from '../utils/finance';

Chart.register(
  DoughnutController,
  BarController,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

interface CostBreakdownDonutProps {
  result: LoanCalculationResult;
  theme: ThemeMode;
}

export const CostBreakdownDonut: React.FC<CostBreakdownDonutProps> = ({ result, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'doughnut'> | null>(null);

  const principal = Math.max(0, Math.round(result.financedAmount));
  const interest = Math.max(0, Math.round(result.totalInterest));
  const feesAndInsurance = Math.max(0, Math.round(result.totalFeesAndInsurance));
  const totalLoanComponents = principal + interest + feesAndInsurance;

  const palette =
    theme === 'dark'
      ? {
          principal: '#10b981', // Emerald 500
          interest: '#f59e0b', // Amber 500
          fees: '#38bdf8', // Sky 400
          border: '#0f172a', // Slate 900
          tooltipBg: '#1e293b',
          tooltipText: '#f8fafc',
          tooltipBorder: '#334155',
        }
      : {
          principal: '#0f2942', // Deep Navy
          interest: '#d97706', // Amber 600
          fees: '#2563eb', // Blue 600
          border: '#ffffff',
          tooltipBg: '#0f172a',
          tooltipText: '#f8fafc',
          tooltipBorder: '#1e293b',
        };

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['أصل التمويل', 'إجمالي الفوائد', 'المصاريف والتأمين'],
        datasets: [
          {
            data: [principal, interest, feesAndInsurance],
            backgroundColor: [palette.principal, palette.interest, palette.fees],
            borderColor: palette.border,
            borderWidth: 3,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            rtl: true,
            backgroundColor: palette.tooltipBg,
            titleColor: palette.tooltipText,
            bodyColor: palette.tooltipText,
            borderColor: palette.tooltipBorder,
            borderWidth: 1,
            padding: 12,
            titleFont: { family: 'Cairo', size: 13, weight: 'bold' },
            bodyFont: { family: 'Cairo', size: 13 },
            callbacks: {
              label: (context) => {
                const value = Number(context.raw) || 0;
                const share =
                  totalLoanComponents > 0 ? ((value / totalLoanComponents) * 100).toFixed(1) : '0';
                return ` ${formatEGP(value)} (${share}%)`;
              },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [
    principal,
    interest,
    feesAndInsurance,
    totalLoanComponents,
    theme,
    palette.principal,
    palette.interest,
    palette.fees,
    palette.border,
    palette.tooltipBg,
    palette.tooltipText,
    palette.tooltipBorder,
  ]);

  const legendItems = [
    {
      label: 'أصل مبلغ التمويل',
      value: principal,
      color: palette.principal,
      share: totalLoanComponents > 0 ? (principal / totalLoanComponents) * 100 : 0,
    },
    {
      label: 'إجمالي الفوائد',
      value: interest,
      color: palette.interest,
      share: totalLoanComponents > 0 ? (interest / totalLoanComponents) * 100 : 0,
    },
    {
      label: 'المصاريف الإدارية والتأمين',
      value: feesAndInsurance,
      color: palette.fees,
      share: totalLoanComponents > 0 ? (feesAndInsurance / totalLoanComponents) * 100 : 0,
    },
  ];

  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          توزيع تكلفة التمويل
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          الأصل · الفوائد · المصاريف والتأمين
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-6 items-center">
        <div className="sm:col-span-5 relative h-48 sm:h-52 flex items-center justify-center">
          <canvas ref={canvasRef} aria-label="رسم بياني لتوزيع تكلفة التمويل" />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              إجمالي التمويل والتكاليف
            </span>
            <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
              {formatNumber(totalLoanComponents)}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">ج.م</span>
          </div>
        </div>

        <div className="sm:col-span-7 space-y-2.5 sm:space-y-3.5">
          {legendItems.map((item) => (
            <div
              key={item.label}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                  {item.label}
                </span>
              </div>
              <div className="text-left shrink-0 tabular-nums">
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatEGP(item.value)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 mr-1.5">
                  ({formatPercent(item.share, 1)})
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface ComparisonGroupedBarProps {
  offerA: LoanOffer;
  resultA: LoanCalculationResult;
  offerB: LoanOffer;
  resultB: LoanCalculationResult;
  theme: ThemeMode;
}

type CompareChartView = 'all' | 'monthly';

export const ComparisonGroupedBar: React.FC<ComparisonGroupedBarProps> = ({
  offerA,
  resultA,
  offerB,
  resultB,
  theme,
}) => {
  const [chartView, setChartView] = useState<CompareChartView>('all');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'bar'> | null>(null);

  const labelA = offerA.label.trim() || 'العرض الأول';
  const labelB = offerB.label.trim() || 'العرض الثاني';

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const isDark = theme === 'dark';
    const colorA = isDark ? '#10b981' : '#0f2942';
    const colorB = isDark ? '#38bdf8' : '#2563eb';
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
    const tooltipBg = isDark ? '#1e293b' : '#0f172a';
    const tooltipBorder = isDark ? '#334155' : '#1e293b';

    const labels =
      chartView === 'all'
        ? ['القسط الشهري', 'إجمالي الفوائد', 'إجمالي التكلفة النهائية']
        : ['القسط الشهري', 'إجمالي الأقساط السنوية'];

    const dataA =
      chartView === 'all'
        ? [
            Math.round(resultA.monthlyInstallment),
            Math.round(resultA.totalInterest),
            Math.round(resultA.totalPayable),
          ]
        : [Math.round(resultA.monthlyInstallment), Math.round(resultA.monthlyInstallment * 12)];

    const dataB =
      chartView === 'all'
        ? [
            Math.round(resultB.monthlyInstallment),
            Math.round(resultB.totalInterest),
            Math.round(resultB.totalPayable),
          ]
        : [Math.round(resultB.monthlyInstallment), Math.round(resultB.monthlyInstallment * 12)];

    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: labelA,
            data: dataA,
            backgroundColor: colorA,
            borderRadius: 6,
            maxBarThickness: 48,
            minBarLength: 8,
          },
          {
            label: labelB,
            data: dataB,
            backgroundColor: colorB,
            borderRadius: 6,
            maxBarThickness: 48,
            minBarLength: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'top',
            rtl: true,
            labels: {
              color: textColor,
              font: { family: 'Cairo', size: 13, weight: 'bold' },
              padding: 16,
              usePointStyle: true,
              pointStyle: 'rectRounded',
            },
          },
          tooltip: {
            rtl: true,
            backgroundColor: tooltipBg,
            titleColor: '#f8fafc',
            bodyColor: '#f8fafc',
            borderColor: tooltipBorder,
            borderWidth: 1,
            padding: 12,
            titleFont: { family: 'Cairo', size: 13, weight: 'bold' },
            bodyFont: { family: 'Cairo', size: 13 },
            callbacks: {
              label: (context) => {
                const value = Number(context.raw) || 0;
                return ` ${context.dataset.label}: ${formatEGP(value)}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: textColor,
              font: { family: 'Cairo', size: 12, weight: 'bold' },
            },
          },
          y: {
            beginAtZero: true,
            grid: {
              color: gridColor,
            },
            ticks: {
              color: textColor,
              font: { family: 'Cairo', size: 11 },
              callback: (value) => {
                const num = Number(value);
                if (num >= 1000000) return `${(num / 1000000).toFixed(1)}م`;
                if (num >= 1000) return `${Math.round(num / 1000)} ألف`;
                return formatNumber(num);
              },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [
    chartView,
    labelA,
    labelB,
    resultA.monthlyInstallment,
    resultA.totalInterest,
    resultA.totalPayable,
    resultB.monthlyInstallment,
    resultB.totalInterest,
    resultB.totalPayable,
    theme,
  ]);

  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            مقارنة الأرقام بيانياً
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            مقارنة مباشرة بين العرض الأول والعرض الثاني بالجنيه المصري
          </p>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setChartView('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartView === 'all'
                ? 'bg-white dark:bg-slate-900 text-[#0f2942] dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            المقارنة الشاملة
          </button>
          <button
            type="button"
            onClick={() => setChartView('monthly')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartView === 'monthly'
                ? 'bg-white dark:bg-slate-900 text-[#0f2942] dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            تركيز على القسط الشهري
          </button>
        </div>
      </div>

      <div className="h-64 sm:h-80 w-full">
        <canvas ref={canvasRef} aria-label="رسم بياني للمقارنة بين العرض الأول والعرض الثاني" />
      </div>
    </div>
  );
};
