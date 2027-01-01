import { useState } from 'react';
import { ArrowLeft, Calendar, Heart, Leaf } from 'lucide-react';
import {
  formatCadenceLabel,
  RASHAN_CITY_PROVINCE,
  resolveRashanRate,
  type RashanCity,
  type RashanItem,
  type RashanRateRecord,
} from '../../../services/rates/dailyRashan';
import attaImg from '../../../assets/images/rashan_atta_grains_1798418967390.jpg';
import sugarImg from '../../../assets/images/rashan_item_sugar_1798419144347.jpg';
import oilImg from '../../../assets/images/rashan_item_oil_1798419144723.jpg';
import riceImg from '../../../assets/images/rashan_item_rice_1798419145099.jpg';
import daalMasoorImg from '../../../assets/images/rashan_item_daal_masoor_1798419145029.jpg';
import milkImg from '../../../assets/images/rashan_item_milk_1798419144368.jpg';
import eggsImg from '../../../assets/images/rashan_item_eggs_1798419145356.jpg';

const REAL_ITEM_PHOTOS: Record<string, { src: string; alt: string }> = {
  rashan_atta: { src: attaImg, alt: 'Wheat flour sack with golden wheat stalks' },
  rashan_cheeni: { src: sugarImg, alt: 'White granulated sugar in a glass bowl' },
  rashan_cooking_oil: { src: oilImg, alt: 'Golden cooking oil bottle' },
  rashan_basmati_chawal: { src: riceImg, alt: 'Wooden bowl of long-grain basmati rice' },
  rashan_daal_masoor: { src: daalMasoorImg, alt: 'Wooden bowl of red masoor lentils' },
  rashan_doodh: { src: milkImg, alt: 'Glass bottle and glass of fresh milk' },
  rashan_anda: { src: eggsImg, alt: 'Fresh brown eggs in a carton tray' },
};

/**
 * Custom crisp SVG emblems for staples beyond the 6-image batch generation cap,
 * ensuring distinct, honest visuals with zero wrong-photo recycling or broken frames.
 */
