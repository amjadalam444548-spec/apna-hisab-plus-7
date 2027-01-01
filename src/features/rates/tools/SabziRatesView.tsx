import { useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Calendar,
  ChevronDown,
  ChevronUp,
  Heart,
  Leaf,
  Minus,
} from 'lucide-react';
import {
  formatCadenceLabel,
  RASHAN_CITY_PROVINCE,
  resolveRashanRate,
  type RashanCity,
  type RashanItem,
  type RashanRateRecord,
} from '../../../services/rates/dailyRashan';
import sabziBannerImg from '../../../assets/images/rashan_sabzi_1798418966297.jpg';
import potatoImg from '../../../assets/images/sabzi_item_potato_1798419364757.jpg';
import onionImg from '../../../assets/images/sabzi_item_onion_1798419363714.jpg';
import tomatoImg from '../../../assets/images/sabzi_item_tomato_1798419364024.jpg';
import gingerImg from '../../../assets/images/sabzi_item_ginger_1798419364218.jpg';
import garlicImg from '../../../assets/images/sabzi_item_garlic_1798419364462.jpg';
import chilliImg from '../../../assets/images/sabzi_item_chilli_1798419365237.jpg';

const REAL_SABZI_PHOTOS: Record<string, { src: string; alt: string }> = {
  sabzi_aloo: { src: potatoImg, alt: 'Fresh golden-tan potatoes' },
  sabzi_pyaz: { src: onionImg, alt: 'Fresh glossy purple-red onions' },
  sabzi_tamatar: { src: tomatoImg, alt: 'Ripe bright red tomatoes on the vine' },
  sabzi_adrak: { src: gingerImg, alt: 'Fresh organic ginger root' },
  sabzi_lehsan: { src: garlicImg, alt: 'Fresh white garlic bulbs and cloves' },
  sabzi_hari_mirch: { src: chilliImg, alt: 'Fresh bright green chillies' },
};

/**
 * Custom crisp SVG emblems for Sabzi items beyond the 6-image batch generation cap,
 * keeping each vegetable visually distinct with zero wrong-photo recycling.
 */
