import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Compass,
  Copy,
  Download,
  HardDrive,
  Info,
  Mail,
  MessageCircle,
  Share2,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import type {
  AppSettings,
  BusinessProfile,
  Country,
  Currency,
  GoldUnit,
  Language,
  ProfileSubPage,
  RatesState,
  UserProfile,
} from '../types';
import { CITIES_BY_COUNTRY } from '../types';
import { getTranslations, LANGUAGE_OPTIONS } from '../lib/i18n';
import {
  COUNTRY_LIST,
  CURRENCY_LIST,
  getCountryConfig,
  getGoldUnitLabel,
} from '../lib/countries';
import { buildWhatsAppSummary, type LedgerSummary } from '../lib/accounting';
import { ApnaHisabLogo } from './ApnaHisabLogo';
import { RateSharingPage } from './profile/RateSharingPage';

export interface BackupFeedback {
  kind: 'success' | 'error';
  message: string;
}

interface ProfileViewProps {
  settings: AppSettings;
  profile: UserProfile;
  businessProfile: BusinessProfile;
  summary: LedgerSummary;
  rates: RatesState;
  initialSubPage?: ProfileSubPage;
  backupFeedback?: BackupFeedback | null;
  storageBytes: number;
  onBack: () => void;
  onSaveProfile: (profile: UserProfile) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onRequestWipeData: () => void;
  onReplayOnboarding?: () => void;
}

const SUPPORT_EMAIL = 'amjadalam444548@gmail.com';

