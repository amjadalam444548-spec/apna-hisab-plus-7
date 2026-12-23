import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Coins,
  Fuel,
  LayoutGrid,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { Language } from '../../types';
import { isRtlLanguage } from '../../lib/i18n';
import {
  getOnboardingStrings,
  nextOnboardingStep,
  ONBOARDING_TOTAL_STEPS,
  prevOnboardingStep,
  type OnboardingSlideId,
} from '../../lib/onboarding';
import { ApnaHisabLogo } from '../ApnaHisabLogo';

interface OnboardingScreensProps {
  lang: Language;
  onComplete: () => void;
  onSkip: () => void;
}

const SLIDE_ICONS: Record<OnboardingSlideId, typeof Coins> = {
  gold: Coins,
  petrol: Fuel,
  diesel: Truck,
  hisab: Briefcase,
  all_tools: LayoutGrid,
};

/**
 * Lightweight five-screen first-visit introduction overlay.
 * Preserves the existing Green (#0B7A43), Orange (#F97316), and Cream (#FFF8F0) palette.
 * Stores no personal information and never blocks access (Skip is always available).
 */
export function OnboardingScreens({ lang, onComplete, onSkip }: OnboardingScreensProps) {
  const [step, setStep] = useState(0);
  const copy = getOnboardingStrings(lang);
  const isRtl = isRtlLanguage(lang);
  const slide = copy.slides[step];
  const Icon = SLIDE_ICONS[slide.id];
  const isFirst = step === 0;
  const isLast = step === ONBOARDING_TOTAL_STEPS - 1;
  const isDieselNotice = slide.id === 'diesel';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSkip();
      else if (e.key === 'ArrowRight') {
        setStep((s) => (isRtl ? prevOnboardingStep(s) : nextOnboardingStep(s)));
      } else if (e.key === 'ArrowLeft') {
        setStep((s) => (isRtl ? nextOnboardingStep(s) : prevOnboardingStep(s)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isRtl, onSkip]);

  const progressPct = ((step + 1) / ONBOARDING_TOTAL_STEPS) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-[#FFF8F0] flex flex-col items-center justify-between overflow-y-auto px-4 py-5"
    >
      <div className="w-full max-w-[430px] flex-1 flex flex-col justify-between gap-4">
        {/* Top bar: Brand + Skip */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ApnaHisabLogo size={36} />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0B7A43] leading-tight truncate">
                Apna Hisab Plus
              </p>
              <p className="text-[11px] font-semibold text-[#777777] tabular-nums">
                {copy.stepLabel(step + 1, ONBOARDING_TOTAL_STEPS)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[38px] px-3.5 rounded-xl border border-[#C4E2D2] bg-white text-xs font-bold text-[#0B7A43] hover:bg-[#E8F5EC] transition-colors cursor-pointer shrink-0"
          >
            {copy.skip}
          </button>
        </div>

        {/* Progress bar */}
        <div
          className="w-full h-1.5 rounded-full bg-[#E8F5EC] overflow-hidden"
          role="progressbar"
          aria-valuenow={step + 1}
          aria-valuemin={1}
          aria-valuemax={ONBOARDING_TOTAL_STEPS}
          aria-label={copy.stepLabel(step + 1, ONBOARDING_TOTAL_STEPS)}
        >
          <div
            className="h-full bg-[#0B7A43] rounded-full transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Active Slide Card */}
        <div className="card-surface p-5 sm:p-6 space-y-4 my-auto border-[#C4E2D2] bg-white">
          <div className="flex items-start justify-between gap-3">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border ${
                isDieselNotice
                  ? 'bg-[#FFF8F0] border-[#F97316]/40 text-[#F97316]'
                  : 'bg-[#E8F5EC] border-[#C4E2D2] text-[#0B7A43]'
              }`}
            >
              <Icon className="w-7 h-7" strokeWidth={2} />
            </div>

            {slide.badge && (
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FFF8F0] border border-[#F97316]/40 text-[#F97316] shrink-0">
                {slide.badge}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <h1
              id="onboarding-title"
              className="text-xl font-extrabold text-[#171717] leading-snug"
            >
              {slide.title}
            </h1>
            <p className="text-sm text-[#777777] leading-relaxed">{slide.subtitle}</p>
          </div>

          <ul className="space-y-2.5 pt-1">
            {slide.bullets.map((line, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-[#171717] leading-relaxed">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-1 ${
                    isDieselNotice ? 'text-[#F97316]' : 'text-[#0B7A43]'
                  }`}
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {slide.note && (
            <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#777777] leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#0B7A43] shrink-0 mt-0.5" />
              <span>{slide.note}</span>
            </div>
          )}
        </div>

        {/* Bottom Controls + Step Dots */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
            {copy.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                tabIndex={-1}
                onClick={() => setStep(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === step ? 'w-6 bg-[#F97316]' : 'w-2 bg-[#C4E2D2]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => setStep((s) => prevOnboardingStep(s))}
              className="min-h-[46px] px-4 rounded-xl border border-[#C4E2D2] bg-white text-sm font-bold text-[#0B7A43] hover:bg-[#E8F5EC] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              <span>{copy.back}</span>
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={onComplete}
                className="flex-1 min-h-[46px] px-5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => nextOnboardingStep(s))}
                className="flex-1 min-h-[46px] px-5 rounded-xl bg-[#0B7A43] hover:bg-[#086B3C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{copy.next}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
