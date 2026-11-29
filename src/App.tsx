import { useEffect, useMemo, useState } from 'react';
import {
  Sun,
  Moon,
  History,
  BookmarkPlus,
  Copy,
  Check,
  ArrowLeftRight,
  CopyPlus,
  Trophy,
  RotateCcw,
} from 'lucide-react';
import type {
  AppMode,
  LoanOffer,
  SavedCalculation,
  ThemeMode,
  UserFinancialProfile,
} from './types';
import {
  DEFAULT_OFFER_A,
  DEFAULT_OFFER_B,
  buildComparisonWhatsAppSummary,
  buildWhatsAppSummary,
  calculateLoan,
  formatEGP,
  formatPercent,
} from './utils/finance';
import { OfferInputCard } from './components/OfferInputCard';
import { ComparisonGroupedBar, CostBreakdownDonut } from './components/Charts';
import { AmortizationTable } from './components/AmortizationTable';
import { HistoryDrawer } from './components/HistoryDrawer';
import { InterestGuideModal } from './components/InterestGuideModal';
import { EligibilityPanel } from './components/EligibilityPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const THEME_STORAGE_KEY = 'eg_auto_loan_theme';
const STATE_STORAGE_KEY = 'eg_auto_loan_state_v1';
const HISTORY_STORAGE_KEY = 'eg_auto_loan_history_v1';

const DEFAULT_FINANCIAL_PROFILE: UserFinancialProfile = {
  monthlyIncome: 0,
  existingObligations: 0,
};

interface PersistedState {
  mode: AppMode;
  offerA: LoanOffer;
  offerB: LoanOffer;
  financialProfile: UserFinancialProfile;
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        mode: parsed.mode === 'compare' ? 'compare' : 'single',
        offerA: { ...DEFAULT_OFFER_A, ...(parsed.offerA || {}) },
        offerB: { ...DEFAULT_OFFER_B, ...(parsed.offerB || {}) },
        financialProfile: {
          ...DEFAULT_FINANCIAL_PROFILE,
          ...(parsed.financialProfile || {}),
        },
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    mode: 'single',
    offerA: DEFAULT_OFFER_A,
    offerB: DEFAULT_OFFER_B,
    financialProfile: DEFAULT_FINANCIAL_PROFILE,
  };
}

