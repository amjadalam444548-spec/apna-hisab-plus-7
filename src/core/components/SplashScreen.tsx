import { useEffect, useRef, useState } from 'react';
import { ApnaHisabLogo } from './ApnaHisabLogo';

interface SplashScreenProps {
  /** Called right as the exit fade begins (allows overlays underneath to prepare smoothly). */
  onExitStart?: () => void;
  /** Called after the exit fade finishes so the splash screen can unmount cleanly. */
  onComplete: () => void;
}

const SPLASH_HOLD_MS = 3950;
const SPLASH_EXIT_MS = 550;
const SPLASH_TOTAL_MS = SPLASH_HOLD_MS + SPLASH_EXIT_MS;

/**
 * Branded startup splash screen shown on every visit and browser refresh.
 * Reuses the exact official inline SVG ApnaHisabLogo component without alteration.
 */
export function SplashScreen({ onExitStart, onComplete }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const onExitStartRef = useRef(onExitStart);
  const onCompleteRef = useRef(onComplete);
  const finishedRef = useRef(false);

  useEffect(() => {
    onExitStartRef.current = onExitStart;
    onCompleteRef.current = onComplete;
  }, [onExitStart, onComplete]);

  useEffect(() => {
    finishedRef.current = false;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
      onExitStartRef.current?.();
    }, SPLASH_HOLD_MS);

    const doneTimer = window.setTimeout(() => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      onCompleteRef.current();
    }, SPLASH_TOTAL_MS);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div
      dir="ltr"
      aria-label="Apna Hisab Plus"
      aria-hidden={exiting}
      className={`ahp-splash-root fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden px-6 select-none touch-none ${
        exiting ? 'ahp-splash-exiting pointer-events-none' : ''
      }`}
    >
      {/* Subtle brand top accent line */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#087A43] via-[#1E7A4C] to-[#FF7A00]"
      />

      {/* Refined compositor-only ambient background glow (green & orange on cream) */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="ahp-splash-ambient-green absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[520px] sm:h-[520px] rounded-full" />
        <div className="ahp-splash-ambient-orange absolute right-[-8%] bottom-[-6%] w-[260px] h-[260px] sm:w-[400px] sm:h-[400px] rounded-full" />
        <div className="ahp-splash-ambient-soft absolute left-[-10%] top-[12%] w-[240px] h-[240px] sm:w-[340px] sm:h-[340px] rounded-full" />
      </div>

      {/* Centered brand lockup */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        {/* Official Apna Hisab Plus logo framed inside a clean elevated pedestal */}
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="ahp-splash-ring absolute inset-[-14px] sm:inset-[-18px] rounded-[42px] sm:rounded-[48px] border border-[#087A43]/15"
          />
          <div className="ahp-splash-logo relative w-[144px] h-[144px] sm:w-[160px] sm:h-[160px] rounded-[34px] sm:rounded-[38px] bg-white/95 border border-[#087A43]/10 shadow-[0_24px_60px_-22px_rgba(8,122,67,0.22),0_10px_28px_-14px_rgba(255,122,0,0.12)] flex items-center justify-center">
            <ApnaHisabLogo size={102} />
          </div>
        </div>

        {/* Brand name */}
        <h1 className="ahp-splash-title mt-8 text-[28px] sm:text-[32px] md:text-[36px] font-extrabold tracking-[-0.025em] leading-[1.15] text-[#087A43]">
          Apna Hisab Plus
        </h1>

        {/* Subtle orange/green divider accent */}
        <div
          aria-hidden="true"
          className="ahp-splash-accent mt-3.5 h-[2.5px] w-14 rounded-full bg-gradient-to-r from-[#087A43] via-[#FF7A00] to-[#F97316] origin-center"
        />

        {/* Brand tagline */}
        <p className="ahp-splash-tagline mt-3.5 text-[15px] sm:text-[16px] md:text-[17px] font-medium tracking-[0.015em] text-[#4B5563]">
          Apna Paisa, Apni Bachat
        </p>

        {/* Minimal startup completion bar */}
        <div
          aria-hidden="true"
          className="ahp-splash-track mt-11 w-[148px] sm:w-[172px] h-[2.5px] rounded-full bg-[#087A43]/12 overflow-hidden"
        >
          <div className="ahp-splash-progress h-full w-full rounded-full origin-left bg-gradient-to-r from-[#087A43] via-[#1E7A4C] to-[#FF7A00]" />
        </div>
      </div>
    </div>
  );
}
