import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  HandHeart,
  Info,
  Landmark,
  Scale,
  Users,
} from 'lucide-react';
import type { AppSettings, RatesState, RouteId } from '../../core/types/types';
import { formatMoney, TOLA_TO_GRAMS } from '../../services/calculations/accounting';
import { formatRelativeTime, getUsdToCurrencyRate } from '../../services/rates/rates';
import { getCachedRatesJson, loadRatesJson, type HajjRatesInfo, type UmrahRatesInfo } from '../../services/rates/ratesJson';
import {
  calculateFitrana,
  calculateQurbani,
  calculateSadqaKhairat,
  calculateZakat,
  FITRANA_PRESETS,
  GOLD_NISAB_GRAMS,
  INITIAL_HAJJ_UMRAH_REFS,
  SILVER_NISAB_GRAMS,
  type FitranaCategory,
} from '../../services/calculations/islamicCalcs';

type IslamicTab = 'hajj_umrah' | 'zakat' | 'fitrana' | 'qurbani' | 'sadqa';

interface HajjZakatToolProps {
  settings: AppSettings;
  rates: RatesState;
  onBack: () => void;
  onNavigate: (route: RouteId) => void;
}

/**
 * HAJJ WA ZAKAT — Temporary calculation & planning tool (Home section).
 * Contains 5 options: Hajj & Umrah, Zakat, Fitrana, Qurbani, Sadqa / Khairat.
 * Never saves transactions automatically into Goals or balances.
 */