function SabziEmblem({ itemId }: { itemId: string }) {
  switch (itemId) {
    case 'sabzi_phool_gobhi':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F1F5F2" />
          <ellipse cx="58" cy="44" rx="26" ry="18" fill="#65A30D" opacity="0.55" />
          <circle cx="48" cy="36" r="14" fill="#F8FAFC" />
          <circle cx="62" cy="31" r="14" fill="#F1F5F9" />
          <circle cx="69" cy="42" r="12" fill="#E2E8F0" />
          <circle cx="55" cy="42" r="12" fill="#FFFFFF" />
        </svg>
      );
    case 'sabzi_band_gobhi':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#EFFAF1" />
          <circle cx="58" cy="38" r="24" fill="#86EFAC" />
          <circle cx="56" cy="36" r="19" fill="#4ADE80" opacity="0.7" />
          <path d="M40 34 Q56 18 74 36" stroke="#DCFCE7" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M44 46 Q60 32 76 48" stroke="#DCFCE7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'sabzi_palak':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#ECFDF3" />
          <ellipse cx="50" cy="38" rx="18" ry="11" fill="#16A34A" transform="rotate(-24 50 38)" />
          <ellipse cx="66" cy="34" rx="17" ry="10" fill="#22C55E" transform="rotate(14 66 34)" />
          <ellipse cx="62" cy="48" rx="16" ry="9" fill="#15803D" transform="rotate(-8 62 48)" />
          <path d="M36 48 L56 36" stroke="#BBF7D0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'sabzi_baingan':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F5F3FF" />
          <ellipse cx="52" cy="40" rx="22" ry="13" fill="#6D28D9" transform="rotate(-18 52 40)" />
          <ellipse cx="66" cy="42" rx="20" ry="12" fill="#4C1D95" transform="rotate(12 66 42)" />
          <path d="M33 34 C38 26 44 28 45 36" fill="#16A34A" />
          <ellipse cx="54" cy="34" rx="9" ry="3" fill="#A78BFA" opacity="0.6" transform="rotate(-18 54 34)" />
        </svg>
      );
    case 'sabzi_kheera':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#EFFDF5" />
          <rect x="30" y="24" width="52" height="16" rx="8" fill="#15803D" transform="rotate(14 56 32)" />
          <rect x="32" y="38" width="50" height="16" rx="8" fill="#22C55E" transform="rotate(8 57 46)" />
          <circle cx="46" cy="45" r="1.8" fill="#BBF7D0" />
          <circle cx="58" cy="43" r="1.6" fill="#BBF7D0" />
        </svg>
      );
    case 'sabzi_gajar':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FFF7ED" />
          <path d="M32 52 L74 20 L80 30 L34 55 Z" fill="#F97316" />
          <path d="M38 56 L78 30 L82 40 L40 58 Z" fill="#EA580C" />
          <path d="M76 22 L88 12 M78 26 L90 22" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'sabzi_matar':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F0FDF4" />
          <path d="M28 46 Q56 14 84 30 Q62 56 28 46 Z" fill="#4D7C0F" />
          <circle cx="46" cy="39" r="5" fill="#84CC16" />
          <circle cx="58" cy="35" r="5" fill="#A3E635" />
          <circle cx="69" cy="32" r="4.5" fill="#84CC16" />
        </svg>
      );
    case 'sabzi_bhindi':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F3FCE8" />
          <rect x="34" y="20" width="46" height="10" rx="5" fill="#65A30D" transform="rotate(-12 57 25)" />
          <rect x="34" y="34" width="48" height="10" rx="5" fill="#4D7C0F" transform="rotate(-6 58 39)" />
          <rect x="36" y="47" width="44" height="10" rx="5" fill="#84CC16" transform="rotate(4 58 52)" />
        </svg>
      );
    case 'sabzi_shimla_mirch':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#EFFDF3" />
          <rect x="36" y="24" width="22" height="32" rx="9" fill="#16A34A" />
          <rect x="52" y="24" width="22" height="32" rx="9" fill="#22C55E" />
          <rect x="64" y="26" width="18" height="30" rx="8" fill="#15803D" />
          <path d="M58 24 L61 15" stroke="#14532D" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'sabzi_mooli':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F8FAFC" />
          <path d="M30 50 L68 24 L74 34 L34 54 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M40 54 L76 34 L80 42 L42 57 Z" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M70 26 L86 14 M74 32 L89 24" stroke="#22C55E" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'sabzi_lauki':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F4FDE8" />
          <rect x="30" y="24" width="54" height="14" rx="7" fill="#A3E635" transform="rotate(18 57 31)" />
          <rect x="28" y="38" width="54" height="14" rx="7" fill="#84CC16" transform="rotate(14 55 45)" />
        </svg>
      );
    case 'sabzi_lemon':
    default:
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FEFCE8" />
          <ellipse cx="64" cy="34" rx="18" ry="13" fill="#FACC15" transform="rotate(-14 64 34)" />
          <circle cx="50" cy="44" r="14" fill="#FDE047" stroke="#EAB308" strokeWidth="2" />
          <circle cx="50" cy="44" r="10" fill="#FEF9C3" />
          <path d="M50 34 L50 54 M40 44 L60 44" stroke="#EAB308" strokeWidth="1.2" opacity="0.6" />
        </svg>
      );
  }
}

interface SabziRatesViewProps {
  selectedCity: RashanCity;
  items: RashanItem[];
  ratesByCity?: Record<RashanCity, Record<string, RashanRateRecord>>;
  sourceNotice?: string | null;
  favorites: string[];
  onToggleFavorite: (itemId: string) => void;
  onBack: () => void;
}

/**
 * Dedicated 1st-card ("Sabzi") screen:
 * - "Sabzi ke Rates" heading + shared left Back button + "Weekly PBS" badge
 * - Light-green "Taza Sabziyan, Behtareen Qeemat" banner with wrapping text (no clipping)
 * - 2-column horizontal product cards with photo/emblem, rate/kg, Pub/Eff dates, and real up/down badge
 */
function describeCommoditySource(record?: RashanRateRecord): string | null {
  if (!record || typeof record.price !== 'number' || !Number.isFinite(record.price) || record.price <= 0) {
    return null;
  }
  const url = String(record.sourceUrl ?? '').toLowerCase();
  const priceTag =
    record.priceType === 'wholesale_mandi'
      ? 'Wholesale Mandi'
      : record.priceType === 'bachat_bazaar_retail'
        ? 'Bachat Retail'
        : record.priceType === 'retail_survey'
          ? 'Retail Survey'
          : null;

  if (url.includes('pbs.gov.pk')) {
    return `PBS SPI · ${priceTag ?? 'Retail Survey'}`;
  }
  if (record.sourceName === 'Firebase Firestore') {
    return 'Firebase Firestore';
  }
  return record.sourceName || priceTag || 'Unclassified';
}

