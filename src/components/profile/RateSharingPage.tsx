import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import type { AppSettings, RatesState } from '../../types';
import { loadCachedCryptoRates } from '../../lib/crypto';
import {
  buildSixPublicRateMessages,
  type RateMessageId,
} from '../../lib/publicRateMessages';

interface RateSharingPageProps {
  settings: AppSettings;
  rates: RatesState;
}

/**
 * Independent Rate Sharing sub-page inside Profile & Settings.
 * Displays six separate public-only WhatsApp message cards (GOLD, PETROL,
 * DOLLAR / CURRENCY, CRYPTO / USDT, HAJJ WA ZAKAT, BUSINESS HISAB),
 * each with independent Copy and Share icons.
 * Never includes private savings, goals, transactions, profile, or ledger data.
 */
export function RateSharingPage({ settings, rates }: RateSharingPageProps) {
  const isUr = settings.language === 'ur';
  const [cryptoState, setCryptoState] = useState(() => loadCachedCryptoRates());
  const [copiedId, setCopiedId] = useState<RateMessageId | null>(null);

  useEffect(() => {
    setCryptoState(loadCachedCryptoRates());
  }, [rates.fxMeta?.fetchedAt]);

  const messages = useMemo(
    () =>
      buildSixPublicRateMessages({
        rates,
        cryptoState,
        settings: {
          language: settings.language,
          country: settings.country,
          currency: settings.currency,
        },
      }),
    [rates, cryptoState, settings.language, settings.country, settings.currency]
  );

  const handleCopy = async (id: RateMessageId, text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      // Ignore clipboard failures silently
    }
  };

  const handleShare = async (title: string, text: string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        return;
      } catch {
        // User cancelled or native share unsupported — do not force redirect
        return;
      }
    }
    // Fallback opens WhatsApp share composer manually via anchor click (no auto-send)
    const a = document.createElement('a');
    a.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-3">
      {/* Header Banner */}
      <div className="bg-[#1E7A4C] text-white rounded-2xl p-3.5 space-y-1">
        <p className="text-[10px] font-bold tracking-wider text-[#E8F5F0]">
          APNA HISAB PLUS
        </p>
        <h2 className="text-base font-bold leading-tight">
          {isUr ? 'موجودہ ریٹس شیئر کریں' : 'Share Current Rates'}
        </h2>
        <p className="text-xs text-[#E8F5F0]">
          {isUr
            ? 'اپنا حساب پلس — موجودہ ریٹس کے پیغامات'
            : 'Select a message to copy or share.'}
        </p>
      </div>

      {/* Privacy Notice */}
      <div className="rounded-xl bg-[#E8F5F0] border border-[#D1E7DC] px-3 py-2 flex items-start gap-2 text-[10.5px] text-[#1E7A4C] leading-snug">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>
          {isUr
            ? 'ان پیغامات میں صرف عوامی مارکیٹ ریٹس شامل ہیں۔ کوئی ذاتی بچت، اہداف یا لین دین کا ریکارڈ شامل نہیں۔'
            : 'Only public rate information is included. No savings, goals, transactions, profile, or private business records are ever shared.'}
        </span>
      </div>

      {/* Six Independent Message Cards */}
      <div className="space-y-3">
        {messages.map((item) => {
          const isCopied = copiedId === item.id;
          const statusText =
            item.status === 'live'
              ? isUr
                ? 'لائیو'
                : 'Live'
              : item.status === 'cached'
                ? isUr
                  ? 'کیش'
                  : 'Cached'
                : isUr
                  ? 'دستیاب نہیں'
                  : 'Unavailable';

          const statusClass =
            item.status === 'live'
              ? 'bg-[#E8F5F0] text-[#1E7A4C] border-[#D1E7DC]'
              : item.status === 'cached'
                ? 'bg-[#FFF8F0] text-[#FF7A00] border-[#FF7A00]/30'
                : 'bg-[#F5F5F5] text-[#6B7280] border-[#E5E7EB]';

          return (
            <article
              key={item.id}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-3 space-y-2.5"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-xs font-extrabold text-[#1E7A4C] truncate">
                      {isUr ? item.titleUr : item.titleEn}
                    </h3>
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-md border ${statusClass}`}
                    >
                      {statusText}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#6B7280] mt-0.5">
                    {isUr ? item.subtitleUr : item.subtitleEn}
                  </p>
                </div>

                {/* Two Independent Icon Buttons: Copy & Share */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.id, item.message)}
                    aria-label={`Copy ${item.titleEn} message`}
                    title={`Copy ${item.titleEn}`}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                      isCopied
                        ? 'bg-[#1E7A4C] border-[#1E7A4C] text-white'
                        : 'bg-[#E8F5F0] border-[#D1E7DC] text-[#1E7A4C] hover:bg-[#d7eee3]'
                    }`}
                  >
                    {isCopied ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleShare(`APNA HISAB PLUS — ${item.titleEn}`, item.message)}
                    aria-label={`Share ${item.titleEn} on WhatsApp`}
                    title={`Share ${item.titleEn}`}
                    className="w-8 h-8 rounded-lg bg-[#FF7A00] hover:bg-[#e56d00] text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Formatted Message Preview */}
              <pre
                className="whitespace-pre-wrap rounded-xl bg-[#F5F5F5] border border-[#E5E7EB] p-2.5 text-[11px] text-[#171717] font-sans leading-relaxed"
                dir={isUr ? 'rtl' : 'ltr'}
              >
                {item.message}
              </pre>

              {/* Independent Copy Confirmation */}
              {isCopied && (
                <p
                  role="status"
                  className="text-[11px] font-bold text-[#1E7A4C] flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isUr
                      ? 'پیغام کامیابی سے کاپی ہو گیا۔'
                      : 'Message copied successfully.'}
                  </span>
                </p>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
