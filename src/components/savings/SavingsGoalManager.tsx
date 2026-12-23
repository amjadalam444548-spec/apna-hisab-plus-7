import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Edit3,
  PiggyBank,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Currency,
  Language,
  SavingsEntry,
  SavingsEntryType,
  SavingsGoal,
} from '../../types';
import { formatMoney, generateId, getTodayISO } from '../../lib/accounting';
import {
  computeSavingsGoalSummary,
  formatDateDDMMYYYY,
  formatTimeDisplay,
  getCurrentTimeHHMM,
  getGoalEntries,
  parseDDMMYYYYToISO,
} from '../../lib/savingsAccounting';

interface SavingsGoalManagerProps {
  goal: SavingsGoal;
  entries: SavingsEntry[];
  currency: Currency;
  lang: Language;
  hideBalances: boolean;
  onSaveGoal: (goal: SavingsGoal) => void | Promise<void>;
  onSaveEntry: (entry: SavingsEntry) => void | Promise<void>;
  onDeleteEntry: (entry: SavingsEntry) => void;
}

type HistoryFilter = 'all' | 'deposit' | 'withdrawal';

/**
 * Reusable DD/MM/YYYY text input paired with a native calendar picker icon.
 * Users can either type DD/MM/YYYY directly or tap the calendar button.
 */
function DateInputDMY({
  id,
  valueDMY,
  onChangeDMY,
  ariaLabel,
}: {
  id: string;
  valueDMY: string;
  onChangeDMY: (val: string) => void;
  ariaLabel: string;
}) {
  const isoVal = parseDDMMYYYYToISO(valueDMY) ?? '';
  const pickerRef = useRef<HTMLInputElement>(null);

  return (
    <div className="relative flex items-center">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        placeholder="DD/MM/YYYY"
        value={valueDMY}
        onChange={(e) => onChangeDMY(e.target.value)}
        aria-label={ariaLabel}
        className="w-full min-h-[44px] ps-3 pe-11 rounded-xl border border-[#C4E2D2] bg-white text-sm font-semibold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
      />
      <button
        type="button"
        onClick={() => {
          const el = pickerRef.current;
          if (!el) return;
          if (typeof el.showPicker === 'function') {
            el.showPicker();
          } else {
            el.focus();
            el.click();
          }
        }}
        className="absolute end-1.5 min-h-[34px] min-w-[34px] rounded-lg text-[#087A43] hover:bg-[#E8F5EC] flex items-center justify-center cursor-pointer"
        aria-label="Open calendar"
      >
        <Calendar className="w-4 h-4" />
      </button>
      <input
        ref={pickerRef}
        type="date"
        value={isoVal}
        onChange={(e) => {
          if (e.target.value) {
            onChangeDMY(formatDateDDMMYYYY(e.target.value));
          }
        }}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only pointer-events-none"
      />
    </div>
  );
}

/**
 * Complete reusable savings management interface used for Saving Money,
 * Hajj, Umrah, Education, Gold Reserve, and any custom savings goal.
 * Strictly isolates each goal's records by `goal.id`.
 */