export function SabziRatesView({
  selectedCity,
  items,
  ratesByCity,
  sourceNotice,
  favorites,
  onToggleFavorite,
  onBack,
}: SabziRatesViewProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const province = RASHAN_CITY_PROVINCE[selectedCity];
  const cityProvinceText = `${selectedCity}, ${province}`;

  return (
    <section className="space-y-2.5">
      {/* Heading Row: Shared Back button + Sabzi ke Rates + subtitle | Weekly PBS badge */}
      <div className="flex items-start justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
            aria-label="Back to Daily Rashan categories"
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[19px] font-extrabold text-[#171717] tracking-tight leading-tight">
              Sabzi ke Rates
            </h1>
            <p className="text-[11px] font-medium text-[#4B5563] mt-0.5 leading-snug">
              PBS Weekly SPI <span aria-hidden="true">·</span> {items.length} Items
            </p>
          </div>
        </div>

        <span className="shrink-0 h-8 px-2.5 rounded-full bg-[#119B4A] text-white text-[10.5px] font-bold inline-flex items-center gap-1 shadow-sm whitespace-nowrap mt-1">
          <Leaf className="w-3.5 h-3.5" />
          <span>Weekly PBS</span>
        </span>
      </div>

      {/* Banner: Taza Sabziyan, Behtareen Qeemat */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#E6F7E8] via-[#F2FBF0] to-[#E5F4E6] border border-[#CFEAD2] px-3 py-2.5 flex items-center gap-2.5 overflow-hidden shadow-sm">
        <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0 relative z-10">
          <Leaf className="w-4.5 h-4.5 text-[#119B4A]" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1 pr-12 relative z-10">
          <p className="text-[12.5px] font-extrabold text-[#0E6A33] leading-snug">
            Taza Sabziyan, Behtareen Qeemat
          </p>
          <p className="text-[10.5px] text-[#3B5E46] leading-snug mt-0.5">
            PBS Weekly SPI · {cityProvinceText}
          </p>
        </div>
        <img
          src={sabziBannerImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute right-0 top-0 bottom-0 w-20 h-full object-cover opacity-90 pointer-events-none"
          style={{
            WebkitMaskImage: 'linear-gradient(to left, black 55%, transparent 100%)',
            maskImage: 'linear-gradient(to left, black 55%, transparent 100%)',
          }}
        />
      </div>

      {/* Honest live-source notice when API key / connection is pending */}
      {sourceNotice && (
        <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-[11px] text-[#92400E] leading-snug">
          {sourceNotice}
        </div>
      )}

      {/* 2-Column Horizontal Sabzi Cards Grid (strictly deduplicated) */}
      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 items-stretch">
          {items.map((item) => {
            const record = ratesByCity?.[selectedCity]?.[item.id];
            const resolved = resolveRashanRate(item.id, selectedCity, ratesByCity);
            const cadenceLabel = formatCadenceLabel(resolved.cadence);
            const isFav = favorites.includes(item.id);
            const photo = REAL_SABZI_PHOTOS[item.id];
            const usePhoto = Boolean(photo && !imgErrors[item.id]);
            const unavailable = !resolved.available;
            const sourceLabel = describeCommoditySource(record);

            return (
              <article
                key={item.id}
                className={`relative rounded-2xl border shadow-[0_2px_8px_rgba(30,40,25,0.06)] overflow-hidden min-h-[84px] flex items-stretch ${
                  unavailable
                    ? 'bg-[#E9EDF2] border-[#CED5DE]'
                    : 'bg-white border-[#EAE5D8]'
                }`}
              >
                {/* Right-side faded photo or custom emblem (desaturated grey when unavailable) */}
                <div
                  className={`absolute right-0 top-0 bottom-0 w-[52%] pointer-events-none overflow-hidden ${
                    unavailable ? 'grayscale opacity-55' : ''
                  }`}
                >
                  {usePhoto ? (
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrors((prev) => ({ ...prev, [item.id]: true }))}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <SabziEmblem itemId={item.id} />
                  )}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 bg-gradient-to-r to-transparent ${
                      unavailable
                        ? 'from-[#E9EDF2] via-[#E9EDF2]/40'
                        : 'from-white via-white/35'
                    }`}
                  />
                </div>

                {/* Left-side text stack */}
                <div className="relative z-10 flex-1 min-w-0 p-2.5 pr-2 flex flex-col justify-between">
                  <h2
                    className={`text-[12.5px] font-extrabold leading-tight truncate pr-6 ${
                      unavailable ? 'text-[#374151]' : 'text-[#171717]'
                    }`}
                  >
                    {item.nameEn}
                  </h2>

                  {unavailable ? (
                    <>
                      <span className="mt-1 self-start inline-flex items-center gap-1 rounded-full bg-[#9CA3AF] text-white px-2 py-0.5 text-[9.5px] font-bold leading-tight whitespace-nowrap">
                        <span>{resolved.outOfSeason ? 'Not Available / Out of Season' : 'Not Available'}</span>
                        <Ban className="w-2.5 h-2.5 shrink-0" />
                      </span>
                      <div className="mt-1 flex items-center gap-1 text-[9.5px] text-[#6B7280] tabular-nums whitespace-nowrap">
                        <Calendar className="w-2.5 h-2.5 shrink-0" />
                        <span>{resolved.dateText}</span>
                        <span aria-hidden="true">·</span>
                        <span>/ {item.unit}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mt-1 tabular-nums leading-tight whitespace-nowrap">
                        <span className="text-[12px] font-extrabold text-[#0E8D43]">
                          {resolved.priceText}
                        </span>
                        <span className="text-[9.5px] font-medium text-[#6B7280] ml-1">
                          / {record?.unit || item.unit}
                        </span>
                      </p>
                      {sourceLabel && (
                        <p className="text-[8.5px] font-semibold text-[#4B5563] mt-0.5 truncate">
                          {sourceLabel}
                        </p>
                      )}
                      <div className="mt-1 flex items-center justify-between gap-1 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[9px] text-[#6B7280] tabular-nums whitespace-nowrap">
                          <Calendar className="w-2.5 h-2.5 shrink-0" />
                          <span>
                            {resolved.isWeeklyCarriedForward
                              ? `Eff ${resolved.effectiveDateText}`
                              : resolved.dateText}
                          </span>
                          {cadenceLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{cadenceLabel}</span>
                            </>
                          )}
                          {resolved.isStale && (
                            <span className="font-bold text-[#B45309]">· Stale</span>
                          )}
                        </span>
                        {resolved.isWeeklyCarriedForward && (
                          <span className="text-[8.5px] text-[#9CA3AF] tabular-nums whitespace-nowrap">
                            Pub {resolved.publicationDateText}
                          </span>
                        )}

                        {resolved.deltaAmount !== null && resolved.deltaDirection && (
                          <span
                            className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold tabular-nums whitespace-nowrap ${
                              resolved.deltaDirection === 'up'
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : resolved.deltaDirection === 'down'
                                  ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                  : 'bg-[#E5E7EB] text-[#4B5563]'
                            }`}
                          >
                            {resolved.deltaDirection === 'up' ? (
                              <ChevronUp className="w-2.5 h-2.5" />
                            ) : resolved.deltaDirection === 'down' ? (
                              <ChevronDown className="w-2.5 h-2.5" />
                            ) : (
                              <Minus className="w-2.5 h-2.5" />
                            )}
                            <span>Rs {resolved.deltaAmount}</span>
                          </span>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Subtle Favorite toggle button */}
                <button
                  type="button"
                  onClick={() => onToggleFavorite(item.id)}
                  aria-label={isFav ? `Remove ${item.nameEn} from favorites` : `Save ${item.nameEn} to favorites`}
                  className="absolute top-1 right-1 z-20 w-7 h-7 rounded-full bg-white/85 hover:bg-white shadow-sm flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${isFav ? 'fill-[#F97316] text-[#F97316]' : 'text-[#9CA3AF]'}`}
                  />
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#EAE2CE] px-4 py-10 text-center space-y-1.5">
          <p className="text-sm font-bold text-[#171717]">No matching Sabzi found</p>
          <p className="text-xs text-[#6B7280]">
            Try searching for Aloo, Pyaz, Tamatar, Adrak, Palak, or Matar.
          </p>
        </div>
      )}
      <p className="text-[10.5px] text-[#4B5563] bg-[#FFF8F0] border border-[#EAE2CE] rounded-xl px-3 py-2 leading-snug">
        Source notes: Sabzi rates shown here are verified from official{' '}
        <span className="font-semibold">PBS Weekly SPI (pbs.gov.pk)</span> retail surveys across 17 cities. Weekly prices remain active until the next official PBS release; &ldquo;Eff&rdquo; shows today&rsquo;s Pakistan date (Asia/Karachi) and &ldquo;Pub&rdquo; shows the original PBS publication date.
      </p>
    </section>
  );
}
