import { useState } from 'react';
import { ArrowLeft, Landmark, Trash2 } from 'lucide-react';
import type { AppSettings, SavingsEntry, SavingsGoal, Transaction } from '../../core/types/types';
import { getTranslations } from '../../core/config/i18n';
import { formatMoney } from '../../services/calculations/accounting';
import { SavingsGoalManager } from '../money-management/savings/SavingsGoalManager';

interface HajjToolProps {
  settings: AppSettings;
  goals: SavingsGoal[];
  savingsEntries: SavingsEntry[];
  transactions: Transaction[];
  onBack: () => void;
  onSaveGoal: (goal: SavingsGoal) => void | Promise<void>;
  onSaveSavingsEntry: (entry: SavingsEntry) => void | Promise<void>;
  onDeleteSavingsEntry: (entry: SavingsEntry) => void;
  onDeleteTx: (tx: Transaction) => void;
}

/**
 * Hajj & Umrah savings page using the shared `SavingsGoalManager`.
 * Keeps Hajj (`hajj`) and Umrah (`umrah`) records strictly isolated.
 */
export function HajjTool({
  settings,
  goals,
  savingsEntries,
  transactions,
  onBack,
  onSaveGoal,
  onSaveSavingsEntry,
  onDeleteSavingsEntry,
  onDeleteTx,
}: HajjToolProps) {
  const t = getTranslations(settings.language);
  const hajjGoal = goals.find((g) => g.id === 'hajj')!;
  const umrahGoal = goals.find((g) => g.id === 'umrah')!;
  const [activeTab, setActiveTab] = useState<'hajj' | 'umrah'>('hajj');

  const currentGoal = activeTab === 'hajj' ? hajjGoal : umrahGoal;

  // Show legacy transactions only if the user previously recorded any before the dedicated savings ledger
  const legacyTx = transactions.filter(
    (tx) =>
      tx.currency === settings.currency &&
      tx.tool === 'hajj' &&
      tx.type === 'savings' &&
      tx.category.toLowerCase().includes(activeTab)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
          aria-label={t.back}
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
          <Landmark className="w-5 h-5" strokeWidth={2} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#171717]">{t.hajjTitle}</h1>
          <p className="text-xs text-[#777777]">
            {settings.language === 'ur'
              ? 'حج اور عمرہ کا علیحدہ بچت کھاتہ'
              : 'Separate savings ledgers for Hajj & Umrah'}
          </p>
        </div>
      </div>

      {/* Isolated Tabs: Hajj | Umrah */}
      <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('hajj')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeTab === 'hajj' ? 'bg-white text-[#087A43] shadow-sm' : 'text-[#777777]'
          }`}
        >
          {t.hajjTarget}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('umrah')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeTab === 'umrah' ? 'bg-white text-[#087A43] shadow-sm' : 'text-[#777777]'
          }`}
        >
          {t.umrahTarget}
        </button>
      </div>

      <SavingsGoalManager
        goal={currentGoal}
        entries={savingsEntries}
        currency={settings.currency}
        lang={settings.language}
        hideBalances={settings.hideBalances}
        onSaveGoal={onSaveGoal}
        onSaveEntry={onSaveSavingsEntry}
        onDeleteEntry={onDeleteSavingsEntry}
      />

      {legacyTx.length > 0 && (
        <div className="card-surface p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#171717]">
            {settings.language === 'ur' ? 'پرانے لین دین ریکارڈز' : 'Earlier Ledger Records'}
          </h3>
          <div className="divide-y divide-[#E8F5EC]">
            {legacyTx.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171717] truncate">{tx.description}</p>
                  <p className="text-xs text-[#777777] tabular-nums">{tx.date}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-[#087A43] tabular-nums">
                    +{formatMoney(tx.amount, tx.currency, settings.hideBalances)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTx(tx)}
                    className="min-h-[34px] min-w-[34px] rounded-lg text-[#777777] hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                    aria-label={t.delete}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
