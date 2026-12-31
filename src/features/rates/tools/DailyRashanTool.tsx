import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Apple,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Flame,
  Heart,
  Leaf,
  MapPin,
  Menu,
  MessageCircle,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { AppSettings, RatesState } from '../../../core/types/types';
import { ApnaHisabLogo } from '../../../core/components/ApnaHisabLogo';
import { formatLocalDateTime } from '../../dashboard/home/BalanceHeroCard';
import {
  buildGasBijliShareText,
  buildOfficialGasBijliRates,
  buildPhalShareText,
  buildSabziShareText,
  formatCadenceLabel,
  loadRashanFavorites,
  loadSavedRashanCity,
  RASHAN_CITIES,
  RASHAN_ITEMS,
  resolveRashanRate,
  saveRashanCity,
  saveRashanFavorites,
  type RashanCategoryId,
  type RashanCity,
  type RashanItem,
  type RashanRateRecord,
} from '../../../services/rates/dailyRashan';
import {
  buildRatesByCityFromJson,
  getCachedRatesJson,
  loadRatesJson,
  type RatesJsonPayload,
} from '../../../services/rates/ratesJson';
import { fetchFirestoreRates } from '../../../services/rates/firestoreRates';
import { RashanRatesView } from './RashanRatesView';
import { SabziRatesView } from './SabziRatesView';
import { PhalRatesView } from './PhalRatesView';
import { GasBijliRatesView } from './GasBijliRatesView';
import sabziImg from '../../../assets/images/rashan_sabzi_1798418966297.jpg';
import phalImg from '../../../assets/images/rashan_phal_1798418965712.jpg';
import gasBijliImg from '../../../assets/images/rashan_gas_bijli_1798418966638.jpg';
import rashanImg from '../../../assets/images/rashan_atta_grains_1798418967390.jpg';

type RashanTab = 'home' | 'rates' | 'favorites';

interface DailyRashanToolProps {
  settings: AppSettings;
  rates?: RatesState;
  onRefreshRates?: (force?: boolean) => void;
  onBack: () => void;
  onToggleLanguage: () => void;
  onOpenMenu: () => void;
}

interface CategoryMeta {
  id: RashanCategoryId;
  title: string;
  subtitle: string;
  ctaLabel: string;
  image: string;
  imageAlt: string;
  icon: LucideIcon;
  iconColorClass: string;
  ctaTextClass: string;
  ctaBgClass: string;
  fallbackGradient: string;
}

const CATEGORY_META: CategoryMeta[] = [
  {
    id: 'sabzi',
    title: 'Sabzi',
    subtitle: 'Taza Sabziyan',
    ctaLabel: 'Aaj ke Rate',
    image: sabziImg,
    imageAlt: 'Fresh Pakistani vegetables including spinach, chillies, tomatoes and carrots',
    icon: Leaf,
    iconColorClass: 'text-[#119B4A]',
    ctaTextClass: 'text-[#0E8D43]',
    ctaBgClass: 'bg-[#F1F9EE]',
    fallbackGradient: 'from-[#166534] to-[#15803D]',
  },
  {
    id: 'phal',
    title: 'Phal',
    subtitle: 'Tazeen o Masoor Phal',
    ctaLabel: 'Aaj ke Rate',
    image: phalImg,
    imageAlt: 'Fresh ripe fruits including oranges, pomegranates, mangoes and apples',
    icon: Apple,
    iconColorClass: 'text-[#F97316]',
    ctaTextClass: 'text-[#C26A0E]',
    ctaBgClass: 'bg-[#FFF5DE]',
    fallbackGradient: 'from-[#9A3412] to-[#EA580C]',
  },
  {
    id: 'gas_bijli',
    title: 'Gas Bijli',
    subtitle: 'Gas, Bijli, LPG Rates',
    ctaLabel: 'Aaj ke Rate',
    image: gasBijliImg,
    imageAlt: 'Blue gas stove flame beside a glowing incandescent light bulb',
    icon: Flame,
    iconColorClass: 'text-[#1677C8]',
    ctaTextClass: 'text-[#1565A8]',
    ctaBgClass: 'bg-[#EDF5FD]',
    fallbackGradient: 'from-[#1E3A5F] to-[#1D4ED8]',
  },
  {
    id: 'rashan',
    title: 'Rashan',
    subtitle: 'Atta, Cheeni, Dal, Ghee',
    ctaLabel: 'Aaj ke Rate',
    image: rashanImg,
    imageAlt: 'Burlap sack of wheat flour surrounded by golden wheat stalks and grains',
    icon: Wheat,
    iconColorClass: 'text-[#B48124]',
    ctaTextClass: 'text-[#92621A]',
    ctaBgClass: 'bg-[#FDF4DE]',
    fallbackGradient: 'from-[#78350F] to-[#B45309]',
  },
];