export function ProfileView({
  settings,
  profile,
  businessProfile,
  summary,
  rates,
  initialSubPage = 'main',
  backupFeedback,
  storageBytes,
  onBack,
  onSaveProfile,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onRequestWipeData,
  onReplayOnboarding,
}: ProfileViewProps) {
  const t = getTranslations(settings.language);
  const countryCfg = getCountryConfig(settings.country);
  const [subPage, setSubPage] = useState<ProfileSubPage>(initialSubPage);

  useEffect(() => {
    setSubPage(initialSubPage);
  }, [initialSubPage]);

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [contactEmail, setContactEmail] = useState(profile.contactEmail ?? '');
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(profile.name);
    setEmail(profile.email);
    setPhone(profile.phone);
    setContactEmail(profile.contactEmail ?? '');
  }, [profile]);

  const handleSaveProfile = () => {
    onSaveProfile({
      ...profile,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      contactEmail: contactEmail.trim(),
      updatedAt: Date.now(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSaveProfile({
          ...profile,
          avatarDataUrl: reader.result,
          updatedAt: Date.now(),
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const cityList = CITIES_BY_COUNTRY[settings.country] ?? CITIES_BY_COUNTRY.PK;
  const whatsappText = buildWhatsAppSummary(
    summary,
    settings.currency,
    settings.language,
    businessProfile.shopName,
    profile.name
  );

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (subPage !== 'main') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSubPage('main')}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer"
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <h1 className="text-xl font-bold text-[#171717]">
            {subPage === 'about'
              ? t.aboutUs
              : subPage === 'privacy'
                ? t.privacyPolicy
                : subPage === 'contact'
                  ? t.contactUs
                  : subPage === 'rate_sharing'
                    ? settings.language === 'ur'
                      ? 'واٹس ایپ پر موجودہ ریٹس شیئر کریں'
                      : 'Share Current Rates'
                    : t.whatsappShare}
          </h1>
        </div>

        {subPage === 'rate_sharing' && (
          <RateSharingPage settings={settings} rates={rates} />
        )}

        {subPage === 'about' && (
          <div className="card-surface p-5 space-y-4">
            <div className="flex items-center gap-4">
              <ApnaHisabLogo size={64} />
              <div>
                <h2 className="text-lg font-bold text-[#087A43]">Apna Hisab Plus</h2>
                <p className="font-urdu-brand text-base font-bold text-[#087A43]" dir="rtl">
                  اپنا حساب پلس
                </p>
              </div>
            </div>
            <p className="text-sm text-[#171717] leading-relaxed">
              Apna Hisab Plus is a global personal and small-business accounting web application supporting 10 languages, automatic IP-based country detection (no GPS), live exchange rates, country-specific gold calculators, household budgeting, business ledgers, and savings goals.
            </p>
            <p className="text-xs text-[#777777]">{t.localDataNotice}</p>
          </div>
        )}

        {subPage === 'privacy' && (
          <div className="card-surface p-5 space-y-4 text-sm text-[#171717] leading-relaxed">
            <p className="text-xs text-[#777777]">
              Effective for Apna Hisab Plus - Website. This Privacy Policy accurately reflects how this static, ad-free website works without user accounts, Firebase, or a private application backend.
            </p>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">1. Approximate IP-Based Country Detection (No GPS)</h2>
              <p className="text-[#777777]">
                On your first visit (if country detection has not already been completed or manually overridden), Apna Hisab Plus performs an approximate IP-based country lookup using third-party geolocation services (<strong>ipwho.is</strong>, with fallback to <strong>get.geojs.io</strong>) solely to suggest your initial country, flag, currency, and local measurement units. Standard request metadata (such as your IP address and browser user agent) is transmitted directly to those services. This feature is optional—you may manually select country, language, currency, and units at any time. We never request GPS permission, never store your exact location, and never send financial records to geolocation services.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">2. LocalStorage-Based Financial Data Storage (Unencrypted)</h2>
              <p className="text-[#777777]">
                All financial records you create—including transactions, household income and expenses, savings goals, savings records, My Maps saving grids, business entries, loans, fuel logs, gold calculations, and local preferences—are stored exclusively inside your browser&apos;s LocalStorage on your own device as <strong>plain, unencrypted JSON data</strong>. Anyone with direct access to your unlocked device or browser profile may view or modify local storage. Clearing browser data, resetting site storage, or uninstalling your browser can permanently delete these records unless you maintain exported JSON backups.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">3. No Account or Login Requirement</h2>
              <p className="text-[#777777]">
                Apna Hisab Plus opens directly with zero registration, Google Login, email login, password, or authentication screens. Every financial tool works immediately without creating an account.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">4. No Firebase, No Backend &amp; No Advertisements</h2>
              <p className="text-[#777777]">
                This website does not use Firebase, Firestore, Firebase Authentication, advertising networks, AdSense/AdMob SDKs, analytics trackers, or any private application backend server to process or store your financial records. This release is permanently ad-free.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">5. No Cloud Financial Data Storage</h2>
              <p className="text-[#777777]">
                We do not upload, synchronize, or back up your financial ledger records to any cloud database or remote server operated by Apna Hisab Plus. Standard web hosting providers, however, may process routine technical request metadata (such as IP address, browser type, and request timestamp) required to serve static website files securely.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">6. No Collection of Unnecessary Personal Information</h2>
              <p className="text-[#777777]">
                You are never required to enter your name, email address, phone number, home address, identity number, or bank account details. Any optional display preferences you choose to fill in on the Profile page (such as a display name or shop name) remain strictly in your device&apos;s LocalStorage.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-bold text-[#087A43]">7. Third-Party External Services &amp; Public APIs</h2>
              <p className="text-[#777777]">
                To provide optional live market rates, fonts, and user-initiated sharing, your browser makes direct HTTPS requests to the external services listed below. Each service technically receives standard HTTP request data (such as your IP address, user agent, and requested URL). None of the market-rate, geolocation, or font services receive your personal financial records, balances, transactions, income, expenses, or savings entries.
              </p>
              <ul className="list-disc ps-5 space-y-1.5 text-xs text-[#777777]">
                <li>
                  <strong>ExchangeRate-API (open.er-api.com):</strong> Fetches live USD-based currency exchange rates. Optional (cached locally). Transmits IP/user-agent only. Financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>jsDelivr CDN Currency &amp; Metals Feed (cdn.jsdelivr.net / @fawazahmed0/currency-api):</strong> Fallback live exchange rates and up to 30 days of historical currency and XAU gold spot rates. Optional (cached locally). Transmits IP/user-agent and requested date/asset path. Financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>Gold-API (api.gold-api.com):</strong> Fetches live international gold spot reference prices (XAU/USD). Optional (cached locally). Transmits IP/user-agent only. Financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>OilPrices.pk (oilprices.pk):</strong> Fetches official Pakistan OGRA petrol rates and historical notifications (used for Pakistan only). Optional (cached locally). Transmits IP/user-agent only. Financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>Pakistan Fuel Prices Dataset Mirror (raw.githubusercontent.com/quantanow/pakistan-fuel-prices):</strong> Fallback public JSON mirror for Pakistan fuel prices and history when OilPrices.pk is unavailable. Optional. Transmits IP/user-agent only. Financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>CoinGecko Free API (api.coingecko.com):</strong> Fetches live Bitcoin (BTC), Ethereum (ETH), and Tether (USDT) reference prices and 7-day USDT/PKR chart data (throttled and cached locally). Optional. Transmits IP/user-agent only. Financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>ipwho.is &amp; GeoJS (ipwho.is, get.geojs.io):</strong> First-visit approximate IP-based country detection (no GPS). Optional; skipped once detected or manually set. Transmits IP/user-agent only. Financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>Google Fonts (fonts.googleapis.com, fonts.gstatic.com):</strong> Loads display fonts (Plus Jakarta Sans, Noto Nastaliq Urdu, Noto Sans Arabic) for UI readability across scripts. Transmits IP/user-agent and requested font files. Financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>WhatsApp Share Links (wa.me):</strong> Opened strictly when you tap a share button. The separate <em>Share Current Rates</em> page shares public market quotes only (no private ledger data). The <em>Account Summary</em> share sends only the previewed summary text you explicitly choose to share.
                </li>
              </ul>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">8. JSON Export and Restore (User Responsibility)</h2>
              <p className="text-[#777777]">
                There are no automatic cloud backups—creating and storing backups safely is your responsibility. You can export all local records (including My Maps saving grids) as a JSON backup file at any time. When restoring a JSON backup, Apna Hisab Plus strictly validates headers, versions, IDs, dates, currencies, and numeric values before replacing LocalStorage entries, and attempts a snapshot-and-rollback if a browser storage error occurs during restoration.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">9. Local Data Deletion</h2>
              <p className="text-[#777777]">
                You can permanently delete individual records inside each tool or clear all LocalStorage data (including transactions, goals, savings records, business entries/loans, fuel logs, gold history, My Maps saving grids, profiles, and settings) from the Profile &amp; Settings page at any time. You can also remove stored data using your browser&apos;s site data settings. Once deleted locally, Apna Hisab Plus has no server copy to recover it.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">10. Financial Disclaimer</h2>
              <p className="text-[#777777]">
                {t.disclaimerText}
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">11. Contact Information</h2>
              <p className="text-[#777777]">
                If you have questions about this Privacy Policy or Apna Hisab Plus, you may contact:{' '}
                <a
                  href={`mailto:${encodeURIComponent(contactEmail.trim() || SUPPORT_EMAIL)}?subject=Apna%20Hisab%20Plus%20Privacy`}
                  className="text-[#087A43] font-semibold underline"
                >
                  {contactEmail.trim() || SUPPORT_EMAIL}
                </a>
                .
              </p>
            </section>
          </div>
        )}

        {subPage === 'contact' && (
          <div className="card-surface p-5 space-y-4">
            <p className="text-sm text-[#777777]">
              Configure your preferred support or business contact email below.
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {t.email}
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSaveProfile}
                className="min-h-[44px] px-5 rounded-xl bg-[#087A43] text-white text-sm font-bold cursor-pointer"
              >
                {t.save}
              </button>
              {contactEmail.trim() && (
                <a
                  href={`mailto:${encodeURIComponent(contactEmail.trim())}?subject=Apna%20Hisab%20Plus`}
                  className="min-h-[44px] px-5 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] text-sm font-bold inline-flex items-center gap-2"
                >
                  <Mail className="w-4 h-4" />
                  <span>{t.contactUs}</span>
                </a>
              )}
            </div>
          </div>
        )}

        {subPage === 'whatsapp' && (
          <div className="card-surface p-5 space-y-4">
            <pre
              className="whitespace-pre-wrap rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-4 text-sm text-[#171717] font-sans leading-relaxed"
              dir={settings.language === 'ur' || settings.language === 'ar' ? 'rtl' : 'ltr'}
            >
              {whatsappText}
            </pre>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[180px] min-h-[46px] rounded-xl bg-[#087A43] hover:bg-[#0B7A43] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.whatsappShare}</span>
              </a>
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="flex-1 min-w-[140px] min-h-[46px] rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>{copiedNotice ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer"
          aria-label={t.back}
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-[#171717]">{t.profileTitle}</h1>
          <p className="text-xs text-[#777777]">{t.myProfile}</p>
        </div>
      </div>

      {/* No Login — Local-Only Privacy Status Card */}
      <div className="card-surface p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#087A43] shrink-0" />
            <h2 className="text-sm font-bold text-[#171717] truncate">{t.noLoginTitle}</h2>
          </div>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg shrink-0 bg-[#E8F5EC] text-[#087A43] border border-[#C4E2D2]">
            {t.localOnly}
          </span>
        </div>
        <p className="text-xs text-[#777777] leading-relaxed">{t.noLoginNote}</p>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#087A43] font-semibold">
          <span>✓ No Account or Password</span>
          <span>✓ No Firebase / Cloud Database</span>
          <span>✓ No Financial Uploads</span>
          <span>✓ Ad-Free</span>
        </div>
      </div>

      {/* Global Region, Language (10), Currency (11) & Country-Specific Gold Unit */}
      <div className="card-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#171717]">{t.regionSettings}</h2>
          <span className="text-base" aria-hidden="true">
            {countryCfg.flag}
          </span>
        </div>
        <p className="text-[11px] text-[#777777]">
          {t.detectedByIp}. {t.changeRegionHint}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">{t.country}</label>
            <select
              value={settings.country}
              onChange={(e) => {
                const c = e.target.value as Country;
                const nextCfg = getCountryConfig(c);
                const nextCity = CITIES_BY_COUNTRY[c]?.[0]?.id ?? nextCfg.defaultCity;
                // Keep language independent when changing country manually
                onUpdateSettings({
                  country: c,
                  city: nextCity,
                  currency: nextCfg.defaultCurrency,
                  goldRateCity: nextCity,
                  preferredGoldUnit: nextCfg.defaultGoldUnit,
                  manualCountrySelected: true,
                });
              }}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#C4E2D2] text-xs font-semibold bg-white"
            >
              {COUNTRY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.nameEn} ({c.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">{t.language}</label>
            <select
              value={settings.language}
              onChange={(e) =>
                onUpdateSettings({
                  language: e.target.value as Language,
                  manualLanguageSelected: true,
                })
              }
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#C4E2D2] text-xs font-semibold bg-white"
            >
              {LANGUAGE_OPTIONS.map((langOpt) => (
                <option key={langOpt.code} value={langOpt.code}>
                  {langOpt.nativeName} — {langOpt.label} ({langOpt.dir.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">{t.currency}</label>
            <select
              value={settings.currency}
              onChange={(e) => onUpdateSettings({ currency: e.target.value as Currency })}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#C4E2D2] text-xs font-semibold bg-white"
            >
              {CURRENCY_LIST.map((cur) => (
                <option key={cur.code} value={cur.code}>
                  {cur.code} ({cur.symbol}) — {cur.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">{t.city}</label>
            <select
              value={settings.city}
              onChange={(e) => onUpdateSettings({ city: e.target.value })}
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#C4E2D2] text-xs font-semibold bg-white"
            >
              {cityList.map((city) => (
                <option key={city.id} value={city.id}>
                  {settings.language === 'ur' ? city.ur : city.en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">
              {t.goldUnitLabel}
            </label>
            <select
              value={
                settings.preferredGoldUnit &&
                countryCfg.goldUnits.includes(settings.preferredGoldUnit)
                  ? settings.preferredGoldUnit
                  : countryCfg.defaultGoldUnit
              }
              onChange={(e) =>
                onUpdateSettings({ preferredGoldUnit: e.target.value as GoldUnit })
              }
              className="w-full min-h-[42px] px-2.5 rounded-xl border border-[#C4E2D2] text-xs font-semibold bg-white"
            >
              {countryCfg.goldUnits.map((u) => (
                <option key={u} value={u}>
                  {getGoldUnitLabel(u, settings.language)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Optional Local Display Preferences (Never Required) */}
      <div className="card-surface p-4 sm:p-5 space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-sm font-bold text-[#171717]">
            Optional Local Display Preferences (Not Required — No Login)
          </h2>
          <p className="text-[11px] text-[#777777]">
            Leave blank if preferred. All values are optional and stay strictly on this device.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center overflow-hidden shrink-0">
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.name || 'Avatar'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-7 h-7 text-[#087A43]" />
            )}
          </div>
          <div className="space-y-1.5">
            <p className="text-base font-bold text-[#171717]">{profile.name || t.myProfile}</p>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-[#E8F5EC] text-[#087A43] text-xs font-semibold cursor-pointer"
            >
              {t.edit}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">
              {t.fullName} (optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">
              {t.email} (optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">{t.phone}</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleSaveProfile}
              className="w-full min-h-[42px] rounded-xl bg-[#087A43] hover:bg-[#0B7A43] text-white text-sm font-bold cursor-pointer"
            >
              {savedNotice ? '✓' : t.save}
            </button>
          </div>
        </div>
      </div>

      {/* Local Data Backup & Restore */}
      <div className="card-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <HardDrive className="w-4 h-4 text-[#087A43] shrink-0" />
            <h2 className="text-sm font-bold text-[#171717] truncate">
              Local Backup &amp; Restore (JSON)
            </h2>
          </div>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#E8F5EC] text-[#087A43] shrink-0">
            {(storageBytes / 1024).toFixed(1)} KB used
          </span>
        </div>

        <p className="text-xs text-[#777777] leading-relaxed">{t.localDataNotice}</p>

        <div className="rounded-xl bg-[#FFF8F0] border border-[#F97316]/35 px-3 py-2 flex items-start gap-2 text-[11px] text-[#777777]">
          <AlertTriangle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Clearing browser data or uninstalling this browser may permanently delete your local records. No automatic cloud backup exists — export a JSON backup regularly.
          </span>
        </div>

        {backupFeedback && (
          <div
            role="status"
            className={`rounded-xl border px-3 py-2 flex items-start gap-2 text-xs font-semibold ${
              backupFeedback.kind === 'success'
                ? 'bg-[#E8F5EC] border-[#C4E2D2] text-[#087A43]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {backupFeedback.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{backupFeedback.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="min-h-[42px] px-3 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.exportBackup}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportBackup(f);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-3 rounded-xl bg-[#087A43] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t.importBackup}</span>
          </button>
          <button
            type="button"
            onClick={onRequestWipeData}
            className="min-h-[42px] px-3 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.delete}</span>
          </button>
        </div>
      </div>

      {/* Sub-page Menu */}
      <div className="card-surface divide-y divide-[#E8F5F0]">
        {(
          [
            {
              id: 'rate_sharing' as ProfileSubPage,
              label:
                settings.language === 'ur'
                  ? 'واٹس ایپ پر موجودہ ریٹس شیئر کریں'
                  : 'Share Current Rates on WhatsApp',
              icon: Share2,
            },
            { id: 'whatsapp' as ProfileSubPage, label: t.whatsappShare, icon: MessageCircle },
            { id: 'about' as ProfileSubPage, label: t.aboutUs, icon: Info },
            { id: 'privacy' as ProfileSubPage, label: t.privacyPolicy, icon: Shield },
            { id: 'contact' as ProfileSubPage, label: t.contactUs, icon: Mail },
          ]
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubPage(item.id)}
              className="w-full min-h-[54px] px-4 flex items-center justify-between gap-3 text-start hover:bg-[#E8F5EC]/50 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-semibold text-[#171717]">
                <span className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#087A43] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                {item.label}
              </span>
              <ChevronRight className="w-4 h-4 text-[#777777] rtl:rotate-180" />
            </button>
          );
        })}
        {onReplayOnboarding && (
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="w-full min-h-[54px] px-4 flex items-center justify-between gap-3 text-start hover:bg-[#E8F5EC]/50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-[#171717]">
              <span className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#087A43] flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4" />
              </span>
              {settings.language === 'ur'
                ? 'تعارف دوبارہ دیکھیں'
                : settings.language === 'ar'
                  ? 'عرض المقدمة مرة أخرى'
                  : 'View Introduction Again'}
            </span>
            <ChevronRight className="w-4 h-4 text-[#777777] rtl:rotate-180" />
          </button>
        )}
      </div>
    </div>
  );
}
