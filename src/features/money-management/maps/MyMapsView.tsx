import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AppSettings } from '../../../core/types/types';
import {
  computeSavingMapStats,
  createSavingMap,
  formatMapAmount,
  loadSavingMaps,
  SAVING_MAP_PRESET_GOALS,
  saveSavingMaps,
  type SavingMap,
} from '../../../services/storage/savingMaps';

interface MyMapsViewProps {
  settings: AppSettings;
  syncKey?: number;
  onBack: () => void;
}

const DAY_PRESETS = [
  { days: 100, en: '100 Days', ur: '100 دن' },
  { days: 180, en: '180 Days (6 Mahine)', ur: '180 دن (6 ماہ)' },
  { days: 360, en: '360 Days (1 Saal)', ur: '360 دن (1 سال)' },
];

/**
 * My Maps feature:
 * Page 1 — Create Map (Goal Name + dropdown presets, Target Amount, Days, Orange "Create Saving Grid")
 * Page 2 — Saving Grid Page (Mixed non-equal daily buttons totaling exact Target Amount,
 *          Blue #3B82F6 when paid, progress bar, feedback message, Mark As Complete button).
 * Stored locally under `ahp_saving_maps_v1` — included in full JSON backup/restore & Clear All Data.
 */
export function MyMapsView({ settings, syncKey = 0, onBack }: MyMapsViewProps) {
  const isUr = settings.language === 'ur';
  const [maps, setMaps] = useState<SavingMap[]>(() => loadSavingMaps());
  const [activeMapId, setActiveMapId] = useState<string | null>(null);
  const [page, setPage] = useState<'create' | 'grid'>('create');

  // Create Map form state
  const [goalInput, setGoalInput] = useState('Hajj');
  const [targetInput, setTargetInput] = useState('400000');
  const [daysInput, setDaysInput] = useState('100');
  const [formError, setFormError] = useState('');

  // Grid click feedback message
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Sync cleanly when full backup is restored or all data is wiped
  useEffect(() => {
    setMaps(loadSavingMaps());
  }, [syncKey]);

  const persistNextMaps = (nextMaps: SavingMap[]): boolean => {
    try {
      saveSavingMaps(nextMaps);
      setMaps(nextMaps);
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isUr
            ? 'براؤزر اسٹوریج میں نقشہ محفوظ نہیں ہو سکا۔'
            : 'Could not save My Maps to browser LocalStorage.';
      setFormError(msg);
      setStatusMessage(msg);
      return false;
    }
  };

  const activeMap = useMemo(
    () => maps.find((m) => m.id === activeMapId) ?? null,
    [maps, activeMapId]
  );

  const activeStats = useMemo(
    () => (activeMap ? computeSavingMapStats(activeMap) : null),
    [activeMap]
  );

  const handleCreateGrid = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanGoal = goalInput.trim();
    const targetNum = Number(targetInput.replace(/,/g, ''));
    const daysNum = Number(daysInput.replace(/,/g, ''));

    if (!cleanGoal) {
      setFormError(isUr ? 'براہ کرم اپنا ہدف درج کریں۔' : 'Please enter your goal name.');
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      setFormError(
        isUr ? 'براہ کرم درست ٹارگٹ رقم درج کریں۔' : 'Please enter a valid target amount.'
      );
      return;
    }
    if (!Number.isFinite(daysNum) || Math.floor(daysNum) < 1 || Math.floor(daysNum) > 1000) {
      setFormError(
        isUr
          ? 'براہ کرم دنوں کی درست تعداد درج کریں (1 سے 1000)۔'
          : 'Please enter valid days (between 1 and 1000).'
      );
      return;
    }

    const newMap = createSavingMap(cleanGoal, targetNum, Math.floor(daysNum));
    if (!persistNextMaps([newMap, ...maps])) return;
    setActiveMapId(newMap.id);
    setStatusMessage(null);
    setPage('grid');
  };

  const handleToggleCell = (cellIndex: number) => {
    if (!activeMap) return;

    let clickedAmount = 0;
    let markedPaid = false;
    let updatedTotalPaid = 0;

    const nextMaps = maps.map((m) => {
      if (m.id !== activeMap.id) return m;
      const nextCells = m.cells.map((c) => {
        if (c.index !== cellIndex) return c;
        clickedAmount = c.amount;
        markedPaid = !c.paid;
        return {
          ...c,
          paid: markedPaid,
          paidAt: markedPaid ? Date.now() : undefined,
        };
      });
      updatedTotalPaid = nextCells
        .filter((c) => c.paid)
        .reduce((sum, c) => sum + c.amount, 0);
      const allPaidNow = nextCells.length > 0 && nextCells.every((c) => c.paid);
      return {
        ...m,
        cells: nextCells,
        completed: allPaidNow ? m.completed : false,
        updatedAt: Date.now(),
      };
    });

    if (!persistNextMaps(nextMaps)) return;

    const fmtAmt = formatMapAmount(clickedAmount);
    const fmtTot = formatMapAmount(updatedTotalPaid);

    setStatusMessage(
      markedPaid
        ? `Aapka ${fmtAmt} Jama Ho Gaya - Total ${fmtTot} Ho Gaya`
        : `${fmtAmt} Wapas Unpaid Ho Gaya - Total ${fmtTot} Hai`
    );
  };

  const handleMarkComplete = () => {
    if (!activeMap || !activeStats?.allPaid) return;
    const nextMaps = maps.map((m) =>
      m.id === activeMap.id ? { ...m, completed: true, updatedAt: Date.now() } : m
    );
    if (!persistNextMaps(nextMaps)) return;
    setStatusMessage(
      isUr
        ? `مبارک ہو! ${activeMap.goalName} کا سیونگ گرڈ مکمل ہو گیا۔`
        : `Mubarak! ${activeMap.goalName} Saving Grid Complete Ho Gaya!`
    );
  };

  const handleDeleteMap = (id: string) => {
    const nextMaps = maps.filter((m) => m.id !== id);
    if (!persistNextMaps(nextMaps)) return;
    if (activeMapId === id) {
      setActiveMapId(null);
      setPage('create');
      setStatusMessage(null);
    }
  };

  // PAGE 2 — SAVING GRID PAGE
  if (page === 'grid' && activeMap && activeStats) {
    return (
      <div className="space-y-3 pt-3">
        {/* Compact Green Top Bar */}
        <div className="bg-[#1E7A4C] text-white rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setPage('create');
                setStatusMessage(null);
              }}
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Back to Create Map"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">
                {activeMap.goalName}
              </p>
              <p className="text-[10.5px] text-[#E8F5F0] leading-tight">
                {activeMap.days} {isUr ? 'دن کا سیونگ گرڈ' : 'Din Ka Saving Grid'}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold bg-white/15 px-2 py-1 rounded-lg tabular-nums shrink-0">
            {activeStats.progressPercent}%
          </span>
        </div>

        {/* Click Feedback Message */}
        {statusMessage && (
          <div
            role="status"
            className="rounded-xl bg-[#E8F5F0] border border-[#1E7A4C]/25 px-3 py-2.5 text-xs font-bold text-[#1E7A4C] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Top White Summary Card */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-base font-bold text-[#171717] truncate">
              {activeMap.goalName}
            </h1>
            <span className="text-[11px] font-semibold text-[#1E7A4C] bg-[#E8F5F0] px-2 py-0.5 rounded-md shrink-0">
              {activeMap.goalName} Ke Liye
            </span>
          </div>

          {/* Progress Bar (0% - thin grey bar) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B7280]">
              <span>{isUr ? 'پیشرفت' : 'Progress'}</span>
              <span className="tabular-nums text-[#171717]">{activeStats.progressPercent}%</span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-[#E5E7EB] overflow-hidden"
              role="progressbar"
              aria-valuenow={activeStats.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={activeMap.goalName}
            >
              <div
                className="h-full bg-[#1E7A4C] rounded-full transition-all duration-300"
                style={{ width: `${activeStats.progressPercent}%` }}
              />
            </div>
          </div>

          {/* Total Calculation */}
          <p className="text-xs font-bold text-[#1E7A4C] tabular-nums">
            Abhi Tak {formatMapAmount(activeStats.totalPaid)} Hui Hai
          </p>

          {/* 3 Small Boxes */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#F5F5F5] border border-[#E5E7EB] p-2 text-center min-w-0">
              <p className="text-[10px] font-medium text-[#6B7280] truncate">Target Amount</p>
              <p className="text-xs font-bold text-[#171717] tabular-nums mt-0.5 truncate">
                {formatMapAmount(activeMap.targetAmount)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F5F5] border border-[#E5E7EB] p-2 text-center min-w-0">
              <p className="text-[10px] font-medium text-[#6B7280] truncate">Din</p>
              <p className="text-xs font-bold text-[#171717] tabular-nums mt-0.5 truncate">
                {activeMap.days} Din
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F5F5] border border-[#E5E7EB] p-2 text-center min-w-0">
              <p className="text-[10px] font-medium text-[#6B7280] truncate">Bacha Hua</p>
              <p className="text-xs font-bold text-[#1E7A4C] tabular-nums mt-0.5 truncate">
                {formatMapAmount(activeStats.remaining)}
              </p>
            </div>
          </div>
        </section>

        {/* Subtitle */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <p className="text-xs font-bold text-[#171717]">
            Aaj Kitna Jama Karna Hai? - Select Karo
          </p>
          <span className="text-[10.5px] font-semibold text-[#6B7280] tabular-nums shrink-0">
            {activeStats.paidCount}/{activeMap.days}
          </span>
        </div>

        {/* Saving Grid — Total buttons strictly equal to `days` */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl p-2.5">
          <div className="grid grid-cols-5 gap-1.5">
            {activeMap.cells.map((cell) => (
              <button
                key={cell.index}
                type="button"
                onClick={() => handleToggleCell(cell.index)}
                aria-pressed={cell.paid}
                title={`Day ${cell.index + 1}: ${formatMapAmount(cell.amount)}${cell.paid ? ' (Paid)' : ''}`}
                className={`min-h-[38px] px-1 rounded-lg text-[11px] font-bold tabular-nums border transition-colors cursor-pointer truncate ${
                  cell.paid
                    ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                    : 'bg-white border-[#D1D5DB] text-[#171717] hover:bg-[#F5F5F5]'
                }`}
              >
                {formatMapAmount(cell.amount)}
              </button>
            ))}
          </div>
        </section>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-[11px] text-[#6B7280]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-white border border-[#D1D5DB]" />
            <span>Unpaid</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#3B82F6]" />
            <span>Paid / Jama Ho Gaya</span>
          </span>
        </div>

        {/* Bottom Complete Button */}
        <button
          type="button"
          onClick={handleMarkComplete}
          disabled={!activeStats.allPaid || activeMap.completed}
          className={`w-full min-h-[44px] rounded-xl text-sm font-bold transition-colors ${
            activeMap.completed
              ? 'bg-[#1E7A4C] text-white opacity-90 cursor-default'
              : activeStats.allPaid
                ? 'bg-[#FF7A00] hover:bg-[#e56d00] text-white cursor-pointer'
                : 'bg-[#E5E7EB] text-[#6B7280] cursor-not-allowed'
          }`}
        >
          {activeMap.completed
            ? 'Grid Complete'
            : activeStats.allPaid
              ? 'Mark As Complete'
              : `Mark As Complete (${activeStats.unpaidCount} Baki)`}
        </button>

        {/* Small Note */}
        <p className="text-[10.5px] text-center text-[#6B7280] pb-1">
          {isUr
            ? 'یہ نقشہ آپ کی ڈیوائس پر الگ محفوظ ہے اور آپ کے اہداف یا بیلنس کو متاثر نہیں کرتا۔'
            : 'Saved locally on this device only — separate from your Goals and balances.'}
        </p>
      </div>
    );
  }

  // PAGE 1 — CREATE MAP
  return (
    <div className="space-y-3 pt-3">
      {/* Compact Green Header */}
      <div className="bg-[#1E7A4C] text-white rounded-xl px-3 py-2.5 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        </button>
        <div className="min-w-0">
          <h1 className="text-sm font-bold leading-tight truncate flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>New Saving Map</span>
          </h1>
          <p className="text-[11px] text-[#E8F5F0] leading-tight">Apna Saving Map Banao</p>
        </div>
      </div>

      {/* Create Map Form Card */}
      <form
        onSubmit={handleCreateGrid}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-3.5 space-y-3"
        noValidate
      >
        {/* Input 1 — Goal Name */}
        <div className="space-y-1.5">
          <label
            htmlFor="my-map-goal"
            className="block text-xs font-bold text-[#171717]"
          >
            Apna Hadaf - Goal
          </label>
          <input
            id="my-map-goal"
            type="text"
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder="Example - Hajj"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D1D5DB] bg-white text-sm font-semibold text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#1E7A4C]"
          />
          <select
            aria-label="Select preset goal"
            value={
              SAVING_MAP_PRESET_GOALS.includes(
                goalInput as (typeof SAVING_MAP_PRESET_GOALS)[number]
              )
                ? goalInput
                : ''
            }
            onChange={(e) => {
              if (e.target.value) setGoalInput(e.target.value);
            }}
            className="w-full min-h-[38px] px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] text-xs font-semibold text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#1E7A4C]"
          >
            <option value="">
              {isUr ? 'فہرست سے ہدف منتخب کریں...' : 'Or pick from list...'}
            </option>
            {SAVING_MAP_PRESET_GOALS.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </select>
        </div>

        {/* Input 2 — Target Amount */}
        <div className="space-y-1.5">
          <label
            htmlFor="my-map-target"
            className="block text-xs font-bold text-[#171717]"
          >
            Target Amount - Kitne Paise Jama Karne Hain?
          </label>
          <input
            id="my-map-target"
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            placeholder="Example - 400,000"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D1D5DB] bg-white text-sm font-bold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#1E7A4C]"
          />
        </div>

        {/* Input 3 — Days */}
        <div className="space-y-1.5">
          <label
            htmlFor="my-map-days"
            className="block text-xs font-bold text-[#171717]"
          >
            Dino Ki Tadad - Kitne Din Me Pura Karna Hai?
          </label>
          <input
            id="my-map-days"
            type="number"
            min="1"
            max="1000"
            step="1"
            inputMode="numeric"
            value={daysInput}
            onChange={(e) => setDaysInput(e.target.value)}
            placeholder="Example - 100"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D1D5DB] bg-white text-sm font-bold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#1E7A4C]"
          />
          <div className="flex flex-wrap gap-1.5">
            {DAY_PRESETS.map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => setDaysInput(String(p.days))}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                  Number(daysInput) === p.days
                    ? 'bg-[#E8F5F0] border-[#1E7A4C] text-[#1E7A4C]'
                    : 'bg-[#F5F5F5] border-[#E5E7EB] text-[#6B7280]'
                }`}
              >
                {isUr ? p.ur : p.en}
              </button>
            ))}
          </div>
        </div>

        {formError && (
          <p role="alert" className="text-xs font-semibold text-red-600">
            {formError}
          </p>
        )}

        {/* Big Orange Button */}
        <button
          type="submit"
          className="w-full min-h-[46px] rounded-xl bg-[#FF7A00] hover:bg-[#e56d00] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Saving Grid</span>
        </button>
      </form>

      {/* Saved Maps List */}
      {maps.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-bold text-[#171717] px-0.5">
            {isUr ? 'آپ کے محفوظ نقشے' : 'Saved Maps'} ({maps.length})
          </h2>
          <div className="space-y-2">
            {maps.map((m) => {
              const st = computeSavingMapStats(m);
              return (
                <div
                  key={m.id}
                  className="bg-white border border-[#E5E7EB] rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMapId(m.id);
                      setStatusMessage(null);
                      setPage('grid');
                    }}
                    className="flex-1 min-w-0 text-start cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#171717] truncate">
                        {m.goalName}
                      </p>
                      <span className="text-[11px] font-bold text-[#1E7A4C] tabular-nums shrink-0">
                        {st.progressPercent}%
                      </span>
                    </div>
                    <p className="text-[10.5px] text-[#6B7280] tabular-nums mt-0.5 truncate">
                      {formatMapAmount(st.totalPaid)} / {formatMapAmount(m.targetAmount)} · {m.days} Din
                    </p>
                    <div className="w-full h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden mt-1.5">
                      <div
                        className="h-full bg-[#1E7A4C] rounded-full"
                        style={{ width: `${st.progressPercent}%` }}
                      />
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMap(m.id)}
                    className="w-8 h-8 rounded-lg text-[#6B7280] hover:bg-red-50 hover:text-red-600 flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label={`Delete ${m.goalName}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMapId(m.id);
                      setStatusMessage(null);
                      setPage('grid');
                    }}
                    className="w-7 h-7 rounded-lg text-[#1E7A4C] flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label={`Open ${m.goalName}`}
                  >
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