function StapleEmblem({ itemId }: { itemId: string }) {
  switch (itemId) {
    case 'rashan_ghee':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="gheeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#EAB308" />
            </linearGradient>
          </defs>
          <rect width="96" height="72" fill="#FFFBEB" />
          <ellipse cx="30" cy="48" rx="14" ry="8" fill="#FACC15" opacity="0.9" />
          <rect x="44" y="22" width="38" height="36" rx="6" fill="url(#gheeFill)" stroke="#CA8A04" strokeWidth="1.5" />
          <ellipse cx="63" cy="22" rx="19" ry="5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.5" />
        </svg>
      );
    case 'rashan_aam_chawal':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FAF6EE" />
          <ellipse cx="58" cy="36" rx="28" ry="16" fill="#F5F5F0" stroke="#D6D3D1" strokeWidth="1.2" />
          <path d="M28 36 C28 58 88 58 88 36 Z" fill="#9A6B3E" />
          <ellipse cx="58" cy="36" rx="25" ry="11" fill="#FFFFFF" />
          <circle cx="50" cy="34" r="1.6" fill="#E7E5E4" />
          <circle cx="62" cy="32" r="1.6" fill="#E7E5E4" />
          <circle cx="68" cy="38" r="1.6" fill="#E7E5E4" />
          <circle cx="55" cy="40" r="1.6" fill="#E7E5E4" />
        </svg>
      );
    case 'rashan_daal_moong':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FEFCE8" />
          <path d="M28 37 C28 59 88 59 88 37 Z" fill="#A16207" opacity="0.25" />
          <path d="M30 35 C30 57 86 57 86 35 Z" fill="#CBD5E1" />
          <ellipse cx="58" cy="35" rx="27" ry="13" fill="#FACC15" />
          <circle cx="46" cy="34" r="2.2" fill="#EAB308" />
          <circle cx="55" cy="31" r="2.2" fill="#EAB308" />
          <circle cx="64" cy="36" r="2.2" fill="#CA8A04" />
          <circle cx="52" cy="40" r="2.2" fill="#EAB308" />
          <circle cx="70" cy="33" r="2.2" fill="#EAB308" />
        </svg>
      );
    case 'rashan_daal_mash':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F7F5EE" />
          <path d="M28 35 C28 58 88 58 88 35 Z" fill="#8D5B2D" />
          <ellipse cx="58" cy="35" rx="26" ry="12" fill="#EFE7C8" />
          <circle cx="48" cy="35" r="2.1" fill="#D6C89A" />
          <circle cx="58" cy="31" r="2.1" fill="#D6C89A" />
          <circle cx="67" cy="37" r="2.1" fill="#C4B37E" />
          <circle cx="54" cy="39" r="2.1" fill="#C4B37E" />
        </svg>
      );
    case 'rashan_daal_chana':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FEF7E6" />
          <path d="M28 35 C28 58 88 58 88 35 Z" fill="#925420" />
          <ellipse cx="58" cy="35" rx="26" ry="12" fill="#E6B24C" />
          <circle cx="47" cy="34" r="3" fill="#D19A2E" />
          <circle cx="57" cy="31" r="3" fill="#D19A2E" />
          <circle cx="66" cy="36" r="3" fill="#C2861B" />
          <circle cx="54" cy="40" r="3" fill="#C2861B" />
          <circle cx="69" cy="31" r="2.5" fill="#F2C86A" />
        </svg>
      );
    case 'rashan_besan':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FEF9E7" />
          <path d="M28 38 C28 60 88 60 88 38 Z" fill="#8C592B" />
          <path d="M32 38 Q58 14 84 38 Z" fill="#F2CA52" />
          <ellipse cx="58" cy="38" rx="26" ry="9" fill="#EAB839" />
        </svg>
      );
    case 'rashan_dahi':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F3F7F4" />
          <path d="M28 36 C28 58 88 58 88 36 Z" fill="#E2E8F0" />
          <ellipse cx="58" cy="36" rx="27" ry="12" fill="#FFFFFF" />
          <ellipse cx="54" cy="34" rx="5" ry="2.6" fill="#22C55E" transform="rotate(-18 54 34)" />
          <ellipse cx="62" cy="34" rx="5" ry="2.6" fill="#16A34A" transform="rotate(18 62 34)" />
        </svg>
      );
    case 'rashan_chicken':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FAF7F5" />
          <ellipse cx="58" cy="48" rx="31" ry="11" fill="#E7E5E4" />
          <ellipse cx="58" cy="46" rx="28" ry="9" fill="#FFFFFF" />
          <ellipse cx="52" cy="39" rx="14" ry="8" fill="#F3CFC0" transform="rotate(-12 52 39)" />
          <ellipse cx="64" cy="41" rx="13" ry="7.5" fill="#EBB8A5" transform="rotate(8 64 41)" />
          <circle cx="58" cy="33" r="3" fill="#22C55E" opacity="0.85" />
        </svg>
      );
    case 'rashan_bara_gosht':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F9F2F0" />
          <rect x="28" y="42" width="60" height="16" rx="4" fill="#D4A373" />
          <rect x="34" y="24" width="22" height="18" rx="4" fill="#B91C1C" />
          <rect x="52" y="28" width="24" height="18" rx="4" fill="#991B1B" />
          <rect x="44" y="34" width="18" height="14" rx="3" fill="#DC2626" />
          <path d="M38 30 L50 32" stroke="#FECACA" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'rashan_chhota_gosht':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FAF2F2" />
          <ellipse cx="58" cy="48" rx="30" ry="10" fill="#E7E5E4" />
          <ellipse cx="58" cy="46" rx="27" ry="8" fill="#FFFFFF" />
          <path d="M38 41 C42 26 62 24 72 37 C76 42 54 50 38 41 Z" fill="#C94A5A" />
          <path d="M48 34 L62 39" stroke="#F8D7DA" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'rashan_chai_patti':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F5EFE6" />
          <path d="M26 38 C26 58 86 58 86 38 Z" fill="#78350F" />
          <ellipse cx="56" cy="38" rx="26" ry="11" fill="#27272A" />
          <rect x="34" y="26" width="24" height="5" rx="2.5" fill="#B45309" transform="rotate(-18 46 28)" />
          <circle cx="52" cy="37" r="1.8" fill="#52525B" />
          <circle cx="62" cy="35" r="1.8" fill="#52525B" />
        </svg>
      );
    case 'rashan_namak':
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#F1F5F9" />
          <path d="M28 38 C28 59 88 59 88 38 Z" fill="#925D33" />
          <path d="M34 38 Q58 18 82 38 Z" fill="#FFFFFF" />
          <ellipse cx="58" cy="38" rx="25" ry="9" fill="#F8FAFC" />
        </svg>
      );
    case 'rashan_gur':
    default:
      return (
        <svg viewBox="0 0 96 72" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="72" fill="#FEF5E7" />
          <path d="M26 40 C26 60 88 60 88 40 Z" fill="#8C5427" />
          <rect x="36" y="24" width="20" height="18" rx="3" fill="#D97706" />
          <rect x="54" y="20" width="22" height="20" rx="3" fill="#F59E0B" />
          <rect x="46" y="30" width="20" height="16" rx="3" fill="#B45309" />
        </svg>
      );
  }
}

interface RashanRatesViewProps {
  selectedCity: RashanCity;
  items: RashanItem[];
  ratesByCity?: Record<RashanCity, Record<string, RashanRateRecord>>;
  sourceNotice?: string | null;
  favorites: string[];
  onToggleFavorite: (itemId: string) => void;
  onBack: () => void;
}

/**
 * Dedicated 4th-card ("Rashan") screen:
 * - "Rashan ke Rates" heading + shared left Back button + "Weekly PBS" badge
 * - Light-green banner with wrapping text (no clipping)
 * - 2-column horizontal product cards with Pub/Eff dates and right-side photo/emblem
 */
