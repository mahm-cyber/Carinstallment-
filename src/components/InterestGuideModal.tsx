import React, { useEffect } from 'react';
import { X, TrendingDown, Minus, Scale, CheckCircle2 } from 'lucide-react';

interface InterestGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InterestGuideModal: React.FC<InterestGuideModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interest-guide-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Modal Surface */}
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="interest-guide-title"
              className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100"
            >
              الفرق بين الفائدة المتناقصة والثابتة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              دليل مبسط لمساعدتك في اختيار عرض التمويل الأنسب لك في مصر
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-5 text-sm">
          {/* Side-by-side simple cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Reducing Interest */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
              <div className="flex items-center gap-2 text-[#0f2942] dark:text-emerald-400">
                <TrendingDown className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h3 className="font-bold text-slate-900 dark:text-slate-100">
                  الفائدة المتناقصة (البنوك)
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                تُحسب الفائدة فقط على <strong>المبلغ المتبقي من القرض</strong> وليس على كامل المبلغ
                الأصلي. مع كل قسط تسدده يقل أصل الدين، وبالتالي تقل الفائدة الشهرية تدريجياً.
              </p>
              <ul className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-400">
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0f2942] dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>الأكثر شيوعاً في قروض السيارات بالبنوك المصرية.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0f2942] dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>أفضل إذا كنت تنوي <strong>السداد المعجل</strong> لاحقاً لأنك تدفع فائدة على المتبقي فقط.</span>
                </li>
              </ul>
            </div>

            {/* Flat Interest */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <Minus className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h3 className="font-bold text-slate-900 dark:text-slate-100">
                  الفائدة الثابتة (المعارض والشركات)
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                تُحسب الفائدة كنسبة ثابتة على <strong>كامل مبلغ التمويل الأصلي</strong> طوال سنوات
                التقسيط بالكامل، ولا تتأثر بما قمت بسداده من أقساط.
              </p>
              <ul className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-400">
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>شائعة في تقسيط المعارض وشركات التمويل الاستهلاكي.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>رقمها المعلن يبدو صغيراً لكن تكلفتها الحقيقية تقارب ضعف الرقم تقريباً.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Golden Rule & Numeric Example */}
          <div className="p-4 rounded-xl bg-[#0f2942]/5 dark:bg-emerald-500/10 border border-[#0f2942]/15 dark:border-emerald-500/25 space-y-2">
            <div className="flex items-center gap-2 text-[#0f2942] dark:text-emerald-400 font-bold text-sm">
              <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>القاعدة الذهبية قبل المقارنة (مثال رقمي بسيط)</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed tabular-nums">
              لا تنخدع بالرقم الأصغر! عرض بفائدة <strong>12% ثابتة</strong> لمدة 3 سنوات على مبلغ
              تمويل 150,000 ج.م يعادل تقريباً <strong>21.2% فائدة متناقصة</strong> — أي أن القسط
              الشهري وإجمالي الفوائد متقاربان جداً بين العرضين.
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              استخدم مؤشر <strong>«المعدل المكافئ الفعلي»</strong> أو وضع <strong>«مقارنة عرضين»</strong>{' '}
              في الحاسبة لمقارنة أي عرض بنك بعرض معرض بدقة كاملة.
            </p>
          </div>

          {/* Quick Market Reference */}
          <div className="pt-1 text-xs text-slate-600 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 tabular-nums">
            <span>متوسط السوق الاسترشادي في مصر:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              البنوك: 21% – 27% متناقصة · المعارض: 11% – 16% ثابتة
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 sm:py-2 rounded-lg text-sm font-bold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors cursor-pointer"
          >
            فهمت، العودة للحاسبة
          </button>
        </div>
      </div>
    </div>
  );
};
