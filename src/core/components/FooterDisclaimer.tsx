import { AlertCircle } from 'lucide-react';
import type { Language } from '../types/types';
import { getTranslations } from '../config/i18n';

interface FooterDisclaimerProps {
  lang: Language;
}

export function FooterDisclaimer({ lang }: FooterDisclaimerProps) {
  const t = getTranslations(lang);
  return (
    <footer
      aria-label={t.disclaimerTitle}
      className="mt-5 mb-2 rounded-xl bg-white border border-[#C4E2D2] px-3.5 py-3 text-[11px] sm:text-xs text-[#777777] leading-relaxed"
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="w-4 h-4 text-[#087A43] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="min-w-0">{t.disclaimerText}</p>
      </div>
    </footer>
  );
}
