import { AlertCircle } from 'lucide-react';
import type { Language } from '../types/types';
import { getTranslations } from '../config/i18n';
import { PWAInstallButton } from './pwa/PWAInstallButton';

interface FooterDisclaimerProps {
  lang: Language;
}

export function FooterDisclaimer({ lang }: FooterDisclaimerProps) {
  const t = getTranslations(lang);
  return (
    <footer
      aria-label={t.disclaimerTitle}
      className="mt-5 mb-4 rounded-2xl bg-white border border-[#C4E2D2] px-4 py-4 text-[11.5px] sm:text-xs text-[#777777] leading-relaxed space-y-3.5 shadow-sm"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-[#087A43] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="min-w-0">{t.disclaimerText}</p>
      </div>

      <div className="pt-3 border-t border-[#E8F5EC] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="min-w-0 text-center sm:text-start">
          <p className="text-xs font-bold text-[#171717]">
            {lang === 'ur' ? 'اپنا حساب پلس موبائل ایپ' : 'Apna Hisab Plus Mobile App'}
          </p>
          <p className="text-[11px] text-[#777777] mt-0.5">
            {lang === 'ur' ? 'فوری انسٹالیشن اور آف لائن رسائی' : 'Quick installation & fast offline access'}
          </p>
        </div>
        <PWAInstallButton lang={lang} />
      </div>
    </footer>
  );
}
