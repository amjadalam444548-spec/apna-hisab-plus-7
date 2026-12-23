import { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ADS_CONFIG, isAdvertisingConfigured } from '../config/adsConfig';
import type { AdConsentChoice } from '../lib/db';

interface BannerAdSlotProps {
  consent: AdConsentChoice;
  onConsentChange: (choice: AdConsentChoice) => void;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Designated small responsive bottom banner advertisement container.
 * - Banner-only (max height 90px). Never full-screen, pop-up, interstitial, video, or audio.
 * - Never receives financial records, transactions, income, expenses, or savings data.
 * - Never loads third-party ad scripts unless BOTH:
 *     (a) real provider credentials are configured via VITE_ADSENSE_* env vars, AND
 *     (b) the user has explicitly granted advertising consent.
 */
export function BannerAdSlot({ consent, onConsentChange }: BannerAdSlotProps) {
  const configured = isAdvertisingConfigured();
  const adPushedRef = useRef(false);
  const [scriptError, setScriptError] = useState(false);

  useEffect(() => {
    if (!configured || consent !== 'granted') return;

    const scriptId = 'ahp-adsense-script';
    const pushSlot = () => {
      if (adPushedRef.current) return;
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        adPushedRef.current = true;
      } catch {
        setScriptError(true);
      }
    };

    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (existing) {
      pushSlot();
      return;
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      ADS_CONFIG.clientId
    )}`;
    script.onload = pushSlot;
    script.onerror = () => setScriptError(true);
    document.head.appendChild(script);
  }, [configured, consent]);

  // Credentials not configured: ads remain disabled with a compact, honest placeholder slot.
  if (!configured) {
    return (
      <aside
        aria-label="Advertisement"
        className="mt-3 mb-2 rounded-xl border border-dashed border-[#C4E2D2] bg-white/80 px-3.5 py-2.5 text-center"
      >
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#777777]">
          Advertisement · Sponsored
        </p>
        <p className="text-[11px] text-[#777777] mt-0.5">
          Small banner ad slot ready — advertisements are disabled until provider credentials are configured.
        </p>
      </aside>
    );
  }

  // Configured, waiting for explicit consent before loading third-party ad scripts.
  if (consent === 'unset') {
    return (
      <aside
        aria-label="Advertising privacy choices"
        className="mt-3 mb-2 rounded-xl border border-[#C4E2D2] bg-white px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
      >
        <div className="flex items-start gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#087A43] shrink-0 mt-0.5" />
          <p className="text-[11px] text-[#777777] leading-snug">
            <strong className="text-[#171717]">Optional Small Banner Ads:</strong> Allow third-party banner ads? No financial records are ever shared with advertisers.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onConsentChange('denied')}
            className="min-h-[34px] px-3 rounded-lg bg-[#FFF8F0] border border-[#C4E2D2] text-[#171717] text-[11px] font-bold cursor-pointer"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => onConsentChange('granted')}
            className="min-h-[34px] px-3 rounded-lg bg-[#087A43] text-white text-[11px] font-bold cursor-pointer"
          >
            Allow Banners
          </button>
        </div>
      </aside>
    );
  }

  if (consent === 'denied') {
    return null;
  }

  // Configured + consent granted: render responsive horizontal small banner container only.
  return (
    <aside
      aria-label="Advertisement"
      className="mt-3 mb-2 rounded-xl border border-[#C4E2D2] bg-white px-2.5 py-2 text-center overflow-hidden"
    >
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#777777] mb-1">
        Advertisement
      </p>
      {scriptError ? (
        <p className="text-[11px] text-[#777777] py-2">Banner ad could not be loaded.</p>
      ) : (
        <div className="min-h-[50px] max-h-[90px] w-full flex items-center justify-center overflow-hidden">
          <ins
            className="adsbygoogle"
            style={{ display: 'block', width: '100%', maxHeight: '90px' }}
            data-ad-client={ADS_CONFIG.clientId}
            data-ad-slot={ADS_CONFIG.slotId}
            data-ad-format="horizontal"
            data-full-width-responsive="false"
          />
        </div>
      )}
    </aside>
  );
}