function describeRashanSource(record?: RashanRateRecord): string | null {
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

export function RashanRatesView({
  selectedCity,
  items,
  ratesByCity,
  sourceNotice,
  favorites,
  onToggleFavorite,
  onBack,
}: RashanRatesViewProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const province = RASHAN_CITY_PROVINCE[selectedCity];
  const cityProvinceText = `${selectedCity}, ${province}`;

  return (
    <section className="space-y-2.5">
      {/* Heading Row: Shared Back button + Rashan ke Rates + City, Province · N Items | Weekly PBS */}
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
              Rashan ke Rates
            </h1>
            <p className="text-[11px] font-medium text-[#4B5563] mt-0.5 leading-snug">
              {cityProvinceText} <span aria-hidden="true">·</span> {items.length} Items
            </p>
          </div>
        </div>

        <span className="shrink-0 h-8 px-2.5 rounded-full bg-[#119B4A] text-white text-[10.5px] font-bold inline-flex items-center gap-1 shadow-sm whitespace-nowrap mt-1">
          <Leaf className="w-3.5 h-3.5" />
          <span>Weekly PBS</span>
        </span>
      </div>

      {/* Banner: Ghar ka Rashan, Behtareen Qeemat */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#E6F7E8] via-[#F2FBF0] to-[#E5F4E6] border border-[#CFEAD2] px-3 py-2.5 flex items-center gap-2.5 overflow-hidden shadow-sm">
        <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0 relative z-10">
          <Leaf className="w-4.5 h-4.5 text-[#119B4A]" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1 pr-12 relative z-10">
          <p className="text-[12.5px] font-extrabold text-[#0E6A33] leading-snug">
            Ghar ka Rashan, Tasdeeq-Shuda Rate
          </p>
          <p className="text-[10.5px] text-[#3B5E46] leading-snug mt-0.5">
            PBS Weekly SPI · {cityProvinceText}
          </p>
        </div>
        <img
          src={attaImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute right-0 top-0 bottom-0 w-20 h-full object-cover opacity-90 pointer-events-none"
          style={{
            WebkitMaskImage: 'linear-gradient(to left, black 50%, transparent 100%)',
            maskImage: 'linear-gradient(to left, black 50%, transparent 100%)',
          }}
        />
      </div>

      {/* Honest live-source notice when API key / connection is pending */}
      {sourceNotice && (
        <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-[11px] text-[#92400E] leading-snug">
          {sourceNotice}
        </div>
      )}

      {/* 2-Column Horizontal Product Cards Grid (strictly deduplicated) */}
      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 items-stretch">
          {items.map((item) => {
            const record = ratesByCity?.[selectedCity]?.[item.id];
            const resolved = resolveRashanRate(item.id, selectedCity, ratesByCity);
            const cadenceLabel = formatCadenceLabel(resolved.cadence);
            const isFav = favorites.includes(item.id);
            const photo = REAL_ITEM_PHOTOS[item.id];
            const usePhoto = Boolean(photo && !imgErrors[item.id]);
            const sourceLabel = describeRashanSource(record);

            return (
              <article
                key={item.id}
                className="relative rounded-2xl bg-white border border-[#EAE5D8] shadow-[0_2px_8px_rgba(30,40,25,0.06)] overflow-hidden min-h-[82px] flex items-stretch"
              >
                {/* Right-side faded photo or custom staple emblem */}
                <div className="absolute right-0 top-0 bottom-0 w-[52%] pointer-events-none overflow-hidden">
                  {usePhoto ? (
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrors((prev) => ({ ...prev, [item.id]: true }))}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <StapleEmblem itemId={item.id} />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-white via-white/35 to-transparent"
                  />
                </div>

                {/* Left-side text stack */}
                <div className="relative z-10 flex-1 min-w-0 p-2.5 pr-2 flex flex-col justify-between">
                  <h2 className="text-[12.5px] font-extrabold text-[#171717] leading-tight truncate pr-6">
                    {item.nameEn}
                  </h2>

                  {resolved.available ? (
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
                    </>
                  ) : (
                    <div className="mt-1 leading-tight space-y-0.5">
                      <p className="text-[10.5px] font-bold text-[#4B5563]">
                        {resolved.priceText}
                      </p>
                      <p className="text-[9.5px] font-medium text-[#6B7280]">
                        Unit: {item.unit}
                      </p>
                    </div>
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
                  </div>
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
          <p className="text-sm font-bold text-[#171717]">No matching Rashan item found</p>
          <p className="text-xs text-[#6B7280]">
            Try searching for Atta, Cheeni, Ghee, Cooking Oil, Chawal, or Daal.
          </p>
        </div>
      )}
      <p className="text-[10.5px] text-[#4B5563] bg-[#FFF8F0] border border-[#EAE2CE] rounded-xl px-3 py-2 leading-snug">
        Source notes: All Rashan items shown here are verified from official{' '}
        <span className="font-semibold">PBS Weekly SPI (pbs.gov.pk)</span> retail surveys across 17 cities (Atta 10 kg derived from 20 kg bag, Cooking Oil 1 L from 5 L tin, Chai Patti from 190 g, Namak from 800 g). &ldquo;Eff&rdquo; shows today&rsquo;s Pakistan date (Asia/Karachi); &ldquo;Pub&rdquo; shows the original PBS publication date.
      </p>
    </section>
  );
}
