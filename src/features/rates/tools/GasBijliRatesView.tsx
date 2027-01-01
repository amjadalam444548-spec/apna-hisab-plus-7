import { useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Calendar,
  ChevronDown,
  ChevronUp,
  Fuel,
  Heart,
  Leaf,
  Minus,
} from 'lucide-react';
import {
  formatCadenceLabel,
  resolveRashanRate,
  type RashanCity,
  type RashanItem,
  type RashanRateRecord,
} from '../../../services/rates/dailyRashan';
import petrolImg from '../../../assets/images/gas_item_petrol_1798419801518.jpg';
import dieselImg from '../../../assets/images/gas_item_diesel_1798419801630.jpg';
import hiOctaneImg from '../../../assets/images/gas_item_hioctane_1798419801102.jpg';
import lpgImg from '../../../assets/images/gas_item_lpg_1798419801724.jpg';
import bijliImg from '../../../assets/images/gas_item_bijli_1798419800831.jpg';
import suiGasImg from '../../../assets/images/gas_item_suigas_1798419801110.jpg';

const REAL_GAS_BIJLI_PHOTOS: Record<string, { src: string; alt: string }> = {
  util_petrol: { src: petrolImg, alt: 'Black petrol fuel pump nozzle' },
  util_diesel: { src: dieselImg, alt: 'Dark green diesel fuel dispenser nozzle' },
  util_hi_octane: { src: hiOctaneImg, alt: 'Chrome hi-octane fuel nozzle entering a vehicle tank' },
  util_lpg_kg: { src: lpgImg, alt: 'Blue domestic LPG gas cylinder' },
  util_lpg_cylinder: { src: lpgImg, alt: 'Blue 11.8 kg LPG domestic cylinder' },
  util_bijli_unit: { src: bijliImg, alt: 'Modern digital electricity meter' },
  util_sui_gas_unit: { src: suiGasImg, alt: 'Blue natural gas pipe with brass valve and flame' },
};

/**
 * Custom crisp SVG emblems for Gas Bijli items beyond the 6-image batch generation cap
 * (CNG nozzle with green hexagon badge, and Mitti Ka Tel clear container of golden kerosene).
 */
