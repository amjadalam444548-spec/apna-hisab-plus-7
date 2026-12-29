import { useState } from 'react';
import { ArrowLeft, PiggyBank, Plus, Trash2 } from 'lucide-react';
import type { AppSettings, SavingsEntry, SavingsGoal } from '../../../core/types/types';
import { generateId } from '../../../services/calculations/accounting';
import { SavingsGoalManager } from './SavingsGoalManager';

interface SavingMoneyViewProps {
  settings: AppSettings;
  goals: SavingsGoal[];
  savingsEntries: SavingsEntry[];
  onBack: () => void;
  onSaveGoal: (goal: SavingsGoal) => void | Promise<void>;
  onDeleteCustomGoal: (goal: SavingsGoal) => void;
  onSaveEntry: (entry: SavingsEntry) => void | Promise<void>;
  onDeleteEntry: (entry: SavingsEntry) => void;
}

/**
 * Saving Money hub page hosting the primary `saving_money` goal plus any
 * user-created custom savings goals. Hajj, Umrah, and Education live in their
 * own separate tool pages while using the exact same `SavingsGoalManager`.
 */
export function SavingMoneyView({
  settings,
  goals,
  savingsEntries,
  onBack,
  onSaveGoal,
  onDeleteCustomGoal,
  onSaveEntry,
  onDeleteEntry,
}: SavingMoneyViewProps) {
  const isUr = settings.language === 'ur';
  const eligibleGoals = goals.filter((g) => g.id === 'saving_money' || g.isCustom);
  const [selectedGoalId, setSelectedGoalId] = useState<string>('saving_money');
  const [creatingGoal, setCreatingGoal] = useState(false);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalError, setNewGoalError] = useState('');

  const activeGoal =
    eligibleGoals.find((g) => g.id === selectedGoalId) ??
    eligibleGoals[0] ??
    goals[0];

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGoalName.trim();
    if (!name) {
      setNewGoalError(isUr ? 'ہدف کا نام درج کریں۔' : 'Enter a name for the new goal.');
      return;
    }
    const id = generateId('custom_goal');
    const goal: SavingsGoal = {
      id,
      titleEn: name,
      titleUr: name,
      targetAmount: 0,
      initialSaved: 0,
      currency: settings.currency,
      isCustom: true,
      updatedAt: Date.now(),
    };
    await onSaveGoal(goal);
    setSelectedGoalId(id);
    setNewGoalName('');
    setNewGoalError('');
    setCreatingGoal(false);
  };

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
            aria-label={isUr ? 'واپس' : 'Back'}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
            <PiggyBank className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#171717] truncate">
              {isUr ? 'بچت رقم' : 'Saving Money'}
            </h1>
            <p className="text-xs text-[#777777] truncate">
              {isUr
                ? 'مقامی طور پر اس براؤزر میں محفوظ (LocalStorage)'
                : 'Stored locally in this browser (LocalStorage)'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCreatingGoal((v) => !v)}
          className="min-h-[40px] px-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">{isUr ? 'نیا ہدف' : 'New Goal'}</span>
        </button>
      </div>

      {/* Custom Goal Creator */}
      {creatingGoal && (
        <form
          onSubmit={handleCreateGoal}
          className="bg-white border border-[#C4E2D2] rounded-2xl p-4 space-y-2.5"
        >
          <label className="block text-xs font-semibold text-[#777777]">
            {isUr ? 'نئے بچت ہدف کا نام' : 'New Savings Goal Name'}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newGoalName}
              onChange={(e) => {
                setNewGoalName(e.target.value);
                if (newGoalError) setNewGoalError('');
              }}
              placeholder={isUr ? 'مثال: گھر، گاڑی، شادی' : 'e.g. Home, Car, Wedding'}
              className="flex-1 min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-[#087A43] hover:bg-[#086B3C] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              {isUr ? 'بنائیں' : 'Create'}
            </button>
          </div>
          {newGoalError && <p className="text-xs text-red-600">{newGoalError}</p>}
        </form>
      )}

      {/* Goal Selector Strip (only shown if custom goals exist) */}
      {eligibleGoals.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {eligibleGoals.map((g) => {
            const active = g.id === activeGoal.id;
            return (
              <div key={g.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setSelectedGoalId(g.id)}
                  className={`min-h-[38px] px-3.5 text-xs font-bold border transition-colors cursor-pointer ${
                    g.isCustom ? 'rounded-s-xl' : 'rounded-xl'
                  } ${
                    active
                      ? 'bg-[#087A43] text-white border-[#087A43]'
                      : 'bg-white text-[#171717] border-[#C4E2D2] hover:border-[#087A43]'
                  }`}
                >
                  {isUr ? g.titleUr : g.titleEn}
                </button>
                {g.isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedGoalId === g.id) setSelectedGoalId('saving_money');
                      onDeleteCustomGoal(g);
                    }}
                    className="min-h-[38px] px-2 rounded-e-xl bg-white border border-s-0 border-[#C4E2D2] text-[#777777] hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                    aria-label={isUr ? 'ہدف حذف کریں' : 'Delete goal'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Reusable Manager for active goal */}
      {activeGoal && (
        <SavingsGoalManager
          goal={activeGoal}
          entries={savingsEntries}
          currency={settings.currency}
          lang={settings.language}
          hideBalances={settings.hideBalances}
          onSaveGoal={onSaveGoal}
          onSaveEntry={onSaveEntry}
          onDeleteEntry={onDeleteEntry}
        />
      )}
    </div>
  );
}
