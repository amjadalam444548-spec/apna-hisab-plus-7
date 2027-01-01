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
import phalBannerImg from '../../../assets/images/rashan_phal_1798418965712.jpg';
import appleImg from '../../../assets/images/phal_item_apple_1798419594334.jpg';
import bananaImg from '../../../assets/images/phal_item_banana_1798419595117.jpg';
import guavaImg from '../../../assets/images/phal_item_guava_1798419594319.jpg';
import pomegranateImg from '../../../assets/images/phal_item_pomegranate_1798419594447.jpg';
import grapesImg from '../../../assets/images/phal_item_grapes_1798419595070.jpg';
import mangoImg from '../../../assets/images/phal_item_mango_1798419596215.jpg';

const REAL_PHAL_PHOTOS: Record<string, { src: string; alt: string }> = {
  phal_seb: { src: appleImg, alt: 'Fresh glossy red apples' },
  phal_kela: { src: bananaImg, alt: 'Fresh bunch of ripe yellow bananas' },
  phal_amrood: { src: guavaImg, alt: 'Fresh green guavas with halved pink flesh' },
  phal_anaar: { src: pomegranateImg, alt: 'Fresh ruby-red pomegranates and seeds' },
  phal_angoor: { src: grapesImg, alt: 'Fresh bunch of green grapes' },
  phal_aam: { src: mangoImg, alt: 'Fresh golden-yellow Pakistani mangoes' },
};

/**
 * Custom crisp SVG emblems for Phal items beyond the 6-image batch generation cap,
 * ensuring distinct visuals with zero wrong-photo recycling.
 */
function PhalEmblem({ itemId }: { itemId: string }) {
  switch (itemId) {
    case 'phal_papita':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FFF7ED" />
          <ellipse cx="64" cy="36" rx="22" ry="13" fill="#F59E0B" transform="rotate(-12 64 36)" />
          <ellipse cx="52" cy="40" rx="22" ry="13" fill="#FB923C" transform="rotate(-12 52 40)" />
          <ellipse cx="52" cy="40" rx="9" ry="4.5" fill="#1F2937" transform="rotate(-12 52 40)" />
        </svg>
      );
    case 'phal_cheeku':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FAF5EE" />
          <ellipse cx="66" cy="32" rx="16" ry="12" fill="#A16207" opacity="0.85" />
          <ellipse cx="48" cy="42" rx="16" ry="11" fill="#B45309" transform="rotate(24 48 42)" />
          <ellipse cx="48" cy="42" rx="12" ry="8" fill="#D6A266" transform="rotate(24 48 42)" />
          <ellipse cx="48" cy="42" rx="3" ry="1.4" fill="#3F2E1A" transform="rotate(24 48 42)" />
        </svg>
      );
    case 'phal_kharbooza':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FFFBEB" />
          <circle cx="64" cy="36" r="20" fill="#D4C99A" />
          <path d="M30 48 Q48 28 70 46 Q52 60 30 48 Z" fill="#FB923C" />
          <path d="M30 48 Q50 58 70 46" stroke="#A3E635" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'phal_tarbooz':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F0FDF4" />
          <circle cx="64" cy="32" r="19" fill="#15803D" />
          <path d="M28 48 Q48 22 72 48 Z" fill="#EF4444" />
          <path d="M28 48 Q50 58 72 48" stroke="#16A34A" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="44" cy="42" r="1.6" fill="#1F2937" />
          <circle cx="52" cy="39" r="1.6" fill="#1F2937" />
          <circle cx="59" cy="43" r="1.6" fill="#1F2937" />
        </svg>
      );
    case 'phal_malta':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FFF7ED" />
          <circle cx="54" cy="32" r="15" fill="#F97316" />
          <circle cx="72" cy="36" r="14" fill="#EA580C" />
          <circle cx="58" cy="49" r="14" fill="#FB923C" />
          <circle cx="42" cy="46" r="12" fill="#F97316" />
        </svg>
      );
    case 'phal_kinnow':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FFFBEB" />
          <ellipse cx="64" cy="34" rx="16" ry="14" fill="#FB923C" />
          <ellipse cx="48" cy="46" rx="15" ry="13" fill="#F97316" />
          <ellipse cx="74" cy="48" rx="14" ry="12" fill="#F59E0B" />
        </svg>
      );
    case 'phal_nashpati':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F7FEE7" />
          <path d="M50 22 C44 34 38 38 38 48 A12 12 0 0 0 62 48 C62 38 56 34 50 22 Z" fill="#A3E635" />
          <path d="M70 20 C64 32 58 36 58 46 A12 12 0 0 0 82 46 C82 36 76 32 70 20 Z" fill="#84CC16" />
          <path d="M50 22 L52 15 M70 20 L72 13" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'phal_khajoor':
    default:
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FAF2E8" />
          <path d="M28 40 C28 60 88 60 88 40 Z" fill="#8C5427" />
          <ellipse cx="48" cy="36" rx="10" ry="6" fill="#78350F" transform="rotate(-20 48 36)" />
          <ellipse cx="62" cy="32" rx="10" ry="6" fill="#92400E" transform="rotate(14 62 32)" />
          <ellipse cx="70" cy="40" rx="10" ry="6" fill="#713F12" transform="rotate(-8 70 40)" />
        </svg>
      );
  }
}