const CATEGORY_MAP = Object.fromEntries(CATEGORY_META.map((c) => [c.id, c])) as Record<
  RashanCategoryId,
  CategoryMeta
>;

export function DailyRashanTool({
  settings,
  rates,
  onRefreshRates,
  onBack,
  onToggleLanguage,
  onOpenMenu,
}: DailyRashanToolProps) {
  const [selectedCity, setSelectedCity] = useState<RashanCity>(() => loadSavedRashanCity());
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<RashanTab>('home');
  const [activeCategory, setActiveCategory] = useState<RashanCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => loadRashanFavorites());
  const [now, setNow] = useState<Date>(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [shareOpen, setShareOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [ratesJson, setRatesJson] = useState<RatesJsonPayload | null>(() => getCachedRatesJson());
  const [firestoreRates, setFirestoreRates] = useState<Record<string, Record<string, RashanRateRecord>> | null>(null);
  const cityRef = useRef<HTMLDivElement>(null);

  // Load Firestore rates from collection "rates" with fallback
  useEffect(() => {
    let active = true;
    void fetchFirestoreRates().then((data) => {
      if (active && data) {
        setFirestoreRates(data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Load latest rates.json (updated 3x daily by GitHub Actions) and check live Gold/Dollar
  useEffect(() => {
    onRefreshRates?.(false);
    let active = true;
    void loadRatesJson(true).then((data) => {
      if (active && data) setRatesJson(data);
    });
    return () => {
      active = false;
    };
  }, [onRefreshRates]);

  // Live clock updating every second using user's device local date & time
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Close city dropdown on outside click or Escape
  useEffect(() => {
    if (!cityMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) {
        setCityMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCityMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [cityMenuOpen]);

  const handleSelectCity = (city: RashanCity) => {
    setSelectedCity(city);
    saveRashanCity(city);
    setCityMenuOpen(false);
  };

  const toggleFavorite = (itemId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      saveRashanFavorites(next);
      return next;
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const [freshJson, freshFirestore] = await Promise.all([
        loadRatesJson(true),
        fetchFirestoreRates(),
        onRefreshRates?.(true),
      ]);
      if (freshJson) setRatesJson(freshJson);
      setFirestoreRates(freshFirestore);
    } finally {
      window.setTimeout(() => setRefreshing(false), 300);
    }
  };

  const openCategoryList = (category: RashanCategoryId | 'all') => {
    setActiveCategory(category);
    setActiveTab('rates');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const activeItemsCatalog = RASHAN_ITEMS;

  // Deduplicated, city-resolved items matching active category & search query
  const filteredItems = useMemo(() => {
    return activeItemsCatalog.filter((item) => {
      if (activeTab === 'rates' && activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }
      if (activeTab === 'favorites' && !favorites.includes(item.id)) {
        return false;
      }
      if (!normalizedQuery) return true;
      const cat = CATEGORY_MAP[item.category];
      return (
        item.nameEn.toLowerCase().includes(normalizedQuery) ||
        item.nameUr.toLowerCase().includes(normalizedQuery) ||
        cat.title.toLowerCase().includes(normalizedQuery) ||
        cat.subtitle.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [activeCategory, activeItemsCatalog, activeTab, favorites, normalizedQuery]);

  // Reads from Firestore collection "rates" with fallback to rates.json
  const apiRatesByCity = useMemo(() => {
    const fromJson = buildRatesByCityFromJson(ratesJson);
    const liveFuel = buildOfficialGasBijliRates(rates);
    const shouldPreferLiveFuel = (
      jsonRec: RashanRateRecord | undefined,
      liveRec: RashanRateRecord | undefined
    ): boolean => {
      if (!liveRec || typeof liveRec.price !== 'number' || liveRec.price <= 0) return false;
      if (!jsonRec || typeof jsonRec.price !== 'number' || jsonRec.price <= 0) return true;
      if (jsonRec.isStale && !liveRec.isStale) return true;
      if (!jsonRec.isStale && liveRec.isStale) return false;
      if (liveRec.date && (!jsonRec.date || liveRec.date >= jsonRec.date)) return true;
      return false;
    };
    for (const city of RASHAN_CITIES) {
      if (shouldPreferLiveFuel(fromJson[city].util_petrol, liveFuel[city].util_petrol)) {
        fromJson[city].util_petrol = liveFuel[city].util_petrol;
      }
      if (shouldPreferLiveFuel(fromJson[city].util_diesel, liveFuel[city].util_diesel)) {
        fromJson[city].util_diesel = liveFuel[city].util_diesel;
      }
    }
    if (firestoreRates) {
      for (const city of RASHAN_CITIES) {
        const cityFs = firestoreRates[city];
        if (cityFs) {
          for (const [itemId, rec] of Object.entries(cityFs)) {
            if (rec && typeof rec.price === 'number' && rec.price > 0) {
              fromJson[city][itemId] = rec;
            }
          }
        }
      }
    }
    return fromJson;
  }, [ratesJson, rates, firestoreRates]);
  const sourceNotice: string | null = null;

  const isSearchingOnHome = activeTab === 'home' && normalizedQuery.length > 0;
  const isRashanCategoryOpen = activeTab === 'rates' && activeCategory === 'rashan';
  const isSabziCategoryOpen = activeTab === 'rates' && activeCategory === 'sabzi';
  const isPhalCategoryOpen = activeTab === 'rates' && activeCategory === 'phal';
  const isGasBijliCategoryOpen = activeTab === 'rates' && activeCategory === 'gas_bijli';
  const showHeaderShare = isSabziCategoryOpen || isPhalCategoryOpen || isGasBijliCategoryOpen;
  const searchPlaceholder = isGasBijliCategoryOpen
    ? 'Petrol, bijli ka rate dhoondain...'
    : isPhalCategoryOpen
      ? 'Phal ka rate dhoondain...'
      : isSabziCategoryOpen
        ? 'Sabzi ka rate dhoondain...'
        : isRashanCategoryOpen
          ? 'Rashan ki cheez dhoondain...'
          : 'Cheeni, Atta, Sabzi ka rate dhoondain...';

  const shareHeading = isGasBijliCategoryOpen
    ? 'Gas Bijli ke Rates'
    : isPhalCategoryOpen
      ? 'Phal ke Rates'
      : 'Sabzi ke Rates';
  const shareScopeLabel = isGasBijliCategoryOpen ? 'Pakistan National' : selectedCity;
  const shareButtonLabel = isGasBijliCategoryOpen
    ? 'Share Gas Bijli rates'
    : isPhalCategoryOpen
      ? 'Share Phal rates'
      : 'Share Sabzi rates';
  const activeShareText = useMemo(() => {
    if (isGasBijliCategoryOpen) {
      return buildGasBijliShareText(
        selectedCity,
        activeItemsCatalog.filter((i) => i.category === 'gas_bijli'),
        apiRatesByCity
      );
    }
    if (isPhalCategoryOpen) {
      return buildPhalShareText(
        selectedCity,
        activeItemsCatalog.filter((i) => i.category === 'phal'),
        apiRatesByCity
      );
    }
    return buildSabziShareText(
      selectedCity,
      activeItemsCatalog.filter((i) => i.category === 'sabzi'),
      apiRatesByCity
    );
  }, [activeItemsCatalog, apiRatesByCity, isGasBijliCategoryOpen, isPhalCategoryOpen, selectedCity]);

  const handleShareCategory = async () => {
    setCopiedShare(false);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${shareHeading} — ${shareScopeLabel}`,
          text: activeShareText,
        });
        return;
      } catch (err) {
        // User cancelled or native share unsupported in iframe — fall back to share sheet
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    setShareOpen(true);
  };

  const handleCopyShareText = async () => {
    try {
      await navigator.clipboard.writeText(activeShareText);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      setCopiedShare(false);
    }
  };

  const renderRateRow = (item: RashanItem) => {
    const record = apiRatesByCity[selectedCity]?.[item.id];
    const resolved = resolveRashanRate(item.id, selectedCity, apiRatesByCity);
    const cadenceLabel = formatCadenceLabel(resolved.cadence);
    const isFav = favorites.includes(item.id);
    const cat = CATEGORY_MAP[item.category];
    const unitDisplay =
      record?.unit || (item.id === 'util_sui_gas_unit' ? 'MMBTU' : item.unit);
    const url = String(record?.sourceUrl ?? '').toLowerCase();
    const sourceTag = !resolved.available
      ? null
      : url.includes('ogra.org.pk')
        ? 'Official OGRA'
        : url.includes('psopk.com')
          ? 'PSO Ref.'
          : url.includes('pbs.gov.pk')
            ? item.id === 'util_lpg_kg' || item.id === 'util_lpg_cylinder'
              ? 'PBS Derived (11.67 kg)'
              : 'PBS Retail Survey'
            : url.includes('amis.pk')
              ? 'AMIS Wholesale/Market'
              : url.includes('commissionerkarachi.gos.pk')
                ? record?.priceType === 'wholesale_mandi'
                  ? 'CK Wholesale'
                  : record?.priceType === 'bachat_bazaar_retail'
                    ? 'CK Bachat Retail'
                    : 'Comm. Karachi'
                : url.includes('zarat.kp.gov.pk')
                  ? 'KP Zarat'
                  : url.includes('fesco.com.pk')
                    ? 'DISCO Tariff Ref.'
                    : record?.sourceName || null;

    return (
      <div
        key={item.id}
        className="flex items-center justify-between gap-2.5 px-3.5 py-3 border-b border-[#F1ECDC] last:border-b-0 bg-white"
      >
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-[#171717] truncate leading-snug">
            {item.nameEn}
          </p>
          <p className="text-[11px] text-[#6B7280] truncate leading-snug">
            {item.nameUr} <span aria-hidden="true">·</span> {unitDisplay} <span aria-hidden="true">·</span> {cat.title}
            {sourceTag ? (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-semibold text-[#4B5563]">{sourceTag}</span>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-end tabular-nums">
            <p className="text-[10px] text-[#6B7280] leading-tight whitespace-nowrap">
              {resolved.dateText}
              {cadenceLabel ? ` · ${cadenceLabel}` : ''}
            </p>
            <p
              className={`text-[12px] font-bold leading-tight whitespace-nowrap mt-0.5 ${
                resolved.available ? 'text-[#0E8D43]' : 'text-[#6B7280]'
              }`}
            >
              {resolved.priceText}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleFavorite(item.id)}
            aria-label={isFav ? `Remove ${item.nameEn} from favorites` : `Add ${item.nameEn} to favorites`}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#FFF3E6] transition-colors cursor-pointer shrink-0"
          >
            <Heart
              className={`w-4 h-4 ${isFav ? 'fill-[#F97316] text-[#F97316]' : 'text-[#9CA3AF]'}`}
            />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF3DF] via-[#FCF7E8] to-[#F6EED8] -mx-3 px-3 pb-8">
      {/* Green Top Header matching reference image */}
      <header className="bg-gradient-to-b from-[#0E9144] via-[#0D863F] to-[#0A7738] text-white -mx-3 px-3.5 pt-3 pb-3.5 shadow-sm">
        {/* Top Row: Logo + App Name + Selected City | Refresh + Language + Menu */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 min-w-0 text-start cursor-pointer group"
            title="Back to Apna Hisab Plus Home"
          >
            <ApnaHisabLogo size={34} inverted />
            <div className="min-w-0">
              <p className="text-[14px] font-extrabold tracking-tight text-white truncate leading-tight">
                Apna Hisab Plus
              </p>
              <p className="text-[10.5px] text-[#E8F5F0] truncate leading-tight">
                🇵🇰 {selectedCity} · Pakistan
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              aria-label="Refresh rates"
              className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 text-white inline-flex items-center justify-center disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onToggleLanguage}
              className="h-9 px-2.5 rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 text-[11px] font-bold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {settings.language.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Menu"
              className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Second Row: Live Date & Time (left) + Orange City Selection Button (right) */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <time
            dateTime={now.toISOString()}
            dir="ltr"
            className="text-[14px] sm:text-[15.5px] font-extrabold tracking-tight text-white tabular-nums leading-tight whitespace-nowrap"
          >
            {formatLocalDateTime(now)}
          </time>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative shrink-0" ref={cityRef}>
              <button
                type="button"
                onClick={() => setCityMenuOpen((open) => !open)}
                aria-haspopup="listbox"
                aria-expanded={cityMenuOpen}
                className="h-10 px-3.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-[13px] font-bold text-white inline-flex items-center gap-1.5 shadow-md transition-colors transition-transform whitespace-nowrap cursor-pointer"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>{selectedCity}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${cityMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {cityMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Select City"
                  className="absolute end-0 mt-1.5 w-48 rounded-2xl bg-white border border-[#E5DFCD] shadow-xl overflow-hidden z-[70] py-1"
                >
                  {RASHAN_CITIES.map((city) => {
                    const active = city === selectedCity;
                    return (
                      <button
                        key={city}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => handleSelectCity(city)}
                        className={`w-full min-h-[42px] px-3.5 flex items-center justify-between text-[13px] transition-colors cursor-pointer text-start ${
                          active
                            ? 'bg-[#E8F5EC] text-[#0E8D43] font-bold'
                            : 'text-[#171717] hover:bg-[#FAF5E6] font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className={`w-3.5 h-3.5 ${active ? 'text-[#0E8D43]' : 'text-[#9CA3AF]'}`} />
                          {city}
                        </span>
                        {active && <Check className="w-4 h-4 text-[#0E8D43]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {showHeaderShare && (
              <button
                type="button"
                onClick={handleShareCategory}
                aria-label={shareButtonLabel}
                title={shareButtonLabel}
                className={`w-10 h-10 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isPhalCategoryOpen
                    ? 'bg-white text-[#0E8D43] hover:bg-[#F1FAF4] shadow-md'
                    : 'bg-white/15 border border-white/25 hover:bg-white/25 text-white'
                }`}
              >
                <Share2 className="w-4.5 h-4.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="pt-3 space-y-3.5">
        {/* Search Bar */}
        <div className="relative flex items-center gap-2 bg-white/95 border border-[#ECE4CF] rounded-2xl px-3 h-12 shadow-[0_2px_10px_rgba(110,90,40,0.06)]">
          <Search className="w-4.5 h-4.5 text-[#78716C] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="flex-1 min-w-0 bg-transparent text-[13px] text-[#171717] placeholder:text-[#78716C] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#78716C] hover:bg-[#F3EFE2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-label="Toggle category filters"
            aria-pressed={showFilters}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              showFilters
                ? 'bg-[#0E8D43] text-white'
                : 'bg-[#E1F3DF] text-[#0E8D43] hover:bg-[#D1ECD0]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Optional quick category filter row when filter icon tapped */}
        {showFilters && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => openCategoryList('all')}
              className={`h-8 px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'rates' && activeCategory === 'all'
                  ? 'bg-[#0E8D43] text-white'
                  : 'bg-white border border-[#E5DFCD] text-[#374151]'
              }`}
            >
              All
            </button>
            {CATEGORY_META.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => openCategoryList(cat.id)}
                className={`h-8 px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeTab === 'rates' && activeCategory === cat.id
                    ? 'bg-[#0E8D43] text-white'
                    : 'bg-white border border-[#E5DFCD] text-[#374151]'
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>
        )}

        {/* HOME VIEW: 4 Photo Category Cards + Banner (or live search results) */}
        {activeTab === 'home' && !isSearchingOnHome && (
          <>
            <div className="flex items-center justify-between gap-2 px-0.5 pt-0.5">
              <h1 className="text-[19px] font-extrabold text-[#171717] tracking-tight">
                Categories
              </h1>
              <button
                type="button"
                onClick={() => openCategoryList('all')}
                className="inline-flex items-center gap-0.5 text-[13px] font-bold text-[#0E8D43] hover:text-[#0A7738] whitespace-nowrap cursor-pointer"
              >
                <span>Sab Dekhain</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 items-stretch">
              {CATEGORY_META.map((cat) => {
                const Icon = cat.icon;
                const failed = imgErrors[cat.id];
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openCategoryList(cat.id)}
                    className={`group relative rounded-[20px] overflow-hidden aspect-[3/4] min-h-[210px] w-full text-start shadow-[0_6px_18px_rgba(30,25,10,0.14)] active:scale-[0.985] transition-transform cursor-pointer bg-gradient-to-br ${cat.fallbackGradient}`}
                  >
                    {!failed && (
                      <img
                        src={cat.image}
                        alt={cat.imageAlt}
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrors((prev) => ({ ...prev, [cat.id]: true }))}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    )}
                    {/* Contrast scrim for white text legibility */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/5"
                    />

                    {/* Foreground stack matching reference screenshot */}
                    <div className="relative z-10 h-full flex flex-col justify-end p-3.5 gap-1.5">
                      <span className="w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0 mb-0.5">
                        <Icon className={`w-6 h-6 ${cat.iconColorClass}`} strokeWidth={2.2} />
                      </span>
                      <h2 className="text-[22px] font-extrabold text-white leading-none tracking-tight drop-shadow-sm">
                        {cat.title}
                      </h2>
                      <p className="text-[11px] font-semibold text-white/95 leading-snug drop-shadow-sm truncate">
                        {cat.subtitle}
                      </p>
                      <span
                        className={`mt-1 self-start inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10.5px] font-bold shadow-sm whitespace-nowrap ${cat.ctaBgClass} ${cat.ctaTextClass}`}
                      >
                        <span>{cat.ctaLabel}</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Banner: Rozana ki Qeemat, Ek Jagah! */}
            <section className="rounded-2xl bg-gradient-to-r from-[#0E8D43] via-[#0D863F] to-[#119B4A] text-white px-4 py-3.5 shadow-[0_4px_14px_rgba(14,141,67,0.22)]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-extrabold tracking-tight leading-snug">
                    Rozana ki Qeemat, Ek Jagah!
                  </p>
                  <p className="text-[11px] text-[#E8F5F0] mt-0.5 leading-snug">
                    {selectedCity} · Pakistan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCategoryList('all')}
                  className="shrink-0 h-9 px-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors"
                >
                  All Rates
                </button>
              </div>
            </section>
          </>
        )}

        {/* 1st Card Dedicated View: Sabzi ke Rates */}
        {isSabziCategoryOpen && (
          <SabziRatesView
            selectedCity={selectedCity}
            items={filteredItems}
            ratesByCity={apiRatesByCity}
            sourceNotice={sourceNotice}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {/* 2nd Card Dedicated View: Phal ke Rates */}
        {isPhalCategoryOpen && (
          <PhalRatesView
            selectedCity={selectedCity}
            items={filteredItems}
            ratesByCity={apiRatesByCity}
            sourceNotice={sourceNotice}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {/* 3rd Card Dedicated View: Gas Bijli ke Rates */}
        {isGasBijliCategoryOpen && (
          <GasBijliRatesView
            selectedCity={selectedCity}
            items={filteredItems}
            ratesByCity={apiRatesByCity}
            sourceNotice={sourceNotice}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {/* 4th Card Dedicated View: Rashan ke Rates */}
        {isRashanCategoryOpen && (
          <RashanRatesView
            selectedCity={selectedCity}
            items={filteredItems}
            ratesByCity={apiRatesByCity}
            sourceNotice={sourceNotice}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {/* LIVE SEARCH ON HOME, OTHER RATES CATEGORIES, OR FAVORITES TAB */}
        {(isSearchingOnHome ||
          (activeTab === 'rates' &&
            activeCategory !== 'rashan' &&
            activeCategory !== 'sabzi' &&
            activeCategory !== 'phal' &&
            activeCategory !== 'gas_bijli') ||
          activeTab === 'favorites') && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isSearchingOnHome) {
                      setSearchQuery('');
                    } else {
                      setActiveTab('home');
                    }
                  }}
                  aria-label="Back to Daily Rashan categories"
                  className="w-9 h-9 rounded-xl bg-white border border-[#E5DFCD] flex items-center justify-center text-[#0E8D43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4.5 h-4.5 rtl:rotate-180" />
                </button>
                <div className="min-w-0">
                  <h2 className="text-[17px] font-extrabold text-[#171717] truncate leading-tight">
                    {isSearchingOnHome
                      ? 'Search Results'
                      : activeTab === 'favorites'
                        ? 'Favorites'
                        : activeCategory === 'all'
                          ? 'All Rates'
                          : CATEGORY_MAP[activeCategory].title}
                  </h2>
                  <p className="text-[11px] text-[#6B7280] truncate">
                    {selectedCity} <span aria-hidden="true">·</span> {filteredItems.length} items{' '}
                    <span aria-hidden="true">·</span> Date shown before each rate
                  </p>
                </div>
              </div>
            </div>

            {/* Category filter tabs on Rates view */}
            {activeTab === 'rates' && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`h-8 px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeCategory === 'all'
                      ? 'bg-[#0E8D43] text-white'
                      : 'bg-white border border-[#E5DFCD] text-[#374151]'
                  }`}
                >
                  All
                </button>
                {CATEGORY_META.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`h-8 px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      activeCategory === cat.id
                        ? 'bg-[#0E8D43] text-white'
                        : 'bg-white border border-[#E5DFCD] text-[#374151]'
                    }`}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>
            )}

            {/* Honest live-source notice when API key / connection is pending */}
            {sourceNotice && (
              <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-[11.5px] text-[#92400E] leading-snug">
                {sourceNotice}
              </div>
            )}

            {/* Deduplicated Rate List */}
            {filteredItems.length > 0 ? (
              <div className="rounded-2xl overflow-hidden border border-[#EAE2CE] shadow-sm bg-white">
                {filteredItems.map(renderRateRow)}
              </div>
            ) : (
              <div className="rounded-2xl bg-white border border-[#EAE2CE] px-4 py-10 text-center space-y-1.5">
                <p className="text-sm font-bold text-[#171717]">
                  {activeTab === 'favorites' ? 'No favorite items yet' : 'No matching items found'}
                </p>
                <p className="text-xs text-[#6B7280]">
                  {activeTab === 'favorites'
                    ? 'Tap the heart icon on any item in Rates to save it here.'
                    : 'Try searching for Cheeni, Atta, Aloo, Seb, or LPG.'}
                </p>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Share Category Rates Modal (WhatsApp + Copy Text fallback when navigator.share unavailable) */}
      {shareOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-share-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#E5DFCD] shadow-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 id="category-share-title" className="text-sm font-extrabold text-[#171717]">
                {shareHeading} ({shareScopeLabel})
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close share dialog"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:bg-[#F3EFE2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <pre className="rounded-xl bg-[#FAF6E8] border border-[#EAE2CE] p-3 text-[11px] text-[#374151] whitespace-pre-wrap font-sans max-h-56 overflow-y-auto leading-relaxed">
              {activeShareText}
            </pre>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(activeShareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handleCopyShareText}
                className="h-11 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedShare ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedShare ? 'Copied!' : 'Copy Text'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
