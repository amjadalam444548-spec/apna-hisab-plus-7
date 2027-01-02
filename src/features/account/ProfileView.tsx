import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Compass,
  Copy,
  Download,
  FolderOpen,
  HardDrive,
  Info,
  LogIn,
  Mail,
  Map as MapIcon,
  MessageCircle,
  Share2,
  Shield,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  User,
  UserPlus,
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
  RouteId,
  UserProfile,
} from '../../core/types/types';
import { CITIES_BY_COUNTRY } from '../../core/types/types';
import { getTranslations, LANGUAGE_OPTIONS } from '../../core/config/i18n';
import {
  COUNTRY_LIST,
  CURRENCY_LIST,
  getCountryConfig,
  getGoldUnitLabel,
} from '../../core/config/countries';
import { buildWhatsAppSummary, type LedgerSummary } from '../../services/calculations/accounting';
import { getRoutePath } from '../../core/config/seoRoutes';
import { ApnaHisabLogo } from '../../core/components/ApnaHisabLogo';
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
  embedded?: boolean;
  isOwner?: boolean;
  ownerEmail?: string | null;
  ownerAuthBusy?: boolean;
  ownerAuthError?: string | null;
  onOwnerSignIn?: () => void;
  onOwnerSignOut?: () => void;
  onBack: () => void;
  onNavigate?: (route: RouteId) => void;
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
  embedded = false,
  isOwner = false,
  ownerEmail = null,
  ownerAuthBusy = false,
  ownerAuthError = null,
  onOwnerSignIn,
  onOwnerSignOut,
  onBack,
  onNavigate,
  onSaveProfile,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onRequestWipeData,
  onReplayOnboarding,
}: ProfileViewProps) {
  const t = getTranslations(settings.language);
  const isUr = settings.language === 'ur';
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

  const goRoute = (e: React.MouseEvent<HTMLAnchorElement>, route: RouteId) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (route === 'profile_intro' && onReplayOnboarding) {
      onReplayOnboarding();
      return;
    }
    onNavigate(route);
  };

  const handleHeaderBack = () => {
    if (onNavigate) {
      onBack();
    } else if (subPage !== 'main') {
      setSubPage('main');
    } else {
      onBack();
    }
  };

  const renderBackupCard = () => (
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

      <p className="text-xs text-[#777777] leading-relaxed">
        {isUr
          ? 'آپ کا ذاتی اور کاروباری مالی ریکارڈ صرف اسی براؤزر (LocalStorage) میں محفوظ رہتا ہے اور کلاؤڈ پر اپ لوڈ نہیں ہوتا۔ (روزانہ راشن کے عوامی نرخ فائربیس فائرسٹور سے لوڈ ہوتے ہیں۔)'
          : 'Your personal and business financial records remain stored locally in this browser (LocalStorage) and are never uploaded to Firebase or any cloud database. (Shared public Pakistan Daily Rashan rates load from Firebase Firestore.)'}
      </p>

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
  );

  const renderRegionAndPrefs = () => (
    <>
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
    </>
  );

  const subPageTitles: Record<Exclude<ProfileSubPage, 'main'>, string> = {
    account: isUr ? 'میرا اکاؤنٹ' : 'My Account',
    backup: isUr ? 'اکاؤنٹ اور بیک اپ' : 'Account & Backup',
    create_account: isUr ? 'اکاؤنٹ بنائیں' : 'Create Account',
    sign_in: isUr ? 'سائن ان' : 'Sign In',
    cloud_backup: isUr ? 'کلاؤڈ بیک اپ' : 'Cloud Backup',
    app_info: isUr ? 'ایپ کی معلومات' : 'App Info',
    rate_app: isUr ? 'ایپ کو ریٹ کریں' : 'Rate App',
    about: t.aboutUs,
    privacy: t.privacyPolicy,
    contact: t.contactUs,
    rate_sharing: isUr ? 'واٹس ایپ پر موجودہ ریٹس شیئر کریں' : 'Share Current Rates',
    whatsapp: t.whatsappShare,
  };

  if (subPage !== 'main') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleHeaderBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer"
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <h1 className="text-xl font-bold text-[#171717]">{subPageTitles[subPage]}</h1>
        </div>

        {subPage === 'account' && renderRegionAndPrefs()}

        {subPage === 'backup' && (
          <div className="space-y-4">
            {renderBackupCard()}
            <div className="card-surface divide-y divide-[#E8F5F0] overflow-hidden">
              {[
                {
                  route: 'profile_create_account' as RouteId,
                  label: isUr ? 'اکاؤنٹ بنائیں' : 'Create Account',
                  icon: UserPlus,
                },
                {
                  route: 'profile_sign_in' as RouteId,
                  label: isUr ? 'سائن ان' : 'Sign In',
                  icon: LogIn,
                },
                {
                  route: 'profile_cloud_backup' as RouteId,
                  label: isUr ? 'کلاؤڈ بیک اپ' : 'Cloud Backup',
                  icon: Cloud,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.route}
                    href={getRoutePath(item.route)}
                    onClick={(e) => goRoute(e, item.route)}
                    className="w-full min-h-[54px] px-4 flex items-center justify-between gap-3 hover:bg-[#E8F5EC]/50 transition-colors"
                  >
                    <span className="flex items-center gap-3 text-sm font-semibold text-[#171717]">
                      <span className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#087A43] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      {item.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#777777] rtl:rotate-180" />
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {(subPage === 'create_account' || subPage === 'sign_in') && (
          <div className="card-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#087A43] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#171717]">{t.noLoginTitle}</h2>
                <p className="text-xs text-[#087A43] font-semibold">{t.localOnly}</p>
              </div>
            </div>
            <p className="text-sm text-[#374151] leading-relaxed">
              {isUr
                ? 'اپنا حساب پلس میں اکاؤنٹ بنانے، ای میل یا پاس ورڈ سے سائن ان کرنے کی کوئی ضرورت نہیں۔ تمام حساب کتاب، اہداف اور ریکارڈ صرف آپ کے اپنے ڈیوائس پر محفوظ رہتے ہیں۔'
                : 'Apna Hisab Plus does not require an account, email registration, or password sign-in. Every ledger, savings goal, and setting opens immediately and stays strictly inside your own browser on this device.'}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={getRoutePath('profile_account')}
                onClick={(e) => goRoute(e, 'profile_account')}
                className="min-h-[42px] px-4 rounded-xl bg-[#087A43] text-white text-xs font-bold inline-flex items-center justify-center"
              >
                {isUr ? 'میرا اکاؤنٹ کھولیں' : 'Open My Account'}
              </a>
              <a
                href={getRoutePath('profile_backup')}
                onClick={(e) => goRoute(e, 'profile_backup')}
                className="min-h-[42px] px-4 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] text-xs font-bold inline-flex items-center justify-center"
              >
                {isUr ? 'مقامی JSON بیک اپ' : 'Local JSON Backup'}
              </a>
            </div>
            {subPage === 'sign_in' && onOwnerSignIn && onOwnerSignOut && (
              <div className="pt-4 border-t border-[#E8F5F0] space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-[#171717]">
                    {isUr ? 'اونر ویریفیکیشن (اختیاری)' : 'Owner Verification (Optional)'}
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
                    {isUr
                      ? 'صرف ویب سائٹ کے مالک کے لیے — عام صارفین کو سائن ان کی ضرورت نہیں۔'
                      : 'For the verified website owner only — ordinary visitors never need to sign in.'}
                  </p>
                </div>

                {ownerAuthError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                    {ownerAuthError}
                  </div>
                )}

                {ownerEmail ? (
                  <div className="space-y-2.5">
                    <div
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        isOwner
                          ? 'bg-[#E8F5EC] border-[#C4E2D2] text-[#087A43]'
                          : 'bg-[#FFF8F0] border-[#F97316]/35 text-[#9A3412]'
                      }`}
                    >
                      <p className="font-bold">
                        {isOwner
                          ? isUr
                            ? 'تصدیق شدہ اونر سیشن فعال ہے'
                            : 'Verified Owner session active'
                          : isUr
                            ? 'یہ اکاؤنٹ اونر ٹولز کے لیے مجاز نہیں'
                            : 'Signed-in account is not authorized for Owner-only tools'}
                      </p>
                      <p className="mt-0.5 break-all">{ownerEmail}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isOwner && settings.country === 'PK' && (
                        <a
                          href={getRoutePath('daily_rashan')}
                          onClick={(e) => goRoute(e, 'daily_rashan')}
                          className="min-h-[40px] px-4 rounded-xl bg-[#087A43] text-white text-xs font-bold inline-flex items-center justify-center"
                        >
                          {isUr ? 'راشن ٹول کھولیں' : 'Open Daily Rashan'}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={onOwnerSignOut}
                        disabled={ownerAuthBusy}
                        className="min-h-[40px] px-4 rounded-xl bg-white border border-[#D1D5DB] text-[#374151] text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {isUr ? 'سائن آؤٹ' : 'Sign Out'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onOwnerSignIn}
                    disabled={ownerAuthBusy}
                    className="min-h-[42px] px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>
                      {ownerAuthBusy
                        ? isUr
                          ? 'تصدیق ہو رہی ہے...'
                          : 'Verifying...'
                        : isUr
                          ? 'Google سے اونر سائن ان'
                          : 'Sign in with Google'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {subPage === 'cloud_backup' && (
          <div className="space-y-4">
            <div className="card-surface p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#087A43]">
                <Cloud className="w-5 h-5" />
                <h2 className="text-sm font-bold">
                  {isUr ? 'آپ کا مالی ریکارڈ صرف مقامی ڈیوائس پر محفوظ ہے' : 'Your Financial Ledgers Stay Local-Only'}
                </h2>
              </div>
              <p className="text-sm text-[#374151] leading-relaxed">
                {isUr
                  ? 'آپ کا ذاتی، گھریلو یا کاروباری مالی ریکارڈ فائربیس یا کسی کلاؤڈ ڈیٹا بیس پر اپ لوڈ نہیں ہوتا — یہ صرف آپ کے براؤزر میں رہتا ہے۔ (فائربیس فائرسٹور صرف عوامی روزانہ راشن ریٹس دکھانے کے لیے استعمال ہوتا ہے۔) حفاظت کے لیے نیچے سے JSON بیک اپ فائل ڈاؤن لوڈ کریں۔'
                  : 'Your personal, household, savings, and business financial records are never uploaded to Firebase or any cloud database — they remain strictly in your browser LocalStorage. (Firebase Firestore is used only for shared public Pakistan Daily Rashan rates, and Google sign-in is restricted to verified website owners.) Use the JSON export and restore controls below to save a copy safely.'}
              </p>
            </div>
            {renderBackupCard()}
          </div>
        )}

        {subPage === 'app_info' && (
          <div className="card-surface divide-y divide-[#E8F5F0] overflow-hidden">
            {[
              { route: 'profile_rate_app' as RouteId, label: isUr ? 'ایپ کو ریٹ کریں' : 'Rate App', icon: Star },
              { route: 'profile_privacy' as RouteId, label: t.privacyPolicy, icon: Shield },
              { route: 'profile_about' as RouteId, label: t.aboutUs, icon: Info },
              { route: 'profile_contact' as RouteId, label: t.contactUs, icon: Mail },
              {
                route: 'profile_share_rates' as RouteId,
                label: isUr ? 'واٹس ایپ پر موجودہ ریٹس شیئر کریں' : 'Share Current Rates on WhatsApp',
                icon: Share2,
              },
              { route: 'profile_whatsapp' as RouteId, label: t.whatsappShare, icon: MessageCircle },
              ...(onReplayOnboarding
                ? [
                    {
                      route: 'profile_intro' as RouteId,
                      label: isUr ? 'تعارف دوبارہ دیکھیں' : 'View Introduction Again',
                      icon: Compass,
                    },
                  ]
                : []),
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.route}
                  href={getRoutePath(item.route)}
                  onClick={(e) => goRoute(e, item.route)}
                  className="w-full min-h-[54px] px-4 flex items-center justify-between gap-3 hover:bg-[#E8F5EC]/50 transition-colors"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold text-[#171717]">
                    <span className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#087A43] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    {item.label}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#777777] rtl:rotate-180" />
                </a>
              );
            })}
          </div>
        )}

        {subPage === 'rate_app' && (
          <div className="card-surface p-5 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#087A43] flex items-center justify-center shrink-0">
                <Star className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#171717]">Apna Hisab Plus</h2>
                <p className="text-xs text-[#777777]">
                  {isUr ? 'اپنی رائے اور مشورے بھیجیں' : 'Share your feedback directly'}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#374151] leading-relaxed">
              {isUr
                ? 'آپ کی رائے ہمیں ایپ کو مزید بہتر بنانے میں مدد دیتی ہے۔ یہ ویب سائٹ اشتہارات سے پاک ہے اور آپ کا مالی ریکارڈ آپ کی ڈیوائس پر محفوظ رہتا ہے۔ نیچے بٹن سے ای میل کے ذریعے اپنا فیڈ بیک بھیجیں۔'
                : 'Your feedback helps us improve Apna Hisab Plus. This website is ad-free (only privacy-friendly aggregate page metrics via Vercel Web Analytics are active), and your personal accounting records stay on your device. Send your rating or suggestions directly by email.'}
            </p>
            <a
              href={`mailto:${encodeURIComponent(SUPPORT_EMAIL)}?subject=${encodeURIComponent('Apna Hisab Plus Feedback')}`}
              className="min-h-[44px] px-5 rounded-xl bg-[#087A43] text-white text-sm font-bold inline-flex items-center gap-2"
            >
              <Mail className="w-4 h-4" />
              <span>{isUr ? 'ای میل سے رائے بھیجیں' : 'Send Feedback by Email'}</span>
            </a>
          </div>
        )}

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
            <p className="text-xs text-[#777777]">
              {isUr
                ? 'آپ کے ذاتی مالی ریکارڈز آپ کے براؤزر (LocalStorage) میں رہتے ہیں اور کبھی کلاؤڈ پر اپ لوڈ نہیں ہوتے، جبکہ عوامی مارکیٹ ریٹس بیرونی APIs اور فائربیس فائرسٹور سے حاصل کیے جاتے ہیں۔'
                : 'All personal and business accounting records stay locally in your browser (LocalStorage) and are never uploaded to any cloud server, while public market rates and exchange rates are fetched from external APIs and Firebase Firestore.'}
            </p>
          </div>
        )}

        {subPage === 'privacy' && (
          <div className="card-surface p-5 space-y-4 text-sm text-[#171717] leading-relaxed">
            <p className="text-xs text-[#777777]">
              Effective for Apna Hisab Plus - Website. This Privacy Policy accurately explains how your personal financial data stays local in your browser while public market rates, optional owner tools, and aggregate analytics operate.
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
                All personal and business financial records you create—including transactions, household income and expenses, savings goals, savings records, My Maps saving grids, business entries, loans, fuel logs, gold calculations, and local preferences—are stored exclusively inside your browser&apos;s LocalStorage on your own device as <strong>plain, unencrypted JSON data</strong>. Your personal accounting data is <strong>not</strong> uploaded to Firebase or Firestore. Anyone with direct access to your unlocked device or browser profile may view or modify local storage, and clearing browser data or uninstalling your browser can permanently delete these records unless you maintain exported JSON backups.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">3. No Visitor Account Required (Optional Owner Sign-In Only)</h2>
              <p className="text-[#777777]">
                Apna Hisab Plus opens directly with zero visitor registration, login, or password required—every accounting and calculator tool works immediately for all users. An optional <strong>Google Owner Authentication</strong> control in Profile &rarr; Account &amp; Backup &rarr; Sign In uses Firebase Authentication strictly for verified website owners to manage public Pakistan Daily Rashan rates.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">4. Firebase Firestore, Vercel Analytics &amp; Ad-Free Commitment</h2>
              <p className="text-[#777777]">
                This website is permanently ad-free and uses no AdSense/AdMob SDKs or ad-targeting trackers. It uses <strong>Firebase Firestore</strong> strictly to store and serve shared public Pakistan Daily Rashan market prices (never your personal financial records), optional <strong>Firebase Authentication</strong> restricted to verified website owners, and <strong>Vercel Web Analytics</strong> to collect privacy-friendly aggregate website usage and performance metrics (without cross-site advertising tracking or access to your LocalStorage financial records).
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">5. No Cloud Storage of Personal Financial Records</h2>
              <p className="text-[#777777]">
                We do not upload, synchronize, or back up your personal financial ledger records to any cloud database or remote server. Standard hosting infrastructure, API providers, and Vercel Web Analytics process routine technical request and aggregate usage metadata required to deliver static files, market rates, and service reliability.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">6. No Collection of Unnecessary Personal Information</h2>
              <p className="text-[#777777]">
                Visitors are never required to enter their name, email address, phone number, home address, identity number, or bank account details. Any optional display preferences you choose to fill in on the Profile page (such as a display name or shop name) remain strictly in your device&apos;s LocalStorage.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-bold text-[#087A43]">7. Third-Party Services, Firebase &amp; Market-Rate APIs</h2>
              <p className="text-[#777777]">
                To load live market prices, currency rates, Daily Rashan data, aggregate website analytics, fonts, and user-initiated sharing, the website communicates with the services below. None of these services receive your personal financial records, balances, transactions, income, expenses, or savings entries.
              </p>
              <ul className="list-disc ps-5 space-y-1.5 text-xs text-[#777777]">
                <li>
                  <strong>Firebase Firestore &amp; Firebase Auth (Google):</strong> Reads public Pakistan Daily Rashan rates and supports optional Google Sign-In strictly for verified website owners. Personal financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>Vercel Web Analytics:</strong> Collects aggregate website traffic and performance metrics without advertisements. Personal financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>Live Market-Rate Endpoint (<code>/api/rates</code> &amp; external feeds):</strong> Fetches OGRA Petrol/Diesel notification PDFs (<code>ogra.org.pk</code>) and market/FX/gold benchmarks (including SBP, APGJSA-attributed, and international XAU spot references via <code>investify.pk</code> mirrors when direct feeds are unavailable). Personal financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>Currency &amp; Spot History APIs (<code>cdn.jsdelivr.net</code>, <code>open.er-api.com</code>):</strong> Fetches live international mid-market FX rates and 30-day historical USD/XAU spot series. Personal financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>PSO, PBS, AMIS Punjab &amp; Commissioner Karachi Feeds:</strong> Official retail, tariff, and mandi rate sources reflected in Pakistan market rate snapshots. Personal financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>ipwho.is &amp; GeoJS (ipwho.is, get.geojs.io):</strong> First-visit approximate IP-based country detection (no GPS). Personal financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>Google Fonts:</strong> Loads display fonts for UI readability. Personal financial records sent: <strong>No</strong>.
                </li>
                <li>
                  <strong>WhatsApp Share Links (wa.me):</strong> Opened strictly when you tap a share button.
                </li>
              </ul>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">8. JSON Export and Restore (User Responsibility)</h2>
              <p className="text-[#777777]">
                There are no automatic cloud backups—creating and storing backups safely is your responsibility. You can export all local records (including My Maps saving grids) as a JSON backup file at any time.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">9. Local Data Deletion</h2>
              <p className="text-[#777777]">
                You can permanently delete individual records inside each tool or clear all LocalStorage data from Account &amp; Backup at any time.
              </p>
            </section>

            <section className="space-y-1">
              <h2 className="font-bold text-[#087A43]">10. Financial Disclaimer</h2>
              <p className="text-[#777777]">{t.disclaimerText}</p>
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
              <a
                href={`mailto:${encodeURIComponent(contactEmail.trim() || SUPPORT_EMAIL)}?subject=Apna%20Hisab%20Plus`}
                className="min-h-[44px] px-5 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] text-sm font-bold inline-flex items-center gap-2"
              >
                <Mail className="w-4 h-4" />
                <span>{t.contactUs}</span>
              </a>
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
      {!embedded && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleHeaderBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer"
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] flex items-center justify-center shrink-0">
              <FolderOpen className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-[#171717]">{isUr ? 'پروفائل' : 'Profile'}</h1>
              <p className="text-xs text-[#777777]">
                {isUr ? 'میرا اکاؤنٹ، بیک اپ اور ایپ کی معلومات' : 'My Account, My Maps, Backup & App Info'}
              </p>
            </div>
          </div>
        </div>
      )}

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
      </div>

      {/* Profile File-Folder Directory */}
      <div className="card-surface divide-y divide-[#E8F5F0] overflow-hidden">
        {[
          {
            route: 'profile_account' as RouteId,
            label: isUr ? 'میرا اکاؤنٹ' : 'My Account',
            desc: isUr ? 'ملک، زبان، کرنسی اور مقامی ترتیبات' : 'Country, language, currency & local display preferences',
            icon: User,
          },
          {
            route: 'my_maps' as RouteId,
            label: isUr ? 'میرے نقشے' : 'My Maps',
            desc: isUr ? 'بچت چیلنج گرڈز کھولیں' : 'Interactive saving challenge grids',
            icon: MapIcon,
          },
          {
            route: 'profile_backup' as RouteId,
            label: isUr ? 'اکاؤنٹ اور بیک اپ' : 'Account & Backup',
            desc: isUr ? 'اکاؤنٹ بنائیں، سائن ان اور کلاؤڈ / مقامی JSON بیک اپ' : 'Create Account, Sign In & Cloud / Local JSON Backup',
            icon: HardDrive,
          },
          {
            route: 'profile_app_info' as RouteId,
            label: isUr ? 'ایپ کی معلومات' : 'App Info',
            desc: isUr ? 'ریٹ ایپ، پرائیویسی پالیسی، تعارف، رابطہ اور شیئرنگ' : 'Rate App, Privacy Policy, About, Contact & Sharing',
            icon: Info,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.route}
              href={getRoutePath(item.route)}
              onClick={(e) => goRoute(e, item.route)}
              className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-[#E8F5EC]/50 transition-colors"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#087A43] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-[#171717] truncate">{item.label}</span>
                  <span className="block text-[11.5px] text-[#777777] truncate">{item.desc}</span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#777777] shrink-0 rtl:rotate-180" />
            </a>
          );
        })}
      </div>
    </div>
  );
}