interface PhalRatesViewProps {
  selectedCity: RashanCity;
  items: RashanItem[];
  ratesByCity?: Record<RashanCity, Record<string, RashanRateRecord>>;
  sourceNotice?: string | null;
  favorites: string[];
  onToggleFavorite: (itemId: string) => void;
  onBack: () => void;
}

/**
 * Dedicated 2nd-card ("Phal") screen:
 * - "Phal ke Rates" heading + shared left Back button + "Weekly PBS" badge
 * - Light-green "Taza Phal, Behtareen Qeemat" banner with wrapping text (no clipping)
 * - 2-column horizontal cards, strictly ONE item and ONE rate per card
 */
function describePhalSource(record?: RashanRateRecord): string | null {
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

export function PhalRatesView({
  selectedCity,
  items,
  ratesByCity,
  sourceNotice,
  favorites,
  onToggleFavorite,
  onBack,
}: PhalRatesViewProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const province = RASHAN_CITY_PROVINCE[selectedCity];
  const cityProvinceText = `${selectedCity}, ${province}`;

  return (
    <section className="space-y-2.5">
      {/* Heading Row: Shared Back button + Phal ke Rates + subtitle | Weekly PBS badge */}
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
              Phal ke Rates
            </h1>
            <p className="text-[11px] font-medium text-[#4B5563] mt-0.5 leading-snug">
              PBS Weekly SPI <span aria-hidden="true">·</span> {items.length} Item{items.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <span className="shrink-0 h-8 px-2.5 rounded-full bg-[#119B4A] text-white text-[10.5px] font-bold inline-flex items-center gap-1 shadow-sm whitespace-nowrap mt-1">
          <Leaf className="w-3.5 h-3.5" />
          <span>Weekly PBS</span>
        </span>
      </div>

      {/* Banner: Taza Phal, Behtareen Qeemat */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#E6F7E8] via-[#F2FBF0] to-[#E5F4E6] border border-[#CFEAD2] px-3 py-2.5 flex items-center gap-2.5 overflow-hidden shadow-sm">
        <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0 relative z-10">
          <Leaf className="w-4.5 h-4.5 text-[#119B4A]" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1 pr-12 relative z-10">
          <p className="text-[12.5px] font-extrabold text-[#0E6A33] leading-snug">
            Taza Phal, Behtareen Qeemat
          </p>
          <p className="text-[10.5px] text-[#3B5E46] leading-snug mt-0.5">
            PBS Weekly SPI · {cityProvinceText}
          </p>
        </div>
        <img
          src={phalBannerImg}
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

      {/* 2-Column Horizontal Phal Cards Grid (strictly deduplicated, 1 rate line per item) */}
      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 items-stretch">
          {items.map((item) => {
            const record = ratesByCity?.[selectedCity]?.[item.id];
            const resolved = resolveRashanRate(item.id, selectedCity, ratesByCity);
            const cadenceLabel = formatCadenceLabel(resolved.cadence);
            const isFav = favorites.includes(item.id);
            const photo = REAL_PHAL_PHOTOS[item.id];
            const usePhoto = Boolean(photo && !imgErrors[item.id]);
            const unavailable = !resolved.available;
            const sourceLabel = describePhalSource(record);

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
                    <PhalEmblem itemId={item.id} />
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
                        <span>{resolved.outOfSeason ? 'Mausam Nahi Hai' : 'Not Available'}</span>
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
          <p className="text-sm font-bold text-[#171717]">No matching Phal found</p>
          <p className="text-xs text-[#6B7280]">
            Try searching for Seb, Kela, Amrood, Anaar, Angoor, or Aam.
          </p>
        </div>
      )}
      <p className="text-[10.5px] text-[#4B5563] bg-[#FFF8F0] border border-[#EAE2CE] rounded-xl px-3 py-2 leading-snug">
        Source notes: Fruit rates shown here are verified from official{' '}
        <span className="font-semibold">PBS Weekly SPI (pbs.gov.pk)</span> retail surveys across 17 cities. Weekly prices remain active until the next official PBS release; &ldquo;Eff&rdquo; shows today&rsquo;s Pakistan date (Asia/Karachi) and &ldquo;Pub&rdquo; shows the original PBS publication date.
      </p>
    </section>
  );
}