function loadInitialHistory(): SavedCalculation[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as SavedCalculation[];
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [mode, setMode] = useState<AppMode>(initial.mode);
  const [offerA, setOfferA] = useState<LoanOffer>(initial.offerA);
  const [offerB, setOfferB] = useState<LoanOffer>(initial.offerB);
  const [financialProfile, setFinancialProfile] = useState<UserFinancialProfile>(
    initial.financialProfile
  );
  const [history, setHistory] = useState<SavedCalculation[]>(loadInitialHistory);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [interestGuideOpen, setInterestGuideOpen] = useState(false);
  const [copiedSingle, setCopiedSingle] = useState(false);
  const [copiedCompare, setCopiedCompare] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Sync theme class on <html>, browser theme-color meta, and save preference to localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#0f172a' : '#0f2942');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Auto-save active state to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = { mode, offerA, offerB, financialProfile };
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [mode, offerA, offerB, financialProfile]);

  // Auto-save history list to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  // Auto-hide toast
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const resultA = useMemo(() => calculateLoan(offerA), [offerA]);
  const resultB = useMemo(() => calculateLoan(offerB), [offerB]);

  const showToast = (msg: string) => setToast(msg);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSaveOffer = (targetOffer: LoanOffer) => {
    const res = calculateLoan(targetOffer);
    if (!res.isValid) {
      showToast('تعذر الحفظ: يرجى تصحيح بيانات العرض أولاً');
      return;
    }
    const entry: SavedCalculation = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      offer: { ...targetOffer },
      monthlyInstallment: res.monthlyInstallment,
      totalPayable: res.totalPayable,
      downPaymentAmount: res.downPaymentAmount,
      downPaymentPercent: res.downPaymentPercent,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 40));
    showToast(`تم حفظ «${targetOffer.label || 'عرض التقسيط'}» في السجل`);
  };

  const handleLoadHistory = (item: SavedCalculation, target: 'A' | 'B' = 'A') => {
    if (target === 'B' && mode === 'compare') {
      setOfferB({ ...item.offer });
      showToast(`تم تحميل البيانات في العرض الثاني`);
    } else {
      setOfferA({ ...item.offer });
      showToast(`تم استعادة بيانات «${item.offer.label || 'العرض'}»`);
    }
    setDrawerOpen(false);
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
    showToast('تم مسح سجل الحسابات المحفوظة');
  };

  const handleCloneAToB = () => {
    setOfferB({
      ...offerA,
      label: offerB.label.trim() ? offerB.label : 'العرض الثاني (معدل)',
    });
    showToast('تم نسخ بيانات العرض الأول إلى العرض الثاني');
  };

  const handleSwapOffers = () => {
    const tempA = { ...offerA };
    setOfferA({ ...offerB });
    setOfferB(tempA);
    showToast('تم تبديل بيانات العرضين');
  };

  const handleResetDefaults = () => {
    if (mode === 'single') {
      setOfferA(DEFAULT_OFFER_A);
      showToast('تمت إعادة القيم الافتراضية للحاسبة');
    } else {
      setOfferA(DEFAULT_OFFER_A);
      setOfferB(DEFAULT_OFFER_B);
      showToast('تمت إعادة القيم الافتراضية للعرضين');
    }
  };

  const handleCopySingleSummary = async () => {
    if (!resultA.isValid) return;
    const summary = buildWhatsAppSummary(offerA, resultA);
    const ok = await copyTextSafe(summary);
    if (ok) {
      setCopiedSingle(true);
      showToast('تم نسخ ملخص الحسبة لمشاركته عبر واتساب');
      window.setTimeout(() => setCopiedSingle(false), 2200);
    }
  };

  const handleCopyCompareSummary = async () => {
    if (!resultA.isValid || !resultB.isValid) return;
    const summary = buildComparisonWhatsAppSummary(offerA, resultA, offerB, resultB);
    const ok = await copyTextSafe(summary);
    if (ok) {
      setCopiedCompare(true);
      showToast('تم نسخ ملخص المقارنة لمشاركته عبر واتساب');
      window.setTimeout(() => setCopiedCompare(false), 2200);
    }
  };

  // Comparison winner calculation
  const bothValid = resultA.isValid && resultB.isValid;
  const totalDiff = bothValid ? Math.abs(resultA.totalPayable - resultB.totalPayable) : 0;
  const monthlyDiff = bothValid
    ? Math.abs(resultA.monthlyInstallment - resultB.monthlyInstallment)
    : 0;
  const interestDiff = bothValid ? Math.abs(resultA.totalInterest - resultB.totalInterest) : 0;
  const winner: 'A' | 'B' | 'tie' = !bothValid
    ? 'tie'
    : Math.round(resultA.totalPayable) < Math.round(resultB.totalPayable)
    ? 'A'
    : Math.round(resultB.totalPayable) < Math.round(resultA.totalPayable)
    ? 'B'
    : 'tie';

  const lowerMonthlyOfferName =
    resultA.monthlyInstallment < resultB.monthlyInstallment
      ? offerA.label || 'العرض الأول'
      : resultB.monthlyInstallment < resultA.monthlyInstallment
      ? offerB.label || 'العرض الثاني'
      : null;

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Brand Title */}
          <h1 className="text-sm min-[380px]:text-base sm:text-lg font-extrabold tracking-tight text-[#0f2942] dark:text-slate-100 truncate min-w-0">
            <span className="sm:hidden">حاسبة أقساط السيارات</span>
            <span className="hidden sm:inline">حاسبة أقساط السيارات في مصر</span>
          </h1>

          {/* Zone 2 & 3: Install PWA, History & Dark Mode Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="فتح سجل الحسابات المحفوظة"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-4 h-4 text-[#0f2942] dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">السجل</span>
              <span className="hidden sm:inline">السجل المحفوظ</span>
              {history.length > 0 && (
                <span className="text-xs font-bold text-[#0f2942] dark:text-emerald-400 tabular-nums">
                  ({history.length})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
              className="inline-flex items-center justify-center gap-2 p-2 sm:px-3 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span className="hidden sm:inline">الوضع الفاتح</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#0f2942]" aria-hidden="true" />
                  <span className="hidden sm:inline">الوضع الداكن</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-5 sm:space-y-6">
        {/* Workspace Toolbar: Mode Switcher + Contextual Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          {/* Navigation Mode Switcher */}
          <div
            role="tablist"
            aria-label="وضع الحاسبة"
            className="grid grid-cols-2 sm:inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'single'}
              onClick={() => setMode('single')}
              className={`px-4 sm:px-5 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'single'
                  ? 'bg-[#0f2942] dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs'
                  : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
              }`}
            >
              حاسبة فردية
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'compare'}
              onClick={() => setMode('compare')}
              className={`px-4 sm:px-5 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'compare'
                  ? 'bg-[#0f2942] dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs'
                  : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
              }`}
            >
              مقارنة عرضين
            </button>
          </div>

          {/* Contextual Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'single' ? (
              <>
                <button
                  type="button"
                  onClick={() => handleSaveOffer(offerA)}
                  disabled={!resultA.isValid}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-[#0f2942] dark:hover:border-emerald-500 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4 text-[#0f2942] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>حفظ هذه الحسبة</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySingleSummary}
                  disabled={!resultA.isValid}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  {copiedSingle ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>نسخ الملخص</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCloneAToB}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-[#0f2942] dark:hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  <CopyPlus className="w-4 h-4 text-[#0f2942] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">نسخ الأول للثاني</span>
                  <span className="hidden sm:inline">نسخ بيانات العرض الأول للثاني</span>
                </button>
                <button
                  type="button"
                  onClick={handleSwapOffers}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تبديل</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyCompareSummary}
                  disabled={!bothValid}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#0f2942] hover:bg-[#163a5f] dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  {copiedCompare ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>نسخ المقارنة</span>
                    </>
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleResetDefaults}
              aria-label="إعادة القيم الافتراضية"
              title="إعادة القيم الافتراضية"
              className="p-2.5 sm:p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 bg-white dark:bg-slate-900 sm:bg-transparent sm:dark:bg-transparent border border-slate-200 dark:border-slate-700 sm:border-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* ==================== SINGLE CALCULATOR MODE ==================== */}
        {mode === 'single' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Right Column (RTL first): Structured Input Panel */}
            <div className="lg:col-span-5">
              <OfferInputCard
                offer={offerA}
                result={resultA}
                theme={theme}
                onChange={setOfferA}
                titlePrefix="بيانات التمويل"
                onOpenInterestGuide={() => setInterestGuideOpen(true)}
              />
            </div>

            {/* Left Column (RTL second): Output Dashboard */}
            <div className="lg:col-span-7 space-y-6">
              {/* Hero KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Primary Focal Anchor: Monthly Installment */}
                <div className="sm:col-span-2 rounded-xl bg-[#0f2942] dark:bg-slate-900 border border-[#0f2942] dark:border-emerald-500/40 p-5 sm:p-6 text-white">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-blue-100 dark:text-slate-300">
                      القسط الشهري المتوقع
                    </span>
                    <span className="text-xs text-blue-200/90 dark:text-emerald-400 font-medium tabular-nums">
                      لمدة {offerA.years}{' '}
                      {offerA.years === 1 ? 'سنة' : offerA.years === 2 ? 'سنتين' : 'سنوات'} (
                      {resultA.months} قسطاً)
                    </span>
                  </div>
                  <p className="text-2xl min-[380px]:text-3xl sm:text-4xl font-extrabold tracking-tight mt-2 tabular-nums text-white dark:text-emerald-400">
                    {resultA.isValid ? formatEGP(resultA.monthlyInstallment) : '—'}
                  </p>
                  {resultA.isValid && (
                    <p className="text-xs text-blue-100/80 dark:text-slate-400 mt-2.5 tabular-nums">
                      {offerA.interestType === 'reducing' ? 'فائدة متناقصة' : 'فائدة ثابتة'}{' '}
                      {formatPercent(offerA.annualRate, 2)} سنوياً · تعادل تقريباً ~
                      {formatPercent(resultA.equivalentRate, 1)}{' '}
                      {offerA.interestType === 'reducing' ? 'ثابتة' : 'متناقصة'}
                    </p>
                  )}
                </div>

                {/* KPI 2: Financed Amount */}
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    مبلغ التمويل (أصل القرض)
                  </p>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-1.5">
                    {resultA.isValid ? formatEGP(resultA.financedAmount) : '—'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                    يمثل {formatPercent(100 - resultA.downPaymentPercent, 1)} من سعر السيارة
                  </p>
                </div>

                {/* KPI 3: Total Interest */}
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    إجمالي الفوائد طوال المدة
                  </p>
                  <p className="text-xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums mt-1.5">
                    {resultA.isValid ? formatEGP(resultA.totalInterest) : '—'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                    {resultA.financedAmount > 0
                      ? `${formatPercent((resultA.totalInterest / resultA.financedAmount) * 100, 1)} زيادة على مبلغ التمويل`
                      : '—'}
                  </p>
                </div>

                {/* KPI 4: Total Payable */}
                <div className="sm:col-span-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      إجمالي التكلفة النهائية للسيارة
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      شاملة المقدم + الأقساط + المصاريف الإدارية + التأمين
                    </p>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                    {resultA.isValid ? formatEGP(resultA.totalPayable) : '—'}
                  </p>
                </div>
              </div>

              {/* Smart Insights Box */}
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
                  ملخص السيولة وشروط البنك المركزي
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="pb-4 sm:pb-0 sm:pl-5 border-b sm:border-b-0 sm:border-l border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      الكاش المطلوب مقدماً عند الاستلام
                    </p>
                    <p className="text-xl font-extrabold text-[#0f2942] dark:text-emerald-400 tabular-nums mt-1">
                      {resultA.isValid ? formatEGP(resultA.upfrontCashNeeded) : '—'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1.5">
                      المقدم ({formatEGP(resultA.downPaymentAmount)}) + المصاريف الإدارية (
                      {formatEGP(resultA.adminFees)})
                    </p>
                    {resultA.annualInsurance > 0 && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                        إضافة إلى تأمين السنة الأولى: {formatEGP(resultA.annualInsurance)}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      الحد الأدنى لصافي الدخل الشهري (لقسط السيارة فقط)
                    </p>
                    <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                      {resultA.isValid ? formatEGP(resultA.minRequiredSalary) : '—'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      وفقاً لقاعدة البنك المركزي المصري (DBR 50%): لا يتجاوز مجموع الأقساط نصف صافي
                      الدخل الشهري.
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Income & Existing Debts / Obligations Eligibility Check */}
              <EligibilityPanel
                profile={financialProfile}
                onChange={setFinancialProfile}
                targets={[{ name: offerA.label || 'العرض الحالي', result: resultA }]}
              />

              {/* Interactive Donut Chart */}
              {resultA.isValid && <CostBreakdownDonut result={resultA} theme={theme} />}

              {/* Collapsible Amortization Table */}
              <AmortizationTable
                result={resultA}
                onCopySummary={handleCopySingleSummary}
                copied={copiedSingle}
              />
            </div>
          </div>
        )}

        {/* ==================== SIDE-BY-SIDE COMPARISON MODE ==================== */}
        {mode === 'compare' && (
          <div className="space-y-6">
            {/* Winner & Difference Summary Banner */}
            {bothValid && (
              <section className="rounded-xl bg-[#0f2942] dark:bg-slate-900 border border-[#0f2942] dark:border-emerald-500/50 p-5 sm:p-6 text-white">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 rounded-lg bg-white/10 dark:bg-emerald-500/15 text-white dark:text-emerald-400 shrink-0 mt-0.5">
                      <Trophy className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-blue-200 dark:text-slate-400">
                        نتيجة المقارنة الإجمالية
                      </p>
                      <h2 className="text-lg sm:text-xl font-extrabold mt-0.5 text-white dark:text-slate-100">
                        {winner === 'tie'
                          ? 'العرضان متساويان في التكلفة الإجمالية'
                          : `${
                              winner === 'A'
                                ? offerA.label || 'العرض الأول'
                                : offerB.label || 'العرض الثاني'
                            } هو الأوفر إجمالاً`}
                      </h2>
                      {lowerMonthlyOfferName && (
                        <p className="text-xs text-blue-100/85 dark:text-slate-400 mt-1 tabular-nums">
                          أقل قسط شهري: {lowerMonthlyOfferName} بفارق {formatEGP(monthlyDiff)} شهرياً
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 lg:gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/15 dark:border-slate-800 tabular-nums">
                    <div>
                      <p className="text-xs text-blue-200 dark:text-slate-400">فرق القسط الشهري</p>
                      <p className="text-lg sm:text-xl font-extrabold text-white dark:text-slate-100 mt-0.5">
                        {formatEGP(monthlyDiff)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-blue-200 dark:text-slate-400">فرق إجمالي الفوائد</p>
                      <p className="text-lg sm:text-xl font-extrabold text-white dark:text-slate-100 mt-0.5">
                        {formatEGP(interestDiff)}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-xs text-blue-200 dark:text-slate-400">إجمالي التوفير الكلي</p>
                      <p className="text-lg sm:text-xl font-extrabold text-emerald-300 dark:text-emerald-400 mt-0.5">
                        {formatEGP(totalDiff)}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Two Parallel Offer Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <OfferInputCard
                offer={offerA}
                result={resultA}
                theme={theme}
                onChange={setOfferA}
                titlePrefix="العرض الأول"
                compactSummary
                isWinner={winner === 'A'}
                onSaveOffer={() => handleSaveOffer(offerA)}
                onOpenInterestGuide={() => setInterestGuideOpen(true)}
              />
              <OfferInputCard
                offer={offerB}
                result={resultB}
                theme={theme}
                onChange={setOfferB}
                titlePrefix="العرض الثاني"
                compactSummary
                isWinner={winner === 'B'}
                onSaveOffer={() => handleSaveOffer(offerB)}
                onOpenInterestGuide={() => setInterestGuideOpen(true)}
              />
            </div>

            {/* Interactive Income & Existing Debts Check for Both Offers */}
            {bothValid && (
              <EligibilityPanel
                profile={financialProfile}
                onChange={setFinancialProfile}
                targets={[
                  { name: offerA.label || 'العرض الأول', result: resultA },
                  { name: offerB.label || 'العرض الثاني', result: resultB },
                ]}
              />
            )}

            {/* Detailed Comparison Metrics Table */}
            {bothValid && (
              <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    جدول المقارنة التفصيلي
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 sm:hidden">
                    اسحب الجدول أفقياً
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-right font-semibold whitespace-nowrap">
                          البند
                        </th>
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-semibold whitespace-nowrap">
                          {offerA.label || 'العرض الأول'}
                        </th>
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-semibold whitespace-nowrap">
                          {offerB.label || 'العرض الثاني'}
                        </th>
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-semibold whitespace-nowrap">
                          الفرق
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 tabular-nums">
                      {[
                        {
                          label: 'القسط الشهري',
                          a: resultA.monthlyInstallment,
                          b: resultB.monthlyInstallment,
                          bold: true,
                        },
                        {
                          label: 'مبلغ التمويل',
                          a: resultA.financedAmount,
                          b: resultB.financedAmount,
                        },
                        {
                          label: 'إجمالي الفوائد',
                          a: resultA.totalInterest,
                          b: resultB.totalInterest,
                        },
                        {
                          label: 'المصاريف الإدارية والتأمين',
                          a: resultA.totalFeesAndInsurance,
                          b: resultB.totalFeesAndInsurance,
                        },
                        {
                          label: 'الكاش المطلوب مقدماً',
                          a: resultA.upfrontCashNeeded,
                          b: resultB.upfrontCashNeeded,
                        },
                        {
                          label: 'الحد الأدنى للدخل الشهري (50%)',
                          a: resultA.minRequiredSalary,
                          b: resultB.minRequiredSalary,
                        },
                        {
                          label: 'إجمالي التكلفة النهائية',
                          a: resultA.totalPayable,
                          b: resultB.totalPayable,
                          bold: true,
                        },
                      ].map((row) => {
                        const diff = Math.abs(row.a - row.b);
                        return (
                          <tr
                            key={row.label}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td
                              className={`py-2.5 sm:py-3 px-3 sm:px-4 text-right whitespace-nowrap ${
                                row.bold
                                  ? 'font-bold text-slate-900 dark:text-slate-100'
                                  : 'font-medium text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {row.label}
                            </td>
                            <td
                              className={`py-2.5 sm:py-3 px-3 sm:px-4 text-left whitespace-nowrap ${
                                row.bold
                                  ? 'font-extrabold text-[#0f2942] dark:text-emerald-400'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {formatEGP(row.a)}
                            </td>
                            <td
                              className={`py-2.5 sm:py-3 px-3 sm:px-4 text-left whitespace-nowrap ${
                                row.bold
                                  ? 'font-extrabold text-blue-700 dark:text-sky-400'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {formatEGP(row.b)}
                            </td>
                            <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-left whitespace-nowrap text-slate-600 dark:text-slate-400 font-semibold">
                              {formatEGP(diff)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Grouped Bar Chart */}
            {bothValid && (
              <ComparisonGroupedBar
                offerA={offerA}
                resultA={resultA}
                offerB={offerB}
                resultB={resultB}
                theme={theme}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <p>
            الأرقام تقديرية للأغراض الاسترشادية؛ يُنصح بمراجعة جدول السداد النهائي مع البنك أو شركة
            التمويل قبل التعاقد.
          </p>
          <p className="whitespace-nowrap shrink-0">يتم حفظ اختياراتك تلقائياً في المتصفح</p>
        </div>
      </footer>

      {/* History Slide-Over Drawer */}
      <HistoryDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={history}
        mode={mode}
        onLoad={handleLoadHistory}
        onDelete={handleDeleteHistory}
        onClearAll={handleClearHistory}
      />

      {/* Reducing vs Flat Interest Guide Modal */}
      <InterestGuideModal
        isOpen={interestGuideOpen}
        onClose={() => setInterestGuideOpen(false)}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold shadow-lg text-center leading-snug"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
