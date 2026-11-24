import React, { useState } from 'react';
import { X, Trash2, RotateCcw, Clock } from 'lucide-react';
import type { AppMode, SavedCalculation } from '../types';
import { formatEGP, formatPercent } from '../utils/finance';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: SavedCalculation[];
  mode: AppMode;
  onLoad: (item: SavedCalculation, target?: 'A' | 'B') => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function formatArabicTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  items,
  mode,
  onLoad,
  onDelete,
  onClearAll,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="سجل الحسابات المحفوظة"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel (anchored to left edge in RTL via justify-end) */}
      <aside className="relative z-10 w-[92vw] sm:w-full max-w-md bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              سجل الحسابات المحفوظة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {items.length === 0 ? 'لا توجد حسابات محفوظة' : `${items.length} حسبة محفوظة محلياً`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق السجل"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Clock className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                السجل فارغ حالياً
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                اضغط على زر «حفظ هذه الحسبة» للاحتفاظ بعروض البنوك والمعارض والرجوع إليها في أي وقت.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {item.offer.label || 'عرض تقسيط'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {formatArabicTimestamp(item.savedAt)}
                    </p>
                  </div>
                  <div className="text-left shrink-0 tabular-nums">
                    <p className="text-sm font-extrabold text-[#0f2942] dark:text-emerald-400">
                      {formatEGP(item.monthlyInstallment)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">شهرياً</p>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                  <span>السعر: {formatEGP(item.offer.carPrice)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    المقدم: {formatEGP(item.downPaymentAmount)} (
                    {formatPercent(item.downPaymentPercent, 0)})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.offer.years} سنوات</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {item.offer.annualRate}%{' '}
                    {item.offer.interestType === 'reducing' ? 'متناقصة' : 'ثابتة'}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {mode === 'single' ? (
                      <button
                        type="button"
                        onClick={() => onLoad(item, 'A')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>استعادة</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onLoad(item, 'A')}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          تحميل للأول
                        </button>
                        <button
                          type="button"
                          onClick={() => onLoad(item, 'B')}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          تحميل للثاني
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label="حذف هذه الحسبة"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Clear All */}
        {items.length > 0 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
            {confirmClear ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                  تأكيد مسح السجل بالكامل؟
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                  >
                    نعم، امسح
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full py-2 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
              >
                مسح سجل الحسابات بالكامل
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