function GasBijliEmblem({ itemId }: { itemId: string }) {
  if (itemId === 'util_cng') {
    return (
      <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
        <rect width="96" height="72" fill="#F4FBF6" />
        {/* CNG green hexagon badge */}
        <polygon points="74,9 87,16.5 87,31.5 74,39 61,31.5 61,16.5" fill="#16A34A" />
        <text
          x="74"
          y="27"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="800"
          fill="#FFFFFF"
          fontFamily="sans-serif"
        >
          CNG
        </text>
        {/* Chrome CNG nozzle silhouette */}
        <path
          d="M28 33 L50 31 L56 38 L48 54 L41 52 L46 41 L34 40 Z"
          fill="#6B7280"
        />
        <rect x="18" y="34" width="16" height="4.5" rx="2" fill="#9CA3AF" transform="rotate(-6 18 34)" />
        <circle cx="52" cy="40" r="3.5" fill="#374151" />
        <path d="M46 53 L58 66" stroke="#1F2937" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }

  // util_mitti_ka_tel: clear container holding golden kerosene oil
  return (
    <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
      <rect width="96" height="72" fill="#FAF4E8" />
      {/* Table surface */}
      <rect y="54" width="96" height="18" fill="#E8DCC8" />
      {/* Container back rim */}
      <ellipse cx="62" cy="22" rx="20" ry="6" fill="#E5E7EB" stroke="#CBD5E1" strokeWidth="1.2" />
      {/* Liquid body */}
      <path d="M43 28 L46 54 Q62 59 78 54 L81 28 Z" fill="#D98A1B" opacity="0.9" />
      {/* Liquid surface sheen */}
      <ellipse cx="62" cy="28" rx="19" ry="5" fill="#F0B14A" />
      {/* Translucent plastic wall highlight */}
      <path
        d="M42 22 L45 55 Q62 61 79 55 L82 22"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        opacity="0.85"
      />
      <rect x="49" y="32" width="4" height="18" rx="2" fill="#FFFFFF" opacity="0.32" />
    </svg>
  );
}

interface GasBijliRatesViewProps {
  selectedCity: RashanCity;
  items: RashanItem[];
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>>;
  sourceNotice?: string | null;
  favorites: string[];
  onToggleFavorite: (itemId: string) => void;
  onBack: () => void;
}

/**
 * Dedicated 3rd-card ("Gas Bijli") screen:
 * - "Gas Bijli ke Rates" heading + shared left Back button + "Weekly PBS" badge
 * - Light-green "Pakistan National Reference Rates" banner (wrapping text, no clipping)
 * - 2-column horizontal product cards for PBS Weekly SPI Gas/LPG/CNG items
 */
function describeGasBijliSource(
  itemId: string,
  record?: RashanRateRecord
): { label: string; tone: 'official' | 'derived' | 'reference' | 'unavailable' } {
  if (!record || typeof record.price !== 'number' || !Number.isFinite(record.price) || record.price <= 0) {
    return { label: 'Unavailable', tone: 'unavailable' };
  }
  const url = String(record.sourceUrl ?? '').toLowerCase();
  const name = String(record.sourceName ?? '').toLowerCase();

  if (itemId === 'util_lpg_kg' || itemId === 'util_lpg_cylinder') {
    if (url.includes('pbs.gov.pk') || name.includes('pbs') || record.sourceClassification === 'derived' || record.isDerived) {
      return {
        label: itemId === 'util_lpg_cylinder' ? 'PBS Derived (11.67→11.8)' : 'PBS Derived (11.67 kg)',
        tone: 'derived',
      };
    }
  }
  if (itemId === 'util_sui_gas_unit' && (url.includes('pbs.gov.pk') || name.includes('pbs'))) {
    return { label: 'PBS SPI (MMBTU)', tone: 'reference' };
  }
  if (url.includes('pbs.gov.pk') || name.includes('pbs')) {
    return { label: 'PBS SPI', tone: 'reference' };
  }
  if (record.sourceName === 'Firebase Firestore') {
    return { label: 'Firebase Firestore', tone: 'reference' };
  }
  return { label: record.sourceName || 'Source Ref.', tone: 'reference' };
}

export function GasBijliRatesView({
  selectedCity,
  items,
  ratesByCity,
  sourceNotice,
  favorites,
  onToggleFavorite,
  onBack,
}: GasBijliRatesViewProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  return (
    <section className="space-y-2.5">
      {/* Heading Row: Shared Back button + Gas Bijli ke Rates + subtitle | Weekly PBS badge */}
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
              Gas Bijli ke Rates
            </h1>
            <p className="text-[11px] font-medium text-[#4B5563] mt-0.5 leading-snug">
              Qaumi reference rates <span aria-hidden="true">·</span> {items.length} Items
            </p>
          </div>
        </div>

        <span className="shrink-0 h-8 px-2.5 rounded-full bg-[#119B4A] text-white text-[10.5px] font-bold inline-flex items-center gap-1 shadow-sm whitespace-nowrap mt-1">
          <Leaf className="w-3.5 h-3.5" />
          <span>Weekly PBS</span>
        </span>
      </div>

      {/* Banner: National Reference Rates (identical across cities) */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#E6F7E8] via-[#F2FBF0] to-[#E5F4E6] border border-[#CFEAD2] px-3 py-2.5 flex items-center gap-2.5 overflow-hidden shadow-sm">
        <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0 relative z-10">
          <Fuel className="w-4.5 h-4.5 text-[#119B4A]" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1 pr-12 relative z-10">
          <p className="text-[12.5px] font-extrabold text-[#0E6A33] leading-snug">
            Pakistan National Reference Rates
          </p>
          <p className="text-[10.5px] text-[#3B5E46] leading-snug mt-0.5">
            Tamam shehron ke liye yaksan · PBS Weekly SPI
          </p>
        </div>
        <img
          src={petrolImg}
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

      {/* 2-Column Horizontal Gas Bijli Cards Grid (exact 9 unique items) */}
      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 items-stretch">
          {items.map((item) => {
            const record = ratesByCity[selectedCity]?.[item.id];
            const resolved = resolveRashanRate(item.id, selectedCity, ratesByCity);
            const cadenceLabel = formatCadenceLabel(resolved.cadence);
            const isFav = favorites.includes(item.id);
            const photo = REAL_GAS_BIJLI_PHOTOS[item.id];
            const usePhoto = Boolean(photo && !imgErrors[item.id]);
            const unavailable = !resolved.available;
            const sourceMeta = describeGasBijliSource(item.id, record);
            const unitDisplay =
              record?.unit || (item.id === 'util_sui_gas_unit' ? 'MMBTU' : item.unit);

            return (
              <article
                key={item.id}
                className={`relative rounded-2xl border shadow-[0_2px_8px_rgba(30,40,25,0.06)] overflow-hidden min-h-[88px] flex items-stretch ${
                  unavailable
                    ? 'bg-[#E9EDF2] border-[#CED5DE]'
                    : 'bg-white border-[#EAE5D8]'
                }`}
              >
                {/* Right-side faded photo or custom SVG emblem (desaturated grey when unavailable) */}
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
                    <GasBijliEmblem itemId={item.id} />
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
                        <span>/ {unitDisplay}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mt-1 tabular-nums leading-tight whitespace-nowrap">
                        <span className="text-[12px] font-extrabold text-[#0E8D43]">
                          {resolved.priceText}
                        </span>
                        <span className="text-[9.5px] font-medium text-[#6B7280] ml-1">
                          / {unitDisplay}
                        </span>
                      </p>
                      <p
                        className={`text-[9px] font-bold leading-tight mt-0.5 truncate ${
                          sourceMeta.tone === 'official'
                            ? 'text-[#0B7A43]'
                            : sourceMeta.tone === 'derived'
                              ? 'text-[#C26A0E]'
                              : 'text-[#4B5563]'
                        }`}
                      >
                        {sourceMeta.label}
                        {record?.notificationId ? ` · #${record.notificationId}` : ''}
                      </p>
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

                        {/* Fuel & Utility semantic badges: UP = RED (costlier), DOWN = GREEN (cheaper) */}
                        {resolved.deltaAmount !== null && resolved.deltaDirection && (
                          <span
                            className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold tabular-nums whitespace-nowrap ${
                              resolved.deltaDirection === 'up'
                                ? 'bg-[#DC2626] text-white'
                                : resolved.deltaDirection === 'down'
                                  ? 'bg-[#16A34A] text-white'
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
          <p className="text-sm font-bold text-[#171717]">No matching Gas item found</p>
          <p className="text-xs text-[#6B7280]">
            Try searching for LPG, CNG, or Sui Gas Unit.
          </p>
        </div>
      )}
      <p className="text-[10.5px] text-[#4B5563] bg-[#FFF8F0] border border-[#EAE2CE] rounded-xl px-3 py-2 leading-snug">
        Source notes: All Gas items shown here are sourced from official{' '}
        <span className="font-semibold">PBS Weekly SPI (pbs.gov.pk)</span> reports. LPG rates are survey-derived from 11.67 kg cylinders (not OGRA notified LPG). Sui Gas is reported per <span className="font-semibold">MMBTU</span>. &ldquo;Eff&rdquo; shows today&rsquo;s Pakistan date (Asia/Karachi); &ldquo;Pub&rdquo; shows the original PBS publication date. Standalone Petrol, Diesel, Gold &amp; Dollar tools remain separate.
      </p>
    </section>
  );
}