export function HajjZakatTool({
  settings,
  rates,
  onBack,
  onNavigate,
}: HajjZakatToolProps) {
  const isUr = settings.language === 'ur';
  const [tab, setTab] = useState<IslamicTab>('hajj_umrah');

  // Live SAR → PKR rate when available, else clearly labeled initial reference 74.85
  const usdToPkr = getUsdToCurrencyRate(rates, 'PKR');
  const usdToSar = getUsdToCurrencyRate(rates, 'SAR');
  const liveSarToPkr = usdToPkr > 0 && usdToSar > 0 ? usdToPkr / usdToSar : 0;
  const sarToPkr = liveSarToPkr > 0 ? liveSarToPkr : INITIAL_HAJJ_UMRAH_REFS.sarToPkrRef;
  const sarIsLive = liveSarToPkr > 0 && !rates.fxMeta?.isStale;

  // Latest Gold Nisab automatically computed from official 24K Gold API rate per tola
  const gold24kPerTola = rates.goldSarafa24kPkrPerTola?.value ?? 0;
  const goldPkrPerGram = gold24kPerTola > 0 ? gold24kPerTola / TOLA_TO_GRAMS : 0;
  const goldNisabEstPkr = goldPkrPerGram > 0 ? Math.round(goldPkrPerGram * GOLD_NISAB_GRAMS) : 0;

  // 1. Hajj & Umrah packages loaded from public/rates.json
  const cachedJson = getCachedRatesJson();
  const [hajjInfo, setHajjInfo] = useState<HajjRatesInfo | null>(() => cachedJson?.hajj ?? null);
  const [umrahInfo, setUmrahInfo] = useState<UmrahRatesInfo | null>(() => cachedJson?.umrah ?? null);
  const [hajjGov, setHajjGov] = useState(
    String(cachedJson?.hajj?.totalCostPkr ?? INITIAL_HAJJ_UMRAH_REFS.hajjGovPkr)
  );
  const [hajjPrivate, setHajjPrivate] = useState(String(INITIAL_HAJJ_UMRAH_REFS.hajjPrivatePkr));
  const [umrah14, setUmrah14] = useState(
    String(cachedJson?.umrah?.startingPackagePkr ?? INITIAL_HAJJ_UMRAH_REFS.umrah14DaysPkr)
  );
  const [umrah21, setUmrah21] = useState(String(INITIAL_HAJJ_UMRAH_REFS.umrah21DaysPkr));

  useEffect(() => {
    let active = true;
    void loadRatesJson(false).then((data) => {
      if (!active || !data) return;
      if (data.hajj) {
        setHajjInfo(data.hajj);
        if (data.hajj.totalCostPkr > 0) setHajjGov(String(data.hajj.totalCostPkr));
      }
      if (data.umrah) {
        setUmrahInfo(data.umrah);
        if (data.umrah.startingPackagePkr > 0) setUmrah14(String(data.umrah.startingPackagePkr));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // 2. Zakat state
  const [zCash, setZCash] = useState('0');
  const [zBank, setZBank] = useState('0');
  const [zGold, setZGold] = useState('0');
  const [zSilver, setZSilver] = useState('0');
  const [zBiz, setZBiz] = useState('0');
  const [zReceivable, setZReceivable] = useState('0');
  const [zLiability, setZLiability] = useState('0');
  const [nisabMode, setNisabMode] = useState<'gold' | 'silver' | 'custom'>('silver');
  const [customNisab, setCustomNisab] = useState('150000');

  const activeNisab = useMemo(() => {
    if (nisabMode === 'gold') return goldNisabEstPkr > 0 ? goldNisabEstPkr : Number(customNisab) || 0;
    return Math.max(0, Number(customNisab) || 0);
  }, [nisabMode, goldNisabEstPkr, customNisab]);

  const zakatResult = useMemo(
    () =>
      calculateZakat({
        cash: Number(zCash) || 0,
        bankBalance: Number(zBank) || 0,
        goldValue: Number(zGold) || 0,
        silverValue: Number(zSilver) || 0,
        businessAssets: Number(zBiz) || 0,
        receivables: Number(zReceivable) || 0,
        liabilities: Number(zLiability) || 0,
        nisabThreshold: activeNisab,
      }),
    [zCash, zBank, zGold, zSilver, zBiz, zReceivable, zLiability, activeNisab]
  );

  // 3. Fitrana state
  const [members, setMembers] = useState('4');
  const [fitranaCategory, setFitranaCategory] = useState<FitranaCategory>('wheat');
  const [fitranaRate, setFitranaRate] = useState(String(FITRANA_PRESETS[0].defaultRatePkr));
  const totalFitrana = calculateFitrana(Number(members) || 0, Number(fitranaRate) || 0);

  // 4. Qurbani state
  const [goatCount, setGoatCount] = useState('0');
  const [goatPrice, setGoatPrice] = useState('55000');
  const [cowCount, setCowCount] = useState('0');
  const [cowPrice, setCowPrice] = useState('210000');
  const [individualShares, setIndividualShares] = useState('1');
  const [singleCowShareBase, setSingleCowShareBase] = useState('210000');
  const qurbaniResult = useMemo(
    () =>
      calculateQurbani({
        goatCount: Number(goatCount) || 0,
        goatPrice: Number(goatPrice) || 0,
        cowCount: Number(cowCount) || 0,
        cowPrice: Number(cowPrice) || 0,
        individualShares: Number(individualShares) || 0,
        singleCowReferencePrice: Number(singleCowShareBase) || 0,
      }),
    [goatCount, goatPrice, cowCount, cowPrice, individualShares, singleCowShareBase]
  );

  // 5. Sadqa / Kaffara / Nazar state
  const [sadqaAmount, setSadqaAmount] = useState('0');
  const [kaffaraDays, setKaffaraDays] = useState('0');
  const [kaffaraRate, setKaffaraRate] = useState('300');
  const [nazarAmount, setNazarAmount] = useState('0');
  const charityResult = useMemo(
    () =>
      calculateSadqaKhairat({
        sadqaAmount: Number(sadqaAmount) || 0,
        kaffaraDays: Number(kaffaraDays) || 0,
        kaffaraRatePerDay: Number(kaffaraRate) || 0,
        nazarAmount: Number(nazarAmount) || 0,
      }),
    [sadqaAmount, kaffaraDays, kaffaraRate, nazarAmount]
  );

  const tabs: { id: IslamicTab; labelEn: string; labelUr: string; icon: typeof Landmark }[] = [
    { id: 'hajj_umrah', labelEn: 'Hajj & Umrah', labelUr: 'حج و عمرہ', icon: Landmark },
    { id: 'zakat', labelEn: 'Zakat', labelUr: 'زکوٰۃ', icon: Scale },
    { id: 'fitrana', labelEn: 'Fitrana', labelUr: 'فطرانہ', icon: Users },
    { id: 'qurbani', labelEn: 'Qurbani', labelUr: 'قربانی', icon: Calculator },
    { id: 'sadqa', labelEn: 'Sadqa / Khairat', labelUr: 'صدقہ / خیرات', icon: HandHeart },
  ];

  const inputClass =
    'w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm font-bold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]';

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5F0] cursor-pointer shrink-0"
          aria-label={isUr ? 'واپس' : 'Back'}
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <div className="w-10 h-10 rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
          <Landmark className="w-5 h-5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-extrabold text-[#171717] truncate">
            {isUr ? 'حج و زکوٰۃ' : 'HAJJ WA ZAKAT'}
          </h1>
          <p className="text-xs text-[#777777]">
            {isUr
              ? 'حج، عمرہ، زکوٰۃ، فطرانہ، قربانی اور صدقہ کیلکولیٹر'
              : 'Hajj & Umrah, Zakat, Fitrana, Qurbani & Sadqa Calculators'}
          </p>
        </div>
      </div>

      {/* 5-Option Horizontal Scroll Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar p-1 bg-[#E8F5F0] rounded-xl border border-[#C4E2D2]">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active ? 'bg-white text-[#087A43] shadow-sm' : 'text-[#777777] hover:text-[#171717]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{isUr ? item.labelUr : item.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* 1. HAJJ & UMRAH */}
      {tab === 'hajj_umrah' && (
        <div className="space-y-4">
          <section className="rounded-2xl bg-[#E8F5F0] border border-[#C4E2D2] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#087A43]">
                {isUr ? 'سعودی ریال شرح تبادلہ' : 'SAR Exchange Rate Reference'}
              </p>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white border border-[#C4E2D2] text-[#087A43]">
                {sarIsLive ? (isUr ? 'لائیو API' : 'Live API') : (isUr ? 'ابتدائی ریفرنس' : 'Initial Reference')}
              </span>
            </div>
            <p className="text-xl font-extrabold text-[#171717] tabular-nums">
              1 SAR = {sarToPkr.toFixed(2)} PKR
            </p>
            <p className="text-[11px] text-[#777777]">
              {liveSarToPkr > 0 && rates.fxMeta
                ? `${rates.fxMeta.sourceName} · ${formatRelativeTime(rates.fxMeta.fetchedAt, settings.language)}`
                : isUr
                  ? 'ابتدائی ریفرنس ریٹ (1 SAR = 74.85 PKR) — لائیو API دستیاب ہونے پر خودکار اپڈیٹ ہو گا۔'
                  : 'Initial reference value (1 SAR = 74.85 PKR) — automatically updates when live FX API responds.'}
            </p>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* HAJJ */}
            <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 space-y-3">
              <h2 className="text-base font-bold text-[#087A43]">{isUr ? 'حج پیکجز (ریفرنس)' : 'HAJJ (Reference Estimates)'}</h2>
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    {isUr ? 'سرکاری حج (PKR)' : 'Government Hajj (PKR)'}
                  </label>
                  <input type="number" min="0" value={hajjGov} onChange={(e) => setHajjGov(e.target.value)} className={inputClass} />
                  <p className="text-[11px] text-[#087A43] tabular-nums mt-0.5">
                    ≈ SAR {sarToPkr > 0 ? Math.round((Number(hajjGov) || 0) / sarToPkr).toLocaleString() : '—'}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    {isUr ? 'پرائیویٹ حج (PKR)' : 'Private Hajj (PKR)'}
                  </label>
                  <input type="number" min="0" value={hajjPrivate} onChange={(e) => setHajjPrivate(e.target.value)} className={inputClass} />
                  <p className="text-[11px] text-[#087A43] tabular-nums mt-0.5">
                    ≈ SAR {sarToPkr > 0 ? Math.round((Number(hajjPrivate) || 0) / sarToPkr).toLocaleString() : '—'}
                  </p>
                </div>
                {hajjInfo && (
                  <div className="pt-2 border-t border-[#E8F5F0] text-[11px] text-[#4B5563] space-y-0.5 tabular-nums">
                    <p>
                      <strong className="text-[#087A43]">{isUr ? 'سال:' : 'Year:'}</strong> {hajjInfo.year}
                      {hajjInfo.isPreviousYear
                        ? isUr
                          ? ' (پچھلے سال کا ریٹ — نیا اعلان نہیں ہوا)'
                          : ' (Previous year rate)'
                        : ''}
                    </p>
                    <p>
                      <strong className="text-[#087A43]">{isUr ? 'درخواست کی آخری تاریخ:' : 'Last Date to Apply:'}</strong>{' '}
                      {hajjInfo.lastDateToApply || (isUr ? 'اعلان ہونا باقی' : 'Not announced yet')}
                    </p>
                    <p>
                      <strong className="text-[#087A43]">{isUr ? 'قرعہ اندازی کی تاریخ:' : 'Balloting Date:'}</strong>{' '}
                      {hajjInfo.ballotingDate || (isUr ? 'اعلان ہونا باقی' : 'Not announced yet')}
                    </p>
                    <p className="text-[10.5px] text-[#6B7280]">
                      {isUr ? 'ماخذ: mora.gov.pk' : 'Source: mora.gov.pk'}
                      {hajjInfo.date ? ` · ${hajjInfo.date}` : ''}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* UMRAH */}
            <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 space-y-3">
              <h2 className="text-base font-bold text-[#087A43]">{isUr ? 'عمرہ پیکجز (ریفرنس)' : 'UMRAH (Reference Estimates)'}</h2>
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    {isUr ? '14 دن عمرہ (PKR)' : '14 Days Umrah (PKR)'}
                  </label>
                  <input type="number" min="0" value={umrah14} onChange={(e) => setUmrah14(e.target.value)} className={inputClass} />
                  <p className="text-[11px] text-[#087A43] tabular-nums mt-0.5">
                    ≈ SAR {sarToPkr > 0 ? Math.round((Number(umrah14) || 0) / sarToPkr).toLocaleString() : '—'}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    {isUr ? '21 دن عمرہ (PKR)' : '21 Days Umrah (PKR)'}
                  </label>
                  <input type="number" min="0" value={umrah21} onChange={(e) => setUmrah21(e.target.value)} className={inputClass} />
                  <p className="text-[11px] text-[#087A43] tabular-nums mt-0.5">
                    ≈ SAR {sarToPkr > 0 ? Math.round((Number(umrah21) || 0) / sarToPkr).toLocaleString() : '—'}
                  </p>
                </div>
                {umrahInfo && (
                  <div className="pt-2 border-t border-[#E8F5F0] text-[11px] text-[#4B5563] space-y-0.5">
                    <p className="tabular-nums">
                      <strong className="text-[#087A43]">{isUr ? 'ابتدائی پیکج:' : 'Starting Package:'}</strong>{' '}
                      PKR {umrahInfo.startingPackagePkr.toLocaleString('en-PK')} ({umrahInfo.date})
                    </p>
                    <p className="text-[10.5px] text-[#6B7280]">
                      {isUr ? umrahInfo.noteUr : umrahInfo.noteEn}
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('hajj')}
            className="w-full min-h-[46px] rounded-xl bg-[#FF7A00] hover:bg-[#EA6D00] text-white text-sm font-bold cursor-pointer"
          >
            {isUr ? 'حج و عمرہ بچت ٹریکر کھولیں' : 'Open Hajj & Umrah Savings Tracker'}
          </button>

          <p className="text-[11px] text-[#777777] flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#087A43] shrink-0 mt-0.5" />
            <span>
              {isUr
                ? 'یہ پیکج قیمتیں ابتدائی ریفرنس تخمینے ہیں، مستقل سرکاری ریٹ نہیں۔ اصل قیمتیں وزارتِ مذہبی امور یا ٹور آپریٹر سے تصدیق کریں۔'
                : 'These package amounts are initial reference estimates, not permanent official quotes. Verify current costs with official authorities or tour operators.'}
            </span>
          </p>
        </div>
      )}

      {/* 2. ZAKAT */}
      {tab === 'zakat' && (
        <div className="space-y-4">
          <section className="rounded-2xl bg-[#E8F5F0] border border-[#C4E2D2] p-4 sm:p-5 space-y-2">
            <p className="text-xs font-bold text-[#087A43]">
              {isUr ? 'اندازاً واجب زکوٰۃ (2.5%)' : 'Estimated Zakat Due (2.5%)'}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#171717] tabular-nums">
              {formatMoney(zakatResult.zakatDue, 'PKR')}
            </p>
            <p className="text-xs font-semibold text-[#087A43]">
              {zakatResult.isEligible
                ? isUr ? 'نصاب پورا ہے — 2.5% زکوٰۃ لاگو (شرعی شرائط کے مطابق)' : 'Eligible — Net wealth meets or exceeds selected Nisab'
                : isUr ? 'نصاب سے کم — فی الحال زکوٰۃ واجب نہیں' : 'Below selected Nisab threshold'}
            </p>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
                <p className="text-[10.5px] text-[#777777]">{isUr ? 'کل اثاثے' : 'Total Assets'}</p>
                <p className="text-xs font-bold tabular-nums">{formatMoney(zakatResult.totalAssets, 'PKR')}</p>
              </div>
              <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
                <p className="text-[10.5px] text-[#777777]">{isUr ? 'واجب الادا' : 'Liabilities'}</p>
                <p className="text-xs font-bold tabular-nums">{formatMoney(zakatResult.deductibleLiabilities, 'PKR')}</p>
              </div>
              <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
                <p className="text-[10.5px] text-[#777777]">{isUr ? 'خالص مال' : 'Net Wealth'}</p>
                <p className="text-xs font-bold text-[#087A43] tabular-nums">{formatMoney(zakatResult.netZakatableWealth, 'PKR')}</p>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'silver', en: `Silver (${SILVER_NISAB_GRAMS}g)`, ur: `چاندی (${SILVER_NISAB_GRAMS}g)` },
                  { id: 'gold', en: `Gold (${GOLD_NISAB_GRAMS}g)`, ur: `سونا (${GOLD_NISAB_GRAMS}g)` },
                  { id: 'custom', en: 'Custom Nisab', ur: 'دستی نصاب' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setNisabMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    nisabMode === m.id ? 'bg-[#087A43] text-white border-[#087A43]' : 'bg-[#E8F5F0] text-[#087A43] border-[#C4E2D2]'
                  }`}
                >
                  {isUr ? m.ur : m.en}
                </button>
              ))}
            </div>

            {nisabMode === 'gold' && goldNisabEstPkr > 0 ? (
              <p className="text-xs text-[#087A43] font-semibold">
                {isUr ? 'لائیو سونا نصاب تخمینہ:' : 'Live Gold Spot Nisab Estimate:'} {formatMoney(goldNisabEstPkr, 'PKR')}
              </p>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">
                  {isUr ? 'نصاب کی مالیت (PKR)' : 'Selected Nisab Threshold (PKR)'}
                </label>
                <input type="number" min="0" value={customNisab} onChange={(e) => setCustomNisab(e.target.value)} className={inputClass} />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'نقد رقم (Cash)' : 'Cash in Hand'}</label>
                <input type="number" min="0" value={zCash} onChange={(e) => setZCash(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'بینک بیلنس' : 'Bank Balance'}</label>
                <input type="number" min="0" value={zBank} onChange={(e) => setZBank(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'سونے کی مالیت' : 'Gold Value'}</label>
                <input type="number" min="0" value={zGold} onChange={(e) => setZGold(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'چاندی کی مالیت' : 'Silver Value'}</label>
                <input type="number" min="0" value={zSilver} onChange={(e) => setZSilver(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'کاروباری اثاثے / مال' : 'Business Assets / Stock'}</label>
                <input type="number" min="0" value={zBiz} onChange={(e) => setZBiz(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'قابلِ وصول رقوم' : 'Eligible Receivables'}</label>
                <input type="number" min="0" value={zReceivable} onChange={(e) => setZReceivable(e.target.value)} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#777777] mb-1">
                  {isUr ? 'منہا ہونے والے واجب الادا قرض / اخراجات' : 'Deductible Liabilities (under applicable rules)'}
                </label>
                <input type="number" min="0" value={zLiability} onChange={(e) => setZLiability(e.target.value)} className={inputClass} />
              </div>
            </div>
            <p className="text-[11px] text-[#777777]">
              {isUr
                ? 'نوٹ: نصاب اور قرض کی کٹوتی کے مسائل میں مکاتبِ فکر کی آرا مختلف ہو سکتی ہیں۔ حتمی حساب کے لیے مستند عالمِ دین سے مشورہ کریں۔'
                : 'Note: Scholarly opinions differ on gold vs. silver Nisab and deductible liabilities. Confirm final rulings with a qualified scholar.'}
            </p>
          </section>
        </div>
      )}

      {/* 3. FITRANA */}
      {tab === 'fitrana' && (
        <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] p-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#087A43]">{isUr ? 'کل فطرانہ' : 'Total Fitrana'}</p>
              <p className="text-2xl font-extrabold text-[#171717] tabular-nums">
                {formatMoney(totalFitrana, 'PKR')}
              </p>
            </div>
            <p className="text-xs font-semibold text-[#087A43] tabular-nums">
              {members} × {formatMoney(Number(fitranaRate) || 0, 'PKR')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'گھر کے افراد کی تعداد' : 'Household Members'}
              </label>
              <input type="number" min="0" value={members} onChange={(e) => setMembers(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'خوراک کی قسم' : 'Food Category'}
              </label>
              <select
                value={fitranaCategory}
                onChange={(e) => {
                  const cat = e.target.value as FitranaCategory;
                  setFitranaCategory(cat);
                  const preset = FITRANA_PRESETS.find((p) => p.id === cat);
                  if (preset && cat !== 'custom') setFitranaRate(String(preset.defaultRatePkr));
                }}
                className={inputClass}
              >
                {FITRANA_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isUr ? `${p.labelUr} (${p.measureUr})` : `${p.labelEn} (${p.measureEn})`}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'فی فرد شرح (PKR — اپنے شہر کے مطابق درج کریں)' : 'Per-Person Rate (PKR — adjust to local rate)'}
              </label>
              <input type="number" min="0" value={fitranaRate} onChange={(e) => setFitranaRate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <p className="text-[11px] text-[#777777]">
            {isUr
              ? 'فطرانہ کے مقامی ریٹس ہر سال اور شہر کے لحاظ سے تبدیل ہوتے ہیں۔ براہ کرم مقامی اعلان کردہ ریٹ درج کریں۔'
              : 'Local Fitrana rates vary annually by city and food commodity. Adjust per-person rate according to local announcements.'}
          </p>
        </section>
      )}

      {/* 4. QURBANI */}
      {tab === 'qurbani' && (
        <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? 'بکرا کل' : 'Goat Total'}</p>
              <p className="text-xs sm:text-sm font-bold tabular-nums">{formatMoney(qurbaniResult.goatTotal, 'PKR')}</p>
            </div>
            <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? 'گائے کل' : 'Cow Total'}</p>
              <p className="text-xs sm:text-sm font-bold tabular-nums">{formatMoney(qurbaniResult.cowTotal, 'PKR')}</p>
            </div>
            <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? '1 حصہ (÷7)' : '1 Share (÷7)'}</p>
              <p className="text-xs sm:text-sm font-bold text-[#087A43] tabular-nums">{formatMoney(qurbaniResult.perCowShare, 'PKR')}</p>
            </div>
            <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? 'مجموعی لاگت' : 'Grand Total'}</p>
              <p className="text-xs sm:text-sm font-extrabold text-[#FF7A00] tabular-nums">{formatMoney(qurbaniResult.grandTotal, 'PKR')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'بکروں کی تعداد' : 'Goat Count'}</label>
              <input type="number" min="0" value={goatCount} onChange={(e) => setGoatCount(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'فی بکرا قیمت (PKR)' : 'Price per Goat (PKR)'}</label>
              <input type="number" min="0" value={goatPrice} onChange={(e) => setGoatPrice(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'مکمل گائے کی تعداد' : 'Full Cow Count'}</label>
              <input type="number" min="0" value={cowCount} onChange={(e) => setCowCount(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'فی گائے قیمت (PKR)' : 'Price per Cow (PKR)'}</label>
              <input type="number" min="0" value={cowPrice} onChange={(e) => setCowPrice(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'حصوں کے لیے گائے کی قیمت (÷7)' : 'Cow Price for 7-Share Split'}</label>
              <input type="number" min="0" value={singleCowShareBase} onChange={(e) => setSingleCowShareBase(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'آپ کے حصوں کی تعداد' : 'Individual Shares Needed'}</label>
              <input type="number" min="0" value={individualShares} onChange={(e) => setIndividualShares(e.target.value)} className={inputClass} />
            </div>
          </div>
          <p className="text-xs font-semibold text-[#087A43] tabular-nums">
            {isUr ? 'منتخب حصوں کی رقم:' : 'Selected shares subtotal:'} {formatMoney(qurbaniResult.selectedSharesTotal, 'PKR')}
          </p>
        </section>
      )}

      {/* 5. SADQA / KHAIRAT */}
      {tab === 'sadqa' && (
        <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? 'صدقہ' : 'Sadqa'}</p>
              <p className="text-xs sm:text-sm font-bold tabular-nums">{formatMoney(charityResult.sadqa, 'PKR')}</p>
            </div>
            <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? 'کفارہ' : 'Kaffara'}</p>
              <p className="text-xs sm:text-sm font-bold tabular-nums">{formatMoney(charityResult.kaffara, 'PKR')}</p>
            </div>
            <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? 'نذر' : 'Nazar'}</p>
              <p className="text-xs sm:text-sm font-bold tabular-nums">{formatMoney(charityResult.nazar, 'PKR')}</p>
            </div>
            <div className="bg-white border border-[#C4E2D2] rounded-xl p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? 'مجموعی' : 'Total'}</p>
              <p className="text-xs sm:text-sm font-extrabold text-[#087A43] tabular-nums">{formatMoney(charityResult.total, 'PKR')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'صدقہ رقم (PKR)' : 'Sadqa Amount (PKR)'}</label>
              <input type="number" min="0" value={sadqaAmount} onChange={(e) => setSadqaAmount(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'نذر رقم (PKR)' : 'Nazar Amount (PKR)'}</label>
              <input type="number" min="0" value={nazarAmount} onChange={(e) => setNazarAmount(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'کفارہ دن / تعداد' : 'Kaffara Days / Units'}</label>
              <input type="number" min="0" value={kaffaraDays} onChange={(e) => setKaffaraDays(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">{isUr ? 'فی دن کفارہ ریٹ (PKR)' : 'Kaffara Rate per Day (PKR)'}</label>
              <input type="number" min="0" value={kaffaraRate} onChange={(e) => setKaffaraRate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <p className="text-[11px] text-[#777777]">
            {isUr
              ? 'کفارہ اور نذر کے احکام و مقدار میں اختلاف ممکن ہے۔ براہ کرم اپنے مسلک کے مطابق مستند عالم سے تصدیق کریں۔'
              : 'Rates and eligibility for Kaffara and Nazar vary by scholarly opinion and local food prices. Select applicable local rates.'}
          </p>
        </section>
      )}
    </div>
  );
}
