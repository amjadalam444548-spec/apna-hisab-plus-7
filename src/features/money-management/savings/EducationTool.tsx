import { useState } from 'react';
import { ArrowLeft, GraduationCap, Plus, Trash2 } from 'lucide-react';
import type {
  AppSettings,
  EducationProfile,
  SavingsEntry,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../../../core/types/types';
import { getTranslations } from '../../../core/config/i18n';
import { formatMoney } from '../../../services/calculations/accounting';
import { computeSavingsGoalSummary } from '../../../services/calculations/savingsAccounting';
import { SavingsGoalManager } from './SavingsGoalManager';

interface EducationToolProps {
  settings: AppSettings;
  educationProfile: EducationProfile;
  goals: SavingsGoal[];
  savingsEntries: SavingsEntry[];
  transactions: Transaction[];
  onBack: () => void;
  onSaveEducationProfile: (ep: EducationProfile) => void;
  onSaveGoal: (goal: SavingsGoal) => void | Promise<void>;
  onSaveSavingsEntry: (entry: SavingsEntry) => void | Promise<void>;
  onDeleteSavingsEntry: (entry: SavingsEntry) => void;
  onAddEducationTx: (type: TransactionType, category: string) => void;
  onDeleteTx: (tx: Transaction) => void;
}

/**
 * Education page with isolated Education Fund savings manager (`SavingsGoalManager`)
 * plus student profile and tuition/books/transport expense logging.
 */
export function EducationTool({
  settings,
  educationProfile,
  goals,
  savingsEntries,
  transactions,
  onBack,
  onSaveEducationProfile,
  onSaveGoal,
  onSaveSavingsEntry,
  onDeleteSavingsEntry,
  onAddEducationTx,
  onDeleteTx,
}: EducationToolProps) {
  const t = getTranslations(settings.language);
  const eduGoal = goals.find((g) => g.id === 'education')!;
  const [editing, setEditing] = useState(false);
  const [studentName, setStudentName] = useState(educationProfile.studentName);
  const [institution, setInstitution] = useState(educationProfile.institution);
  const [viewTab, setViewTab] = useState<'savings' | 'expenses'>('savings');

  const eduTx = transactions.filter(
    (tx) => tx.currency === settings.currency && tx.tool === 'education'
  );
  const eduExpenses = eduTx.filter((tx) => tx.type === 'expense');
  const totalExpenses = eduExpenses.reduce((sum, tx) => sum + tx.amount, 0);
  const savingsSummary = computeSavingsGoalSummary(eduGoal, savingsEntries, settings.currency);

  const handleSaveProfile = () => {
    onSaveEducationProfile({
      studentName: studentName.trim(),
      institution: institution.trim(),
      savingsTarget: eduGoal.targetAmount,
      currency: settings.currency,
      updatedAt: Date.now(),
    });
    setEditing(false);
  };

  const quickActions: { label: string; type: TransactionType; cat: string; accent?: boolean }[] = [
    { label: t.feeRecord, type: 'expense', cat: 'Tuition Fee', accent: true },
    { label: t.booksStationery, type: 'expense', cat: 'Books & Stationery' },
    { label: t.transport, type: 'expense', cat: 'Transport' },
    { label: t.otherEducation, type: 'expense', cat: 'Other Education' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
            <GraduationCap className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#171717] truncate">
              {educationProfile.studentName || t.educationTitle}
            </h1>
            <p className="text-xs text-[#777777] truncate">
              {educationProfile.institution || t.educationTitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setStudentName(educationProfile.studentName);
            setInstitution(educationProfile.institution);
            setEditing((v) => !v);
          }}
          className="min-h-[40px] px-3 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <GraduationCap className="w-4 h-4" />
          <span>{editing ? t.cancel : t.edit}</span>
        </button>
      </div>

      {editing && (
        <div className="card-surface p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {t.studentName}
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {t.institutionName}
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveProfile}
            className="min-h-[42px] px-5 rounded-xl bg-[#087A43] text-white text-sm font-bold cursor-pointer"
          >
            {t.save}
          </button>
        </div>
      )}

      {/* Mode Switch: Education Fund (Savings) | Fees & Expenses */}
      <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setViewTab('savings')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            viewTab === 'savings' ? 'bg-white text-[#087A43] shadow-sm' : 'text-[#777777]'
          }`}
        >
          {settings.language === 'ur' ? 'تعلیمی بچت فنڈ' : 'Education Savings'}
        </button>
        <button
          type="button"
          onClick={() => setViewTab('expenses')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            viewTab === 'expenses' ? 'bg-white text-[#087A43] shadow-sm' : 'text-[#777777]'
          }`}
        >
          {settings.language === 'ur' ? 'فیس و اخراجات' : 'Fees & Expenses'}
        </button>
      </div>

      {viewTab === 'savings' ? (
        <SavingsGoalManager
          goal={eduGoal}
          entries={savingsEntries}
          currency={settings.currency}
          lang={settings.language}
          hideBalances={settings.hideBalances}
          onSaveGoal={onSaveGoal}
          onSaveEntry={onSaveSavingsEntry}
          onDeleteEntry={onDeleteSavingsEntry}
        />
      ) : (
        <>
          <div className="card-surface p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3.5">
                <p className="text-xs font-medium text-[#087A43]">{t.totalSaved}</p>
                <p className="text-lg font-bold text-[#087A43] tabular-nums mt-1">
                  {formatMoney(savingsSummary.totalSaved, settings.currency, settings.hideBalances)}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3.5">
                <p className="text-xs font-medium text-[#777777]">{t.totalExpenses}</p>
                <p className="text-lg font-bold text-[#171717] tabular-nums mt-1">
                  {formatMoney(totalExpenses, settings.currency, settings.hideBalances)}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3.5 col-span-2 lg:col-span-1">
                <p className="text-xs font-medium text-[#777777]">{t.remainingBudget}</p>
                <p
                  className={`text-lg font-bold tabular-nums mt-1 ${
                    savingsSummary.totalSaved - totalExpenses >= 0
                      ? 'text-[#087A43]'
                      : 'text-[#F97316]'
                  }`}
                >
                  {formatMoney(
                    savingsSummary.totalSaved - totalExpenses,
                    settings.currency,
                    settings.hideBalances
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {quickActions.map((act) => (
                <button
                  key={act.cat}
                  type="button"
                  onClick={() => onAddEducationTx(act.type, act.cat)}
                  className={`min-h-[42px] px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                    act.accent
                      ? 'bg-[#F97316] hover:bg-[#EA580C] text-white'
                      : 'bg-[#E8F5EC] hover:bg-[#d8eedf] border border-[#C4E2D2] text-[#087A43]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{act.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card-surface p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#171717]">{t.history}</h2>
            {eduExpenses.length === 0 ? (
              <p className="text-xs text-[#777777] py-3">{t.noTransactions}</p>
            ) : (
              <div className="divide-y divide-[#E8F5EC]">
                {eduExpenses.map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#171717] truncate">
                        {tx.description}
                      </p>
                      <p className="text-xs text-[#777777] tabular-nums">
                        {tx.category} · {tx.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-[#F97316] tabular-nums">
                        -{formatMoney(tx.amount, tx.currency, settings.hideBalances)}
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
            )}
          </div>
        </>
      )}
    </div>
  );
}