export function SavingsGoalManager({
  goal,
  entries,
  currency,
  lang,
  hideBalances,
  onSaveGoal,
  onSaveEntry,
  onDeleteEntry,
}: SavingsGoalManagerProps) {
  const isUr = lang === 'ur';
  const summary = computeSavingsGoalSummary(goal, entries, currency);
  const goalEntries = getGoalEntries(goal.id, entries, currency);

  // Add / Withdraw form state
  const [actionTab, setActionTab] = useState<SavingsEntryType>('deposit');
  const [amountInput, setAmountInput] = useState('');
  const [dateInputDMY, setDateInputDMY] = useState(() => formatDateDDMMYYYY(getTodayISO()));
  const [noteInput, setNoteInput] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // Set Target Amount form state
  const [targetInput, setTargetInput] = useState(
    goal.currency === currency && goal.targetAmount > 0 ? String(goal.targetAmount) : ''
  );
  const [targetDateDMY, setTargetDateDMY] = useState(
    goal.targetDate ? formatDateDDMMYYYY(goal.targetDate) : ''
  );
  const [baselineInput, setBaselineInput] = useState(
    goal.currency === currency && goal.initialSaved > 0 ? String(goal.initialSaved) : ''
  );
  const [monthlyTargetInput, setMonthlyTargetInput] = useState(
    goal.currency === currency && (goal.monthlyTarget ?? 0) > 0 ? String(goal.monthlyTarget) : ''
  );
  const [targetError, setTargetError] = useState('');
  const [targetSavedMsg, setTargetSavedMsg] = useState('');

  // History filter & edit modal state
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [editingEntry, setEditingEntry] = useState<SavingsEntry | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDateDMY, setEditDateDMY] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editError, setEditError] = useState('');

  // Sync target form when switching goals or currency
  useEffect(() => {
    setTargetInput(
      goal.currency === currency && goal.targetAmount > 0 ? String(goal.targetAmount) : ''
    );
    setTargetDateDMY(goal.targetDate ? formatDateDDMMYYYY(goal.targetDate) : '');
    setBaselineInput(
      goal.currency === currency && goal.initialSaved > 0 ? String(goal.initialSaved) : ''
    );
    setMonthlyTargetInput(
      goal.currency === currency && (goal.monthlyTarget ?? 0) > 0 ? String(goal.monthlyTarget) : ''
    );
    setFormError('');
    setFormSuccess('');
    setTargetError('');
    setTargetSavedMsg('');
    setHistoryFilter('all');
    setAmountInput('');
    setNoteInput('');
    setDateInputDMY(formatDateDDMMYYYY(getTodayISO()));
  }, [
    goal.id,
    goal.currency,
    goal.targetAmount,
    goal.targetDate,
    goal.initialSaved,
    goal.monthlyTarget,
    currency,
  ]);

  const filteredHistory = goalEntries.filter((e) =>
    historyFilter === 'all' ? true : e.type === historyFilter
  );

  const handleConfirmEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setFormError('');
    setFormSuccess('');

    const amt = Number(amountInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError(
        isUr ? 'براہ کرم درست رقم درج کریں (صفر سے زیادہ)۔' : 'Please enter a valid positive amount.'
      );
      return;
    }

    const isoDate = parseDDMMYYYYToISO(dateInputDMY);
    if (!isoDate) {
      setFormError(
        isUr
          ? 'براہ کرم درست تاریخ درج کریں (DD/MM/YYYY)۔'
          : 'Please enter a valid date in DD/MM/YYYY format.'
      );
      return;
    }

    if (actionTab === 'withdrawal' && amt > summary.totalSaved + 1e-9) {
      setFormError(
        isUr
          ? `نکلوانے کی رقم دستیاب بچت (${formatMoney(summary.totalSaved, currency)}) سے زیادہ نہیں ہو سکتی۔`
          : `Withdrawal cannot exceed available savings (${formatMoney(summary.totalSaved, currency)}).`
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const entry: SavingsEntry = {
        id: generateId(actionTab === 'deposit' ? 'sav_dep' : 'sav_wdr'),
        goalId: goal.id,
        type: actionTab,
        amount: Math.round(amt * 100) / 100,
        date: isoDate,
        time: getCurrentTimeHHMM(),
        note: noteInput.trim() || undefined,
        currency,
        createdAt: Date.now(),
      };
      await onSaveEntry(entry);
      setAmountInput('');
      setNoteInput('');
      setDateInputDMY(formatDateDDMMYYYY(getTodayISO()));
      setFormSuccess(
        actionTab === 'deposit'
          ? isUr ? 'بچت کامیابی سے محفوظ ہو گئی۔' : 'Saving confirmed and recorded.'
          : isUr ? 'رقم نکلوانے کا اندراج محفوظ ہو گیا۔' : 'Withdrawal confirmed and recorded.'
      );
      window.setTimeout(() => setFormSuccess(''), 3000);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    setTargetError('');
    setTargetSavedMsg('');

    const parsedTarget = targetInput.trim() === '' ? 0 : Number(targetInput);
    if (!Number.isFinite(parsedTarget) || parsedTarget < 0) {
      setTargetError(
        isUr ? 'براہ کرم درست ہدف رقم درج کریں۔' : 'Please enter a valid target amount.'
      );
      return;
    }

    let isoTargetDate: string | undefined;
    if (targetDateDMY.trim() !== '') {
      const parsed = parseDDMMYYYYToISO(targetDateDMY);
      if (!parsed) {
        setTargetError(
          isUr
            ? 'براہ کرم درست ہدف تاریخ درج کریں (DD/MM/YYYY)۔'
            : 'Please enter a valid target date (DD/MM/YYYY).'
        );
        return;
      }
      isoTargetDate = parsed;
    }

    const parsedBaseline = baselineInput.trim() === '' ? 0 : Number(baselineInput);
    if (!Number.isFinite(parsedBaseline) || parsedBaseline < 0) {
      setTargetError(
        isUr ? 'درست ابتدائی بچت درج کریں۔' : 'Please enter a valid starting saved balance.'
      );
      return;
    }

    const parsedMonthlyTarget =
      monthlyTargetInput.trim() === '' ? 0 : Number(monthlyTargetInput);
    if (!Number.isFinite(parsedMonthlyTarget) || parsedMonthlyTarget < 0) {
      setTargetError(
        isUr
          ? 'براہ کرم درست ماہانہ بچت ہدف درج کریں۔'
          : 'Please enter a valid monthly savings target.'
      );
      return;
    }

    // Prevent reducing baseline below already withdrawn net if entries exist
    const rawNet = parsedBaseline + summary.totalDeposits - summary.totalWithdrawals;
    if (rawNet < -1e-9) {
      setTargetError(
        isUr
          ? 'ابتدائی بچت اتنی کم نہیں ہو سکتی کہ کل بیلنس منفی ہو جائے۔'
          : 'Starting saved balance cannot make total savings negative.'
      );
      return;
    }

    await onSaveGoal({
      ...goal,
      targetAmount: Math.round(parsedTarget * 100) / 100,
      monthlyTarget: Math.round(parsedMonthlyTarget * 100) / 100,
      targetDate: isoTargetDate,
      initialSaved: Math.round(parsedBaseline * 100) / 100,
      currency,
      updatedAt: Date.now(),
    });
    setTargetSavedMsg(isUr ? 'ہدف محفوظ ہو گیا۔' : 'Target updated successfully.');
    window.setTimeout(() => setTargetSavedMsg(''), 3000);
  };

  const openEditModal = (entry: SavingsEntry) => {
    setEditingEntry(entry);
    setEditAmount(String(entry.amount));
    setEditDateDMY(formatDateDDMMYYYY(entry.date));
    setEditNote(entry.note ?? '');
    setEditError('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    setEditError('');

    const amt = Number(editAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setEditError(
        isUr ? 'براہ کرم درست رقم درج کریں۔' : 'Please enter a valid positive amount.'
      );
      return;
    }

    const isoDate = parseDDMMYYYYToISO(editDateDMY);
    if (!isoDate) {
      setEditError(
        isUr ? 'درست تاریخ درج کریں (DD/MM/YYYY)۔' : 'Please enter a valid date (DD/MM/YYYY).'
      );
      return;
    }

    // Check balance integrity after edit
    const otherDeposits =
      summary.totalDeposits - (editingEntry.type === 'deposit' ? editingEntry.amount : 0);
    const otherWithdrawals =
      summary.totalWithdrawals - (editingEntry.type === 'withdrawal' ? editingEntry.amount : 0);
    const newDeposits = otherDeposits + (editingEntry.type === 'deposit' ? amt : 0);
    const newWithdrawals = otherWithdrawals + (editingEntry.type === 'withdrawal' ? amt : 0);
    const newTotal = summary.baseline + newDeposits - newWithdrawals;

    if (newTotal < -1e-9) {
      setEditError(
        isUr
          ? 'اس تبدیلی سے بچت بیلنس منفی ہو جائے گا۔'
          : 'This change would make available savings negative.'
      );
      return;
    }

    await onSaveEntry({
      ...editingEntry,
      amount: Math.round(amt * 100) / 100,
      date: isoDate,
      note: editNote.trim() || undefined,
      updatedAt: Date.now(),
    });
    setEditingEntry(null);
  };

  const dailyPlanText = (() => {
    switch (summary.planStatus) {
      case 'completed':
        return isUr ? 'ہدف مکمل!' : 'Target reached';
      case 'overdue':
        return `${formatMoney(summary.dailyPlan, currency, hideBalances)} (${isUr ? 'مدت ختم' : 'Overdue'})`;
      case 'due_today':
        return `${formatMoney(summary.dailyPlan, currency, hideBalances)} (${isUr ? 'آج آخری دن' : 'Due today'})`;
      case 'active':
        return `${formatMoney(summary.dailyPlan, currency, hideBalances)} / ${isUr ? 'دن' : 'day'}`;
      case 'no_date':
        return isUr ? 'ہدف تاریخ مقرر کریں' : 'Set target date';
      default:
        return isUr ? 'ہدف مقرر کریں' : 'Set target';
    }
  })();

  const dailyPlanSubText = (() => {
    if (summary.planStatus === 'active' && summary.remainingDays !== null) {
      return isUr
        ? `${summary.remainingDays} دن باقی`
        : `${summary.remainingDays} day${summary.remainingDays === 1 ? '' : 's'} remaining`;
    }
    if (summary.planStatus === 'overdue' && summary.remainingDays !== null) {
      const overdueDays = Math.abs(summary.remainingDays);
      return isUr
        ? `ہدف کی تاریخ ${overdueDays} دن پہلے گزر چکی`
        : `${overdueDays} day${overdueDays === 1 ? '' : 's'} past target date`;
    }
    if (summary.planStatus === 'completed') {
      return isUr ? 'آپ نے ہدف پورا کر لیا' : 'Goal completed';
    }
    if (summary.targetDate) {
      return `${isUr ? 'ہدف تاریخ:' : 'Target:'} ${formatDateDDMMYYYY(summary.targetDate)}`;
    }
    return '';
  })();

  const progressRounded = Math.round(summary.progressPercent);

  return (
    <div className="space-y-4">
      {/* 1. SAVINGS DASHBOARD SUMMARY CARD */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
              <PiggyBank className="w-5 h-5" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#777777]">
                {isUr ? 'کل بچت' : 'Total Saved'}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#087A43] tabular-nums leading-tight truncate">
                {formatMoney(summary.totalSaved, currency, hideBalances)}
              </p>
            </div>
          </div>
          <div className="text-end shrink-0">
            <p className="text-xs font-medium text-[#777777]">{isUr ? 'پیشرفت' : 'Progress'}</p>
            <p className="text-xl font-extrabold text-[#087A43] tabular-nums">
              {progressRounded}%
            </p>
          </div>
        </div>

        {/* Light Green Progress Section */}
        <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#087A43]">
            <span>{isUr ? goal.titleUr : goal.titleEn}</span>
            <span className="tabular-nums">
              {summary.targetAmount > 0
                ? `${formatMoney(summary.totalSaved, currency, hideBalances)} / ${formatMoney(summary.targetAmount, currency, hideBalances)}`
                : isUr ? 'ابھی ہدف مقرر نہیں' : 'No target set'}
            </span>
          </div>
          <div
            className="w-full h-3 rounded-full bg-white border border-[#C4E2D2] overflow-hidden"
            role="progressbar"
            aria-valuenow={progressRounded}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={isUr ? goal.titleUr : goal.titleEn}
          >
            <div
              className="h-full bg-[#087A43] rounded-full transition-all duration-300"
              style={{ width: `${summary.progressPercent}%` }}
            />
          </div>
          {summary.isCompleted && (
            <div className="flex items-center gap-2 text-xs font-bold text-[#087A43] pt-0.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {isUr
                  ? 'مبارک ہو! آپ کا بچت کا ہدف مکمل ہو گیا ہے۔'
                  : 'Congratulations! You have completed your savings target.'}
              </span>
            </div>
          )}
        </div>

        {/* Key Dashboard Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3 min-w-0">
            <p className="text-[11px] font-medium text-[#777777]">
              {isUr ? 'ہدف رقم' : 'Target Amount'}
            </p>
            <p className="text-sm sm:text-base font-bold text-[#171717] tabular-nums mt-0.5 truncate">
              {formatMoney(summary.targetAmount, currency, hideBalances)}
            </p>
            {goal.currency === currency && (goal.monthlyTarget ?? 0) > 0 && (
              <p className="text-[10px] text-[#087A43] font-semibold tabular-nums mt-0.5 truncate">
                {isUr ? 'ماہانہ ہدف:' : 'Monthly:'}{' '}
                {formatMoney(goal.monthlyTarget ?? 0, currency, hideBalances)}
              </p>
            )}
          </div>
          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3 min-w-0">
            <p className="text-[11px] font-medium text-[#777777]">
              {isUr ? 'باقی رقم' : 'Remaining Amount'}
            </p>
            <p className="text-sm sm:text-base font-bold text-[#171717] tabular-nums mt-0.5 truncate">
              {formatMoney(summary.remainingAmount, currency, hideBalances)}
            </p>
          </div>
          <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3 min-w-0">
            <p className="text-[11px] font-medium text-[#087A43]">
              {isUr ? 'آج کی بچت' : "Today's Saving"}
            </p>
            <p
              className={`text-sm sm:text-base font-bold tabular-nums mt-0.5 truncate ${
                summary.todaysSaving >= 0 ? 'text-[#087A43]' : 'text-[#F97316]'
              }`}
            >
              {summary.todaysSaving > 0 ? '+' : ''}
              {formatMoney(summary.todaysSaving, currency, hideBalances)}
            </p>
          </div>
          <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3 min-w-0">
            <p className="text-[11px] font-medium text-[#087A43]">
              {isUr ? 'روزانہ بچت پلان' : 'Daily Saving Plan'}
            </p>
            <p
              className={`text-sm sm:text-base font-bold tabular-nums mt-0.5 truncate ${
                summary.planStatus === 'overdue' ? 'text-[#F97316]' : 'text-[#087A43]'
              }`}
            >
              {dailyPlanText}
            </p>
            {dailyPlanSubText && (
              <p className="text-[10px] text-[#777777] mt-0.5 truncate">{dailyPlanSubText}</p>
            )}
          </div>
        </div>
      </section>

      {/* 2. ADD SAVING & 3. WITHDRAW SAVING */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#E8F5EC] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setActionTab('deposit');
              setFormError('');
              setFormSuccess('');
            }}
            className={`min-h-[42px] rounded-lg text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              actionTab === 'deposit'
                ? 'bg-[#087A43] text-white'
                : 'text-[#087A43] hover:bg-white/60'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{isUr ? 'بچت شامل کریں' : 'Add Saving'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActionTab('withdrawal');
              setFormError('');
              setFormSuccess('');
            }}
            className={`min-h-[42px] rounded-lg text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              actionTab === 'withdrawal'
                ? 'bg-[#F97316] text-white'
                : 'text-[#F97316] hover:bg-white/60'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>{isUr ? 'رقم نکلوائیں' : 'Withdraw'}</span>
          </button>
        </div>

        <form onSubmit={handleConfirmEntry} className="space-y-3" noValidate>
          {actionTab === 'withdrawal' && (
            <p className="text-xs text-[#777777]">
              {isUr ? 'دستیاب بچت:' : 'Available to withdraw:'}{' '}
              <strong className="text-[#087A43] tabular-nums">
                {formatMoney(summary.totalSaved, currency, hideBalances)}
              </strong>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`sav-amt-${goal.id}`}
                className="block text-xs font-semibold text-[#777777] mb-1"
              >
                {actionTab === 'deposit'
                  ? `${isUr ? 'بچت رقم' : 'Saving Amount'} (${currency})`
                  : `${isUr ? 'نکلوانے کی رقم' : 'Withdrawal Amount'} (${currency})`}
              </label>
              <input
                id={`sav-amt-${goal.id}`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (formError) setFormError('');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-base font-bold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>

            <div>
              <label
                htmlFor={`sav-date-${goal.id}`}
                className="block text-xs font-semibold text-[#777777] mb-1"
              >
                {isUr ? 'تاریخ (DD/MM/YYYY)' : 'Date (DD/MM/YYYY)'}
              </label>
              <DateInputDMY
                id={`sav-date-${goal.id}`}
                valueDMY={dateInputDMY}
                onChangeDMY={(val) => {
                  setDateInputDMY(val);
                  if (formError) setFormError('');
                }}
                ariaLabel={isUr ? 'تاریخ' : 'Date'}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`sav-note-${goal.id}`}
              className="block text-xs font-semibold text-[#777777] mb-1"
            >
              {isUr ? 'اختیاری نوٹ' : 'Optional Note'}
            </label>
            <input
              id={`sav-note-${goal.id}`}
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={
                actionTab === 'deposit'
                  ? isUr ? 'مثال: تنخواہ سے بچت' : 'e.g. Monthly salary saving'
                  : isUr ? 'مثال: ہنگامی ضرورت' : 'e.g. Emergency expense'
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-red-600">
              {formError}
            </p>
          )}
          {formSuccess && (
            <p role="status" className="text-xs font-semibold text-[#087A43]">
              {formSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full min-h-[46px] rounded-xl text-white text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer ${
              actionTab === 'deposit'
                ? 'bg-[#087A43] hover:bg-[#086B3C]'
                : 'bg-[#F97316] hover:bg-[#EA580C]'
            }`}
          >
            {actionTab === 'deposit'
              ? isUr ? 'بچت کی تصدیق کریں' : 'Confirm Saving'
              : isUr ? 'رقم نکلوانے کی تصدیق کریں' : 'Confirm Withdrawal'}
          </button>
        </form>
      </section>

      {/* 4. SET TARGET AMOUNT CARD */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
            <Target className="w-4 h-4" strokeWidth={2} />
          </div>
          <h2 className="text-base font-bold text-[#087A43]">
            {isUr ? 'ہدف رقم مقرر کریں' : 'Set Target Amount'}
          </h2>
        </div>

        <form onSubmit={handleSaveTarget} className="space-y-3" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor={`tgt-amt-${goal.id}`}
                className="block text-xs font-semibold text-[#777777] mb-1"
              >
                {isUr ? `ہدف رقم (${currency})` : `Target Amount (${currency})`}
              </label>
              <input
                id={`tgt-amt-${goal.id}`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={targetInput}
                onChange={(e) => {
                  setTargetInput(e.target.value);
                  if (targetError) setTargetError('');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm font-bold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>

            <div>
              <label
                htmlFor={`tgt-monthly-${goal.id}`}
                className="block text-xs font-semibold text-[#777777] mb-1"
              >
                {isUr ? `ماہانہ بچت ہدف (${currency})` : `Monthly Target (${currency})`}
              </label>
              <input
                id={`tgt-monthly-${goal.id}`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={monthlyTargetInput}
                onChange={(e) => {
                  setMonthlyTargetInput(e.target.value);
                  if (targetError) setTargetError('');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm font-bold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>

            <div>
              <label
                htmlFor={`tgt-date-${goal.id}`}
                className="block text-xs font-semibold text-[#777777] mb-1"
              >
                {isUr ? 'ہدف تاریخ (DD/MM/YYYY)' : 'Target Date (DD/MM/YYYY)'}
              </label>
              <DateInputDMY
                id={`tgt-date-${goal.id}`}
                valueDMY={targetDateDMY}
                onChangeDMY={(val) => {
                  setTargetDateDMY(val);
                  if (targetError) setTargetError('');
                }}
                ariaLabel={isUr ? 'ہدف تاریخ' : 'Target Date'}
              />
            </div>

            <div>
              <label
                htmlFor={`tgt-base-${goal.id}`}
                className="block text-xs font-semibold text-[#777777] mb-1"
              >
                {isUr ? 'ابتدائی بچت (اختیاری)' : 'Starting Saved (optional)'}
              </label>
              <input
                id={`tgt-base-${goal.id}`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={baselineInput}
                onChange={(e) => {
                  setBaselineInput(e.target.value);
                  if (targetError) setTargetError('');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm font-bold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
          </div>

          {targetError && (
            <p role="alert" className="text-xs font-semibold text-red-600">
              {targetError}
            </p>
          )}
          {targetSavedMsg && (
            <p role="status" className="text-xs font-semibold text-[#087A43]">
              {targetSavedMsg}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#087A43] hover:bg-[#086B3C] text-white text-sm font-bold transition-colors cursor-pointer"
          >
            {isUr ? 'ہدف محفوظ کریں' : 'Save Target'}
          </button>
        </form>
      </section>

      {/* 6. SAVED HISTORY */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#087A43]">
            {isUr ? 'بچت کی ہسٹری' : 'Saved History'}
          </h2>
          <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl">
            {(
              [
                { id: 'all', en: 'All', ur: 'سب' },
                { id: 'deposit', en: `Deposits (${summary.depositCount})`, ur: `جمع (${summary.depositCount})` },
                { id: 'withdrawal', en: `Withdrawals (${summary.withdrawalCount})`, ur: `نکاسی (${summary.withdrawalCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHistoryFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  historyFilter === tab.id
                    ? 'bg-white text-[#087A43] shadow-sm'
                    : 'text-[#777777] hover:text-[#171717]'
                }`}
              >
                {isUr ? tab.ur : tab.en}
              </button>
            ))}
          </div>
        </div>

        {/* Summary strip separating Deposits and Withdrawals */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[#087A43] font-medium">{isUr ? 'کل جمع' : 'Total Deposits'}</span>
            <span className="font-bold text-[#087A43] tabular-nums truncate">
              +{formatMoney(summary.totalDeposits, currency, hideBalances)}
            </span>
          </div>
          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[#F97316] font-medium">
              {isUr ? 'کل نکاسی' : 'Total Withdrawals'}
            </span>
            <span className="font-bold text-[#F97316] tabular-nums truncate">
              -{formatMoney(summary.totalWithdrawals, currency, hideBalances)}
            </span>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <p className="text-sm text-[#777777] text-center py-6">
            {isUr
              ? 'ابھی اس ہدف کا کوئی بچت یا نکاسی ریکارڈ نہیں ہے۔'
              : 'No savings or withdrawal records for this goal yet.'}
          </p>
        ) : (
          <div className="divide-y divide-[#E8F5EC]">
            {filteredHistory.map((entry) => {
              const isDeposit = entry.type === 'deposit';
              return (
                <div
                  key={entry.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                        isDeposit
                          ? 'bg-[#E8F5EC] border-[#C4E2D2] text-[#087A43]'
                          : 'bg-[#FFF8F0] border-[#F97316]/30 text-[#F97316]'
                      }`}
                    >
                      {isDeposit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#171717]">
                        {isDeposit
                          ? isUr ? 'بچت جمع' : 'Deposit'
                          : isUr ? 'رقم نکاسی' : 'Withdrawal'}
                      </p>
                      <p className="text-xs text-[#777777] tabular-nums mt-0.5">
                        {formatDateDDMMYYYY(entry.date)} · {formatTimeDisplay(entry.time)}
                      </p>
                      {entry.note && (
                        <p className="text-xs text-[#777777] mt-0.5 break-words">{entry.note}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <span
                      className={`text-sm font-bold tabular-nums whitespace-nowrap ${
                        isDeposit ? 'text-[#087A43]' : 'text-[#F97316]'
                      }`}
                    >
                      {isDeposit ? '+' : '-'} {formatMoney(entry.amount, entry.currency, hideBalances)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(entry)}
                      className="min-h-[34px] min-w-[34px] rounded-lg text-[#087A43] hover:bg-[#E8F5EC] flex items-center justify-center cursor-pointer"
                      aria-label={isUr ? 'ترمیم' : 'Edit'}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry)}
                      className="min-h-[34px] min-w-[34px] rounded-lg text-[#777777] hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                      aria-label={isUr ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Savings Entry Modal */}
      {editingEntry && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isUr ? 'بچت اندراج میں ترمیم' : 'Edit Savings Record'}
        >
          <div className="bg-white border border-[#C4E2D2] rounded-2xl w-full max-w-md p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#087A43]">
                {editingEntry.type === 'deposit'
                  ? isUr ? 'بچت میں ترمیم' : 'Edit Deposit'
                  : isUr ? 'نکاسی میں ترمیم' : 'Edit Withdrawal'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[#E8F5EC] flex items-center justify-center text-[#777777] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3" noValidate>
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">
                  {isUr ? `رقم (${editingEntry.currency})` : `Amount (${editingEntry.currency})`}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">
                  {isUr ? 'تاریخ (DD/MM/YYYY)' : 'Date (DD/MM/YYYY)'}
                </label>
                <DateInputDMY
                  id="edit-savings-date"
                  valueDMY={editDateDMY}
                  onChangeDMY={setEditDateDMY}
                  ariaLabel={isUr ? 'تاریخ' : 'Date'}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">
                  {isUr ? 'نوٹ (اختیاری)' : 'Note (optional)'}
                </label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#087A43]"
                />
              </div>

              {editError && (
                <p role="alert" className="text-xs font-semibold text-red-600">
                  {editError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="min-h-[42px] px-4 rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] text-[#171717] text-sm font-semibold cursor-pointer"
                >
                  {isUr ? 'منسوخ' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className={`min-h-[42px] px-5 rounded-xl text-white text-sm font-bold cursor-pointer ${
                    editingEntry.type === 'deposit'
                      ? 'bg-[#087A43] hover:bg-[#086B3C]'
                      : 'bg-[#F97316] hover:bg-[#EA580C]'
                  }`}
                >
                  {isUr ? 'محفوظ کریں' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
