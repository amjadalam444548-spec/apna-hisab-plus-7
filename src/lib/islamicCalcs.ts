/**
 * Pure calculation utilities for Hajj wa Zakat tools:
 * - Zakat (2.5% when net zakatable assets >= selected Nisab)
 * - Fitrana (household members × selected food category rate)
 * - Qurbani (goat, cow total, cow 7 shares, individual share)
 * - Sadqa / Kaffara / Nazar
 *
 * All reference amounts are initial configurable estimates — never presented
 * as universal religious rulings or permanent official market rates.
 */

export const GOLD_NISAB_GRAMS = 87.48; // 7.5 Tola approx (classical Hanafi/standard ref)
export const SILVER_NISAB_GRAMS = 612.36; // 52.5 Tola approx

export interface HajjUmrahReferencePackages {
  hajjGovPkr: number;
  hajjPrivatePkr: number;
  umrah14DaysPkr: number;
  umrah21DaysPkr: number;
  sarToPkrRef: number;
}

export const INITIAL_HAJJ_UMRAH_REFS: HajjUmrahReferencePackages = {
  hajjGovPkr: 1_075_000,
  hajjPrivatePkr: 1_400_000,
  umrah14DaysPkr: 235_000,
  umrah21DaysPkr: 290_000,
  sarToPkrRef: 74.85,
};

export interface ZakatInput {
  cash: number;
  bankBalance: number;
  goldValue: number;
  silverValue: number;
  businessAssets: number;
  receivables: number;
  liabilities: number;
  nisabThreshold: number;
}

export interface ZakatResult {
  totalAssets: number;
  deductibleLiabilities: number;
  netZakatableWealth: number;
  nisabThreshold: number;
  isEligible: boolean;
  zakatDue: number;
}

export function calculateZakat(input: ZakatInput): ZakatResult {
  const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
  const totalAssets =
    safe(input.cash) +
    safe(input.bankBalance) +
    safe(input.goldValue) +
    safe(input.silverValue) +
    safe(input.businessAssets) +
    safe(input.receivables);
  const deductibleLiabilities = safe(input.liabilities);
  const netZakatableWealth = Math.max(0, totalAssets - deductibleLiabilities);
  const nisabThreshold = safe(input.nisabThreshold);
  const isEligible = nisabThreshold > 0 && netZakatableWealth >= nisabThreshold;
  const zakatDue = isEligible ? Math.round(netZakatableWealth * 0.025 * 100) / 100 : 0;

  return {
    totalAssets,
    deductibleLiabilities,
    netZakatableWealth,
    nisabThreshold,
    isEligible,
    zakatDue,
  };
}

export type FitranaCategory = 'wheat' | 'barley' | 'dates' | 'raisins' | 'custom';

export interface FitranaPreset {
  id: FitranaCategory;
  labelEn: string;
  labelUr: string;
  defaultRatePkr: number;
  measureEn: string;
  measureUr: string;
}

export const FITRANA_PRESETS: FitranaPreset[] = [
  { id: 'wheat', labelEn: 'Wheat (Atta)', labelUr: 'گندم (آٹا)', defaultRatePkr: 300, measureEn: '~2 kg ref', measureUr: 'تقریباً 2 کلو' },
  { id: 'barley', labelEn: 'Barley (Jau)', labelUr: 'جو', defaultRatePkr: 600, measureEn: '~3.5 kg ref', measureUr: 'تقریباً 3.5 کلو' },
  { id: 'dates', labelEn: 'Dates (Khajoor)', labelUr: 'کھجور', defaultRatePkr: 2400, measureEn: '~3.5 kg ref', measureUr: 'تقریباً 3.5 کلو' },
  { id: 'raisins', labelEn: 'Raisins (Kishmish)', labelUr: 'کشمش', defaultRatePkr: 4400, measureEn: '~3.5 kg ref', measureUr: 'تقریباً 3.5 کلو' },
  { id: 'custom', labelEn: 'Custom Rate', labelUr: 'دستی ریٹ', defaultRatePkr: 300, measureEn: 'Per person', measureUr: 'فی فرد' },
];

export function calculateFitrana(members: number, ratePerPerson: number): number {
  const m = Math.max(0, Math.floor(Number.isFinite(members) ? members : 0));
  const r = Math.max(0, Number.isFinite(ratePerPerson) ? ratePerPerson : 0);
  return Math.round(m * r * 100) / 100;
}

export interface QurbaniResult {
  goatTotal: number;
  cowTotal: number;
  perCowShare: number;
  selectedSharesTotal: number;
  grandTotal: number;
}

export function calculateQurbani(params: {
  goatCount: number;
  goatPrice: number;
  cowCount: number;
  cowPrice: number;
  individualShares: number;
  singleCowReferencePrice: number;
}): QurbaniResult {
  const pos = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
  const goatTotal = Math.floor(pos(params.goatCount)) * pos(params.goatPrice);
  const cowTotal = Math.floor(pos(params.cowCount)) * pos(params.cowPrice);
  const perCowShare = pos(params.singleCowReferencePrice) / 7;
  const selectedSharesTotal = Math.floor(pos(params.individualShares)) * perCowShare;
  return {
    goatTotal: Math.round(goatTotal * 100) / 100,
    cowTotal: Math.round(cowTotal * 100) / 100,
    perCowShare: Math.round(perCowShare * 100) / 100,
    selectedSharesTotal: Math.round(selectedSharesTotal * 100) / 100,
    grandTotal: Math.round((goatTotal + cowTotal + selectedSharesTotal) * 100) / 100,
  };
}

export function calculateSadqaKhairat(params: {
  sadqaAmount: number;
  kaffaraDays: number;
  kaffaraRatePerDay: number;
  nazarAmount: number;
}): { sadqa: number; kaffara: number; nazar: number; total: number } {
  const pos = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
  const sadqa = pos(params.sadqaAmount);
  const kaffara = Math.floor(pos(params.kaffaraDays)) * pos(params.kaffaraRatePerDay);
  const nazar = pos(params.nazarAmount);
  return {
    sadqa: Math.round(sadqa * 100) / 100,
    kaffara: Math.round(kaffara * 100) / 100,
    nazar: Math.round(nazar * 100) / 100,
    total: Math.round((sadqa + kaffara + nazar) * 100) / 100,
  };
}
