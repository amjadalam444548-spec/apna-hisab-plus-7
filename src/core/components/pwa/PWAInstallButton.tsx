import React, { useState, useEffect } from 'react';
import { ArrowDown, Download, Share2, X, Smartphone, Monitor, ExternalLink, Info } from 'lucide-react';
import { usePWAInstall } from './usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
  lang?: string;
}

type GuideTab = 'android' | 'ios' | 'desktop';

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ className = '', lang = 'en' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const isUr = lang === 'ur';

  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
  const defaultTab: GuideTab = isIOS ? 'ios' : isAndroid ? 'android' : 'desktop';
  const [activeTab, setActiveTab] = useState<GuideTab>(defaultTab);

  // Close modal on Escape key
  useEffect(() => {
    if (!showModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal]);

  if (isInstalled) {
    return null;
  }

  const openGuide = () => {
    setActiveTab(isIOS ? 'ios' : isAndroid ? 'android' : 'desktop');
    setShowModal(true);
  };

  const handleInstallAction = async () => {
    if (isInstallable) {
      const result = await install();
      if (!result) {
        openGuide();
      }
    } else {
      openGuide();
    }
  };

  const handleGreenButtonClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (!result) {
        openGuide();
      }
    } else {
      openGuide();
    }
  };

  const isInIframe = typeof window !== 'undefined' && (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const appUrl = typeof window !== 'undefined' && window.location?.href
    ? window.location.href
    : 'https://apnahisabplus.com';

  return (
    <div className={`flex flex-col items-stretch gap-2 shrink-0 ${className}`}>
      {/* Existing Green Install Button */}
      <button
        type="button"
        onClick={handleGreenButtonClick}
        className="min-h-[38px] px-3.5 rounded-xl bg-[#087A43] hover:bg-[#066437] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{isUr ? 'ایپ انسٹال کریں' : 'Install App'}</span>
      </button>

      {/* Red Download Button Directly Below */}
      <button
        type="button"
        onClick={handleInstallAction}
        className="min-h-[38px] px-3.5 rounded-xl bg-white border-2 border-red-500 hover:bg-red-50 text-red-600 text-xs font-extrabold tracking-wide inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
      >
        <ArrowDown className="w-4 h-4 shrink-0 text-red-600" />
        <span>DOWNLOAD</span>
      </button>

      {/* Universal In-App PWA Install Guidance Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5DFCD] shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[#F0EBE1] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#E8F5EC] flex items-center justify-center text-[#087A43]">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <h3 id="pwa-install-title" className="text-sm sm:text-base font-extrabold text-[#171717]">
                    {isUr ? 'اپنا حساب پلس انسٹال کریں' : 'Install Apna Hisab Plus'}
                  </h3>
                  <p className="text-[11px] text-[#777777]">
                    {isUr ? 'آف لائن اور فوری رسائی کے لیے' : 'For fast & offline home screen access'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label={isUr ? 'بند کریں' : 'Close guide'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:bg-[#F3EFE2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Platform Selector Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-[#F5F2EB] rounded-xl text-xs font-bold text-[#555555]">
              <button
                type="button"
                onClick={() => setActiveTab('android')}
                className={`flex-1 py-1.5 px-2 rounded-lg inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  activeTab === 'android' ? 'bg-white text-[#087A43] shadow-xs' : 'hover:text-[#171717]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Android</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ios')}
                className={`flex-1 py-1.5 px-2 rounded-lg inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  activeTab === 'ios' ? 'bg-white text-[#087A43] shadow-xs' : 'hover:text-[#171717]'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>iPhone / iPad</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('desktop')}
                className={`flex-1 py-1.5 px-2 rounded-lg inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  activeTab === 'desktop' ? 'bg-white text-[#087A43] shadow-xs' : 'hover:text-[#171717]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>PC / Laptop</span>
              </button>
            </div>

            {/* Tab 1: Android Instructions */}
            {activeTab === 'android' && (
              <div className="rounded-xl bg-[#F8FAF8] border border-[#C4E2D2] p-4 space-y-2.5 text-xs text-[#171717]">
                <p className="font-bold text-[#087A43] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-[#087A43] shrink-0" />
                  <span>{isUr ? 'اینڈرائیڈ پر انسٹال کرنے کا طریقہ' : 'How to install on Android'}</span>
                </p>
                <ol className="list-decimal ps-4 space-y-1.5 text-[#555555] leading-relaxed text-[11.5px]">
                  <li>
                    {isUr ? (
                      <>Chrome براؤزر کے اوپر دائیں کونے میں <strong>تین نقطوں (⋮)</strong> پر ٹیپ کریں۔</>
                    ) : (
                      <>Tap the <strong>three dots (⋮)</strong> in Chrome’s top-right corner.</>
                    )}
                  </li>
                  <li>
                    {isUr ? (
                      <>مینو میں سے <strong>"Install app"</strong> یا <strong>"Add to Home screen"</strong> منتخب کریں۔</>
                    ) : (
                      <>Select <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong> from the menu.</>
                    )}
                  </li>
                  <li>
                    {isUr ? (
                      <>پاپ اپ میں <strong>"Install"</strong> پر کلک کریں۔ ایپ فوراً آپ کے فون میں شامل ہو جائے گی۔</>
                    ) : (
                      <>Tap <strong>"Install"</strong> to confirm. The app will be added to your home screen.</>
                    )}
                  </li>
                </ol>
              </div>
            )}

            {/* Tab 2: iOS Instructions */}
            {activeTab === 'ios' && (
              <div className="rounded-xl bg-[#FFF8F0] border border-[#F97316]/30 p-4 space-y-2.5 text-xs text-[#171717]">
                <p className="font-bold text-[#C2410C] flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-[#F97316] shrink-0" />
                  <span>{isUr ? 'آئی فون / آئی پیڈ پر انسٹال کرنے کا طریقہ' : 'How to install on iPhone & iPad'}</span>
                </p>
                <ol className="list-decimal ps-4 space-y-1.5 text-[#555555] leading-relaxed text-[11.5px]">
                  <li>
                    {isUr ? (
                      <>Safari براؤزر کے نیچے موجود <strong>Share</strong> آئیکن (باکس اور تیر) پر ٹیپ کریں۔</>
                    ) : (
                      <>Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom of Safari.</>
                    )}
                  </li>
                  <li>
                    {isUr ? (
                      <>نیچے اسکرول کریں اور <strong>"Add to Home Screen"</strong> پر کلک کریں۔</>
                    ) : (
                      <>Scroll down and tap <strong>"Add to Home Screen"</strong>.</>
                    )}
                  </li>
                  <li>
                    {isUr ? (
                      <>اوپر دائیں کونے میں <strong>"Add"</strong> پر ٹیپ کریں۔ ایپ انسٹال ہو جائے گی۔</>
                    ) : (
                      <>Tap <strong>"Add"</strong> in the top-right corner to finish.</>
                    )}
                  </li>
                </ol>
              </div>
            )}

            {/* Tab 3: Desktop Instructions */}
            {activeTab === 'desktop' && (
              <div className="rounded-xl bg-[#F0F7FF] border border-[#B9D5F2] p-4 space-y-2.5 text-xs text-[#171717]">
                <p className="font-bold text-[#1D4ED8] flex items-center gap-1.5">
                  <Monitor className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span>{isUr ? 'کمپیوٹر یا لیپ ٹاپ پر انسٹالیشن' : 'How to install on PC or Laptop'}</span>
                </p>
                <ol className="list-decimal ps-4 space-y-1.5 text-[#555555] leading-relaxed text-[11.5px]">
                  <li>
                    {isUr ? (
                      <>Chrome یا Edge کے ایڈریس بار میں دائیں جانب موجود <strong>Install آئیکن (⊕)</strong> پر کلک کریں۔</>
                    ) : (
                      <>Click the <strong>Install icon (⊕)</strong> on the right side of Chrome or Edge address bar.</>
                    )}
                  </li>
                  <li>
                    {isUr ? (
                      <>یا براؤزر مینو (⋮) کھول کر <strong>"Install Apna Hisab Plus"</strong> منتخب کریں۔</>
                    ) : (
                      <>Or open the browser menu (⋮) and select <strong>"Install Apna Hisab Plus"</strong>.</>
                    )}
                  </li>
                  <li>
                    {isUr ? (
                      <><strong>"Install"</strong> پر کلک کر کے تصدیق کریں۔</>
                    ) : (
                      <>Click <strong>"Install"</strong> to confirm desktop window mode.</>
                    )}
                  </li>
                </ol>
              </div>
            )}

            {/* Iframe Preview Notice (if running in preview frame) */}
            {isInIframe && (
              <div className="rounded-xl bg-[#FFFDEB] border border-[#FDE68A] p-3 text-[11px] text-[#78350F] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-1">
                  <p>
                    {isUr
                      ? 'نوٹ: آپ اس وقت ویب سائٹ کا اندرونی پریویو دیکھ رہے ہیں۔ براہِ راست انسٹالیشن کے لیے ویب سائٹ کو براؤزر میں کھولیں۔'
                      : 'Note: You are currently viewing inside an embedded preview frame. For direct native installation, open directly in your browser.'}
                  </p>
                  <a
                    href={appUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#087A43] hover:underline"
                  >
                    <span>{isUr ? 'براؤزر میں کھولیں' : 'Open in Browser'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            {/* Bottom Close Button */}
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="w-full h-10 rounded-xl bg-[#087A43] hover:bg-[#066437] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {isUr ? 'بند کریں' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
