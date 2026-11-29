import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Suppress button if already running in standalone installed mode
  if (isInstalled) {
    return null;
  }

  // Native Chromium / Android / Desktop install prompt
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="sm:hidden">تثبيت</span>
        <span className="hidden sm:inline">تثبيت التطبيق</span>
      </button>
    );
  }

  // iOS Safari guided installation modal
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">تثبيت</span>
          <span className="hidden sm:inline">تثبيت على آيفون</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
              onClick={() => setShowIOSGuide(false)}
            />
            <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="ios-install-title"
                  className="text-base font-extrabold text-slate-900 dark:text-slate-100"
                >
                  تثبيت التطبيق على آيفون وآيباد
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Share
                    className="w-4 h-4 text-[#0f2942] dark:text-emerald-400 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span>
                    اضغط على زر <strong>المشاركة (Share)</strong> في شريط متصفح Safari بالأسفل.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PlusSquare
                    className="w-4 h-4 text-[#0f2942] dark:text-emerald-400 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span>
                    مرّر للأسفل واضغط على <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-lg text-sm font-bold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors cursor-pointer"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
