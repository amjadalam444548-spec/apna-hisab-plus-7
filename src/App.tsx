import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Menu } from 'lucide-react';
import type {
  AppSettings,
  BusinessEntry,
  BusinessLoan,
  BusinessLoanRepayment,
  BusinessProfile,
  BusinessSubPage,
  EducationProfile,
  FuelLog,
  GoldHistoryItem,
  InsightsSection,
  PriceHistoryRecord,
  ProfileSubPage,
  RatesState,
  RouteId,
  SavingsEntry,
  SavingsGoal,
  ToolCategory,
  Transaction,
  TransactionType,
  UserProfile,
} from './core/types/types';
import {
  dbApi,
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_EDUCATION_PROFILE,
  DEFAULT_GOALS,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  getLocalStorageUsageBytes,
  loadAllData,
  loadSettings,
  saveSettings,
} from './services/storage/db';
import {
  computeLedgerSummary,
  generateId,
  getTodayISO,
} from './services/calculations/accounting';
import { computeBusinessSummary } from './services/calculations/businessAccounting';
import {
  computeCombinedTotalSaved,
  computeSixGoalsTotalSaved,
  computeTotalSavingsEntriesNet,
} from './services/calculations/savingsAccounting';
import { getTranslations, isRtlLanguage } from './core/config/i18n';
import {
  detectCountryByIp,
  getCountryConfig,
} from './core/config/countries';
import {
  isDifferentCalendarDay,
  loadInitialRatesState,
  refreshLiveRates,
  SCHEDULED_REFRESH_INTERVAL_MS,
  shouldAutoRefreshRates,
  shouldCheckDieselRate,
} from './services/rates/rates';
import { ApnaHisabLogo } from './core/components/ApnaHisabLogo';
import { SplashScreen } from './core/components/SplashScreen';
import { FooterDisclaimer } from './core/components/FooterDisclaimer';
import { OnboardingScreens } from './core/components/onboarding/OnboardingScreens';
import { hasCompletedOnboarding, markOnboardingCompleted } from './core/config/onboarding';
import {
  applyRouteSeoMetadata,
  getRoutePath,
  resolveRouteLocationFromUrl,
} from './core/config/seoRoutes';
import {
  getParentRouteFallback,
  readAhpDepthFromState,
  type AppHistoryState,
} from './core/config/navigationHistory';
import { HomeView } from './features/dashboard/HomeView';
import { HomeHisabView } from './features/money-management/home/HomeHisabView';
import { GoldTool } from './features/rates/tools/GoldTool';
import { PetrolTool } from './features/rates/tools/PetrolTool';
import { DollarTool } from './features/rates/tools/DollarTool';
import { BusinessTool } from './features/money-management/business/BusinessTool';
import { HajjTool } from './features/hajj/HajjTool';
import { HajjZakatTool } from './features/hajj/HajjZakatTool';
import { CurrencyExchangeTool } from './features/rates/tools/CurrencyExchangeTool';
import { DieselTool } from './features/rates/tools/DieselTool';
import type { User } from 'firebase/auth';
import { DailyRashanTool } from './features/rates/tools/DailyRashanTool';
import {
  clearLegacyOwnerFlag,
  isVerifiedOwnerUser,
  signInOwnerWithGoogle,
  signOutOwner,
  subscribeToOwnerAuth,
} from './core/config/owner';
import { EducationTool } from './features/money-management/savings/EducationTool';
import { GoalDetailView } from './features/money-management/goals/GoalDetailView';
import { MyMapsView } from './features/money-management/maps/MyMapsView';
import { SavingMoneyView } from './features/money-management/savings/SavingMoneyView';
import { HistoryView } from './features/reports/HistoryView';
import { GoalsMapView } from './features/money-management/goals/GoalsMapView';
import { InsightsView } from './features/reports/InsightsView';
import { ProfileView, type BackupFeedback } from './features/account/ProfileView';
import { FileFolderMenu } from './core/components/nav/FileFolderMenu';
import { FolderDirectoryView } from './core/components/nav/FolderDirectoryView';
import { TransactionModal } from './core/components/TransactionModal';
import { ConfirmDialog } from './core/components/ConfirmDialog';

interface ModalConfig {
  open: boolean;
  editing: Transaction | null;
  defaultType: TransactionType;
  defaultTool: ToolCategory;
  defaultCategory?: string;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [initialUrlLocation] = useState(() => resolveRouteLocationFromUrl());
  const [route, setRoute] = useState<RouteId>(() => initialUrlLocation?.route ?? 'home');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !initialUrlLocation && !hasCompletedOnboarding()
  );
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [splashExiting, setSplashExiting] = useState<boolean>(false);
  const handleSplashExitStart = useCallback(() => setSplashExiting(true), []);
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);
  const [activeGoalId, setActiveGoalId] = useState<string>(
    () => initialUrlLocation?.goalId ?? 'saving_money'
  );
  const navDepthRef = useRef<number>(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [focusProfileToken] = useState(0);
  const [loadingDb, setLoadingDb] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>(DEFAULT_GOALS);
  const [savingsEntries, setSavingsEntries] = useState<SavingsEntry[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [goldHistory, setGoldHistory] = useState<GoldHistoryItem[]>([]);
  const [businessEntries, setBusinessEntries] = useState<BusinessEntry[]>([]);
  const [businessLoans, setBusinessLoans] = useState<BusinessLoan[]>([]);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile>(DEFAULT_BUSINESS_PROFILE);
  const [educationProfile, setEducationProfile] = useState<EducationProfile>(DEFAULT_EDUCATION_PROFILE);
  const [rates, setRates] = useState<RatesState>(() => loadInitialRatesState());
  const [toast, setToast] = useState<string | null>(null);
  const [mapsSyncKey, setMapsSyncKey] = useState(0);
  const [backupFeedback, setBackupFeedback] = useState<BackupFeedback | null>(null);
  const [ownerUser, setOwnerUser] = useState<User | null>(null);
  const [ownerAuthBusy, setOwnerAuthBusy] = useState(false);
  const [ownerAuthError, setOwnerAuthError] = useState<string | null>(null);
  const isOwner = useMemo(() => isVerifiedOwnerUser(ownerUser), [ownerUser]);

  // Clear obsolete localStorage owner flag and subscribe to verified Firebase Auth state
  useEffect(() => {
    clearLegacyOwnerFlag();
    const unsubscribe = subscribeToOwnerAuth((user) => {
      setOwnerUser(user);
    });
    return unsubscribe;
  }, []);

  const handleOwnerSignIn = useCallback(async () => {
    setOwnerAuthBusy(true);
    setOwnerAuthError(null);
    try {
      const user = await signInOwnerWithGoogle();
      setOwnerUser(user);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google sign-in could not be completed. Please try again.';
      if (!/popup-closed-by-user|cancelled-popup-request/i.test(msg)) {
        setOwnerAuthError(msg);
      }
    } finally {
      setOwnerAuthBusy(false);
    }
  }, []);

  const handleOwnerSignOut = useCallback(async () => {
    setOwnerAuthBusy(true);
    setOwnerAuthError(null);
    try {
      await signOutOwner();
      setOwnerUser(null);
    } catch (err) {
      setOwnerAuthError(
        err instanceof Error ? err.message : 'Sign-out failed. Please try again.'
      );
    } finally {
      setOwnerAuthBusy(false);
    }
  }, []);

  const [txModal, setTxModal] = useState<ModalConfig>({
    open: false,
    editing: null,
    defaultType: 'expense',
    defaultTool: 'general',
  });

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const t = getTranslations(settings.language);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Sync HTML dir/lang with active language (RTL for ur and ar; LTR for all others)
  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.documentElement.dir = isRtlLanguage(settings.language) ? 'rtl' : 'ltr';
  }, [settings.language]);

  // Keep per-route SEO title, meta description, OpenGraph, and dynamic canonical synced
  useEffect(() => {
    applyRouteSeoMetadata(route, route === 'goal_detail' ? activeGoalId : undefined);
  }, [route, activeGoalId]);

  // Upgrade legacy `/?tool=...` links and stamp initial __ahp depth = 0 on first load
  useEffect(() => {
    const startRoute = initialUrlLocation?.route ?? 'home';
    const startGoalId =
      startRoute === 'goal_detail' ? initialUrlLocation?.goalId ?? 'saving_money' : undefined;
    const targetPath = getRoutePath(startRoute, startGoalId);
    try {
      const existing =
        typeof window.history.state === 'object' && window.history.state !== null
          ? (window.history.state as Record<string, unknown>)
          : {};
      const nextUrl =
        initialUrlLocation?.isLegacyQuery &&
        (window.location.pathname !== targetPath || window.location.search)
          ? targetPath
          : window.location.pathname + window.location.search + window.location.hash;
      window.history.replaceState(
        {
          ...existing,
          __ahp: { depth: 0, route: startRoute, goalId: startGoalId },
        },
        '',
        nextUrl
      );
      navDepthRef.current = 0;
    } catch {
      // ignore history API errors in restricted iframes
    }
  }, [initialUrlLocation]);

  // Keep React route & history depth synced when user presses browser Back/Forward buttons
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      navDepthRef.current = readAhpDepthFromState(e.state, 0);
      const matched = resolveRouteLocationFromUrl();
      if (!matched) {
        setRoute('home');
        return;
      }
      if (matched.goalId) {
        setActiveGoalId(matched.goalId);
      }
      setRoute(matched.route);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleFinishOnboarding = useCallback(() => {
    markOnboardingCompleted();
    setShowOnboarding(false);
  }, []);

  const handleReplayOnboarding = useCallback(() => {
    setShowOnboarding(true);
  }, []);

  // Persist settings and surface storage errors instead of swallowing them
  useEffect(() => {
    try {
      saveSettings(settings);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.');
    }
  }, [settings, showToast]);

  // First-visit IP-based country detection (no GPS); never overrides default English language
  useEffect(() => {
    if (settings.countryDetected || settings.manualCountrySelected) return;

    let cancelled = false;
    detectCountryByIp().then((geo) => {
      if (cancelled || !geo) return;
      const cfg = getCountryConfig(geo.country);
      setSettings((prev) => {
        if (prev.manualCountrySelected) return prev;
        return {
          ...prev,
          country: geo.country,
          city: cfg.defaultCity,
          currency: cfg.defaultCurrency,
          goldRateCity: cfg.defaultCity,
          preferredGoldUnit: cfg.defaultGoldUnit,
          countryDetected: true,
        };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [settings.countryDetected, settings.manualCountrySelected]);

  // Hydrate LocalStorage on boot (no login required)
  useEffect(() => {
    let active = true;
    loadAllData()
      .then((data) => {
        if (!active) return;
        setTransactions(data.transactions);
        setGoals(data.goals);
        setSavingsEntries(data.savingsEntries);
        setFuelLogs(data.fuelLogs);
        setGoldHistory(data.goldHistory);
        setBusinessEntries(data.businessEntries);
        setBusinessLoans(data.businessLoans);
        setProfile(data.profile);
        setBusinessProfile(data.businessProfile);
        setEducationProfile(data.educationProfile);
      })
      .catch(() => {
        if (active) showToast('Local storage could not be initialized.');
      })
      .finally(() => {
        if (active) setLoadingDb(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  // Refresh live rates automatically (respects 60s cooldown when force=false; diesel uses 24h auto-check)
  const handleRefreshRates = useCallback(
    async (force = true, options?: { forceDiesel?: boolean }) => {
      if (!force && !shouldAutoRefreshRates()) return;
      setRates((prev) => ({ ...prev, loading: true, error: null }));
      const updated = await refreshLiveRates(loadInitialRatesState(), {
        forceDiesel: options?.forceDiesel,
      });
      setRates(updated);

    const today = getTodayISO();
    const now = Date.now();
    const snapshots: PriceHistoryRecord[] = [];

    if (updated.usdToPkr && !updated.usdToPkr.isManual && !updated.usdToPkr.isStale && updated.usdToPkr.value > 0) {
      snapshots.push({
        id: `usd_pkr:${today}`,
        asset: 'usd_pkr',
        date: today,
        price: Number(updated.usdToPkr.value.toFixed(4)),
        sourceName: updated.usdToPkr.sourceName,
        fetchedAt: updated.usdToPkr.fetchedAt || now,
        isLive: true,
      });
    }

    if (
      updated.goldSarafa24kPkrPerTola &&
      !updated.goldSarafa24kPkrPerTola.isManual &&
      !updated.goldSarafa24kPkrPerTola.isStale &&
      updated.goldSarafa24kPkrPerTola.value > 0
    ) {
      const goldDate = updated.goldSarafa24kPkrPerTola.sourceUpdatedAt?.slice(0, 10) || today;
      snapshots.push({
        id: `gold_pkr_tola:${goldDate}`,
        asset: 'gold_pkr_tola',
        date: goldDate,
        price: Number(updated.goldSarafa24kPkrPerTola.value.toFixed(2)),
        sourceName: updated.goldSarafa24kPkrPerTola.sourceName,
        fetchedAt: updated.goldSarafa24kPkrPerTola.fetchedAt || now,
        isLive: true,
      });
    }

    if (updated.petrolPkr && !updated.petrolPkr.isManual && !updated.petrolPkr.isStale && updated.petrolPkr.value > 0) {
      const petrolDate = updated.petrolPkr.sourceUpdatedAt?.slice(0, 10) || today;
      snapshots.push({
        id: `petrol_pkr:${petrolDate}`,
        asset: 'petrol_pkr',
        date: petrolDate,
        price: Number(updated.petrolPkr.value.toFixed(2)),
        sourceName: updated.petrolPkr.sourceName,
        fetchedAt: updated.petrolPkr.fetchedAt || now,
        isLive: true,
      });
    }

    if (
      updated.dieselPkr &&
      !updated.dieselPkr.isManual &&
      !updated.dieselPkr.isStale &&
      updated.dieselPkr.value > 0 &&
      updated.dieselPkr.sourceUpdatedAt &&
      /^\d{4}-\d{2}-\d{2}$/.test(updated.dieselPkr.sourceUpdatedAt.slice(0, 10))
    ) {
      const dieselDate = updated.dieselPkr.sourceUpdatedAt.slice(0, 10);
      snapshots.push({
        id: `diesel_pkr:${dieselDate}`,
        asset: 'diesel_pkr',
        date: dieselDate,
        price: Number(updated.dieselPkr.value.toFixed(2)),
        sourceName: updated.dieselPkr.sourceName,
        sourceUrl: updated.dieselCheck?.ograPdfUrl,
        notificationId: updated.dieselCheck?.ograDownloadId,
        fetchedAt: updated.dieselPkr.fetchedAt || now,
        isLive: true,
      });
    }

    if (snapshots.length > 0) {
      dbApi.savePriceHistoryBatch(snapshots).catch(() => {
        // Non-fatal: UI still displays live rates if LocalStorage snapshot fails
      });
    }
  }, []);

  useEffect(() => {
    void handleRefreshRates(true);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void handleRefreshRates(true);
      }
    }, SCHEDULED_REFRESH_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      const cached = loadInitialRatesState();
      const anyNewDay =
        isDifferentCalendarDay(cached.usdToPkr?.fetchedAt ?? 0) ||
        isDifferentCalendarDay(cached.goldSarafa24kPkrPerTola?.fetchedAt ?? 0) ||
        isDifferentCalendarDay(cached.petrolPkr?.fetchedAt ?? 0) ||
        shouldCheckDieselRate(cached.dieselCheck, Boolean(cached.dieselPkr));
      if (anyNewDay || shouldAutoRefreshRates()) {
        void handleRefreshRates(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [handleRefreshRates]);

  const businessAllSummary = useMemo(
    () =>
      computeBusinessSummary(
        businessEntries,
        businessLoans,
        settings.currency,
        'all',
        businessProfile.openingCash ?? 0
      ),
    [businessEntries, businessLoans, settings.currency, businessProfile.openingCash]
  );

  const sixGoalsBreakdown = useMemo(
    () => computeSixGoalsTotalSaved(goals, savingsEntries, settings.currency),
    [goals, savingsEntries, settings.currency]
  );

  const totalSavingsFlow = useMemo(
    () => computeTotalSavingsEntriesNet(savingsEntries, goals, settings.currency, false),
    [savingsEntries, goals, settings.currency]
  );

  const totalSavedWithBusinessProfit = useMemo(
    () => computeCombinedTotalSaved(sixGoalsBreakdown.totalSaved, businessAllSummary.netProfit),
    [sixGoalsBreakdown.totalSaved, businessAllSummary.netProfit]
  );

  const summary = useMemo(() => {
    const base = computeLedgerSummary(transactions, settings.currency);
    return {
      ...base,
      totalSaved: totalSavedWithBusinessProfit,
      availableBalance: base.personalIncome - base.totalSpent - (base.totalSaved + totalSavingsFlow),
      cashInHand: businessAllSummary.currentBalance,
      businessProfitLoss: businessAllSummary.netProfit,
    };
  }, [transactions, settings.currency, businessAllSummary, totalSavedWithBusinessProfit, totalSavingsFlow]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const syncBrowserUrl = useCallback(
    (nextRoute: RouteId, goalId?: string, replace = false) => {
      if (typeof window === 'undefined') return;
      const targetPath = getRoutePath(nextRoute, goalId);
      const currentDepth = readAhpDepthFromState(window.history.state, navDepthRef.current);
      if (replace) {
        try {
          window.history.replaceState(
            { __ahp: { depth: currentDepth, route: nextRoute, goalId } },
            '',
            targetPath
          );
          navDepthRef.current = currentDepth;
        } catch {
          // ignore history API errors in restricted iframes
        }
        return;
      }
      if (window.location.pathname === targetPath && !window.location.search) return;
      const nextDepth = currentDepth + 1;
      try {
        window.history.pushState(
          { __ahp: { depth: nextDepth, route: nextRoute, goalId } },
          '',
          targetPath
        );
        navDepthRef.current = nextDepth;
      } catch {
        // ignore history API errors in restricted iframes
      }
    },
    []
  );

  const openMenu = useCallback(() => {
    setMenuOpen(true);
  }, []);

  const navigate = useCallback(
    (next: RouteId, goalId?: string, options?: { replace?: boolean }) => {
      if (next === 'profile_intro') {
        setShowOnboarding(true);
        return;
      }
      if (next === 'goal_detail' && goalId) {
        if (!options?.replace && route === 'goal_detail' && activeGoalId === goalId) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        setActiveGoalId(goalId);
        setRoute('goal_detail');
        syncBrowserUrl('goal_detail', goalId, Boolean(options?.replace));
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const resolved: RouteId = next;
      if (!options?.replace && route === resolved) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setRoute(resolved);
      syncBrowserUrl(resolved, undefined, Boolean(options?.replace));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeGoalId, route, syncBrowserUrl]
  );

  const goBack = useCallback(() => {
    if (typeof window !== 'undefined') {
      const state = window.history.state as AppHistoryState | null;
      const currentDepth = readAhpDepthFromState(state, navDepthRef.current);
      const isInsideRashanSubView =
        route === 'daily_rashan' && Boolean(state?.rashanTab && state.rashanTab !== 'home');
      if (currentDepth > 0 && !isInsideRashanSubView) {
        window.history.back();
        return;
      }
    }
    const fallback = getParentRouteFallback(route);
    if (fallback === route) return;
    navigate(fallback, undefined, { replace: true });
  }, [navigate, route]);

  useEffect(() => {
    if (route === 'profile_intro') {
      setShowOnboarding(true);
      setRoute('profile_app_info');
      syncBrowserUrl('profile_app_info', undefined, true);
    }
  }, [route, syncBrowserUrl]);

  const handleOpenGoal = useCallback(
    (goalId: string) => {
      navigate('goal_detail', goalId);
    },
    [navigate]
  );

  // Transaction CRUD
  const openAddTx = useCallback(
    (defaultType: TransactionType = 'expense', defaultTool: ToolCategory = 'general', defaultCategory?: string) => {
      setTxModal({ open: true, editing: null, defaultType, defaultTool, defaultCategory });
    },
    []
  );

  const openEditTx = useCallback((tx: Transaction) => {
    setTxModal({
      open: true,
      editing: tx,
      defaultType: tx.type,
      defaultTool: tx.tool,
      defaultCategory: tx.category,
    });
  }, []);

  const handleSaveTx = useCallback(
    async (tx: Transaction) => {
      await dbApi.saveTransaction(tx);
      setTransactions((prev) => {
        const exists = prev.some((p) => p.id === tx.id);
        const next = exists ? prev.map((p) => (p.id === tx.id ? tx : p)) : [tx, ...prev];
        return next.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      });
      showToast(t.save);
    },
    [showToast, t.save]
  );

  const requestDeleteTx = useCallback(
    (tx: Transaction) => {
      setConfirmState({
        open: true,
        title: t.delete,
        message: `${t.confirmDelete} (${tx.description})`,
        onConfirm: async () => {
          await dbApi.deleteTransaction(tx.id);
          setTransactions((prev) => prev.filter((p) => p.id !== tx.id));
          setConfirmState((s) => ({ ...s, open: false }));
          showToast(t.delete);
        },
      });
    },
    [t.confirmDelete, t.delete, showToast]
  );

  // Automatic live API rates only — manual daily market rate overrides removed

  // Fuel Logs
  const handleSaveFuelLog = useCallback(
    async (log: FuelLog, alsoAddExpense: boolean) => {
      await dbApi.saveFuelLog(log);
      setFuelLogs((prev) => [log, ...prev]);
      if (alsoAddExpense) {
        const tx: Transaction = {
          id: generateId('tx_fuel'),
          type: 'expense',
          amount: log.totalCost,
          category: 'Petrol',
          tool: 'petrol',
          date: log.date,
          description: `${log.units} ${log.unit === 'litre' ? 'L' : 'gal'} fuel (${log.city})`,
          notes: log.notes,
          currency: log.currency,
          paymentStatus: 'cash',
          createdAt: Date.now(),
        };
        await handleSaveTx(tx);
      } else {
        showToast(settings.language === 'ur' ? 'پیٹرول لاگ محفوظ ہو گیا' : 'Fuel log saved');
      }
    },
    [handleSaveTx, settings.language, showToast]
  );

  const handleDeleteFuelLog = useCallback(
    (id: string) => {
      setConfirmState({
        open: true,
        title: t.delete,
        message: t.confirmDelete,
        onConfirm: async () => {
          await dbApi.deleteFuelLog(id);
          setFuelLogs((prev) => prev.filter((f) => f.id !== id));
          setConfirmState((s) => ({ ...s, open: false }));
        },
      });
    },
    [t.confirmDelete, t.delete]
  );

  // Gold History
  const handleSaveGoldHistory = useCallback(
    async (item: GoldHistoryItem) => {
      await dbApi.saveGoldHistory(item);
      setGoldHistory((prev) => [item, ...prev]);
      showToast(settings.language === 'ur' ? 'سونے کا حساب محفوظ ہو گیا' : 'Gold calculation saved');
    },
    [settings.language, showToast]
  );

  const handleDeleteGoldHistory = useCallback(
    (id: string) => {
      setConfirmState({
        open: true,
        title: t.delete,
        message: t.confirmDelete,
        onConfirm: async () => {
          await dbApi.deleteGoldHistory(id);
          setGoldHistory((prev) => prev.filter((g) => g.id !== id));
          setConfirmState((s) => ({ ...s, open: false }));
        },
      });
    },
    [t.confirmDelete, t.delete]
  );

  // Goals & Profiles
  const handleSaveGoal = useCallback(
    async (goal: SavingsGoal) => {
      await dbApi.saveGoal(goal);
      setGoals((prev) => {
        const exists = prev.some((g) => g.id === goal.id);
        return exists ? prev.map((g) => (g.id === goal.id ? goal : g)) : [...prev, goal];
      });
      showToast(t.save);
    },
    [showToast, t.save]
  );

  const handleDeleteCustomGoal = useCallback(
    (goal: SavingsGoal) => {
      setConfirmState({
        open: true,
        title: t.delete,
        message: `${t.confirmDelete} (${goal.titleEn})`,
        onConfirm: async () => {
          const toDelete = savingsEntries.filter((se) => se.goalId === goal.id);
          await dbApi.deleteGoal(goal.id);
          for (const se of toDelete) {
            await dbApi.deleteSavingsEntry(se.id);
          }
          setGoals((prev) => prev.filter((g) => g.id !== goal.id));
          setSavingsEntries((prev) => prev.filter((se) => se.goalId !== goal.id));
          setConfirmState((s) => ({ ...s, open: false }));
          showToast(t.delete);
        },
      });
    },
    [savingsEntries, showToast, t.confirmDelete, t.delete]
  );

  // Isolated Savings Entries CRUD
  const handleSaveSavingsEntry = useCallback(async (entry: SavingsEntry) => {
    await dbApi.saveSavingsEntry(entry);
    setSavingsEntries((prev) => {
      const exists = prev.some((se) => se.id === entry.id);
      const next = exists ? prev.map((se) => (se.id === entry.id ? entry : se)) : [entry, ...prev];
      return next.sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          (b.time || '').localeCompare(a.time || '') ||
          b.createdAt - a.createdAt
      );
    });
  }, []);

  const handleDeleteSavingsEntry = useCallback(
    (entry: SavingsEntry) => {
      // Guard balance integrity when deleting a deposit
      if (entry.type === 'deposit') {
        const goal = goals.find((g) => g.id === entry.goalId);
        const baseline = goal && goal.currency === entry.currency ? Math.max(0, goal.initialSaved || 0) : 0;
        const otherDeposits = savingsEntries
          .filter((se) => se.goalId === entry.goalId && se.currency === entry.currency && se.type === 'deposit' && se.id !== entry.id)
          .reduce((sum, se) => sum + se.amount, 0);
        const totalWithdrawals = savingsEntries
          .filter((se) => se.goalId === entry.goalId && se.currency === entry.currency && se.type === 'withdrawal')
          .reduce((sum, se) => sum + se.amount, 0);
        if (baseline + otherDeposits - totalWithdrawals < -1e-9) {
          showToast(
            settings.language === 'ur'
              ? 'اس بچت کو حذف نہیں کیا جا سکتا کیونکہ پہلے نکاسی ہو چکی ہے۔'
              : 'Cannot delete this deposit because withdrawals exceed the remaining balance.'
          );
          return;
        }
      }

      setConfirmState({
        open: true,
        title: t.delete,
        message:
          settings.language === 'ur'
            ? `کیا آپ یہ ${entry.type === 'deposit' ? 'بچت' : 'نکاسی'} ریکارڈ حذف کرنا چاہتے ہیں؟`
            : `Delete this ${entry.type === 'deposit' ? 'deposit' : 'withdrawal'} record?`,
        onConfirm: async () => {
          await dbApi.deleteSavingsEntry(entry.id);
          setSavingsEntries((prev) => prev.filter((se) => se.id !== entry.id));
          setConfirmState((s) => ({ ...s, open: false }));
          showToast(t.delete);
        },
      });
    },
    [goals, savingsEntries, settings.language, showToast, t.delete]
  );

  const handleSaveProfile = useCallback(async (next: UserProfile) => {
    await dbApi.saveProfile(next);
    setProfile(next);
  }, []);

  const handleSaveBusinessProfile = useCallback(async (next: BusinessProfile) => {
    await dbApi.saveBusinessProfile(next);
    setBusinessProfile(next);
  }, []);

  const handleSaveEducationProfile = useCallback(async (next: EducationProfile) => {
    await dbApi.saveEducationProfile(next);
    setEducationProfile(next);
  }, []);

  // Business Entries & Loans CRUD
  const handleSaveBusinessEntry = useCallback(
    async (entry: BusinessEntry) => {
      await dbApi.saveBusinessEntry(entry);
      setBusinessEntries((prev) => {
        const exists = prev.some((e) => e.id === entry.id);
        const next = exists ? prev.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...prev];
        return next.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      });
      showToast(t.save);
    },
    [showToast, t.save]
  );

  const handleDeleteBusinessEntry = useCallback(
    (entry: BusinessEntry) => {
      setConfirmState({
        open: true,
        title: t.delete,
        message: `${t.confirmDelete} (${entry.description})`,
        onConfirm: async () => {
          await dbApi.deleteBusinessEntry(entry.id);
          setBusinessEntries((prev) => prev.filter((e) => e.id !== entry.id));
          setConfirmState((s) => ({ ...s, open: false }));
          showToast(t.delete);
        },
      });
    },
    [t.confirmDelete, t.delete, showToast]
  );

  const handleSaveBusinessLoan = useCallback(
    async (loan: BusinessLoan) => {
      await dbApi.saveBusinessLoan(loan);
      setBusinessLoans((prev) => {
        const exists = prev.some((l) => l.id === loan.id);
        const next = exists ? prev.map((l) => (l.id === loan.id ? loan : l)) : [loan, ...prev];
        return next.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      });
      showToast(settings.language === 'ur' ? 'قرض ریکارڈ محفوظ ہو گیا' : 'Loan record saved');
    },
    [settings.language, showToast]
  );

  const handleDeleteBusinessLoan = useCallback(
    (loan: BusinessLoan) => {
      setConfirmState({
        open: true,
        title: t.delete,
        message: `${t.confirmDelete} (${loan.partyName})`,
        onConfirm: async () => {
          await dbApi.deleteBusinessLoan(loan.id);
          setBusinessLoans((prev) => prev.filter((l) => l.id !== loan.id));
          setConfirmState((s) => ({ ...s, open: false }));
          showToast(settings.language === 'ur' ? 'قرض ریکارڈ حذف ہو گیا' : 'Loan deleted');
        },
      });
    },
    [t.confirmDelete, t.delete, settings.language, showToast]
  );

  const handleAddLoanRepayment = useCallback(
    async (loanId: string, repayment: BusinessLoanRepayment) => {
      const target = businessLoans.find((l) => l.id === loanId);
      if (!target) return;
      const updated: BusinessLoan = {
        ...target,
        repayments: [repayment, ...target.repayments],
        updatedAt: Date.now(),
      };
      await dbApi.saveBusinessLoan(updated);
      setBusinessLoans((prev) => prev.map((l) => (l.id === loanId ? updated : l)));
      showToast(settings.language === 'ur' ? 'واپسی محفوظ ہو گئی' : 'Repayment recorded');
    },
    [businessLoans, settings.language, showToast]
  );

  const handleDeleteLoanRepayment = useCallback(
    (loan: BusinessLoan, repaymentId: string) => {
      setConfirmState({
        open: true,
        title: t.delete,
        message: t.confirmDelete,
        onConfirm: async () => {
          const updated: BusinessLoan = {
            ...loan,
            repayments: loan.repayments.filter((r) => r.id !== repaymentId),
            updatedAt: Date.now(),
          };
          await dbApi.saveBusinessLoan(updated);
          setBusinessLoans((prev) => prev.map((l) => (l.id === loan.id ? updated : l)));
          setConfirmState((s) => ({ ...s, open: false }));
          showToast(settings.language === 'ur' ? 'واپسی حذف ہو گئی' : 'Repayment deleted');
        },
      });
    },
    [t.confirmDelete, t.delete, settings.language, showToast]
  );

  const handleExportBusinessBackup = useCallback(async () => {
    const payload = await dbApi.exportBusinessBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apna-hisab-business-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(settings.language === 'ur' ? 'کاروباری بیک اپ ڈاؤن لوڈ ہو گیا' : 'Business backup exported');
  }, [settings.language, showToast]);

  const handleImportBusinessBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        let payload: unknown;
        try {
          payload = JSON.parse(text);
        } catch {
          throw new Error('Selected business backup file is not valid JSON.');
        }
        await dbApi.importBusinessBackup(payload);
        const reloaded = await loadAllData();
        setBusinessEntries(reloaded.businessEntries);
        setBusinessLoans(reloaded.businessLoans);
        setBusinessProfile(reloaded.businessProfile);
        showToast(settings.language === 'ur' ? 'کاروباری بیک اپ بحال ہو گیا' : 'Business backup restored');
      } catch (err) {
        const reason =
          err instanceof Error
            ? err.message
            : settings.language === 'ur'
              ? 'غلط کاروباری بیک اپ فائل ہے۔'
              : 'Invalid business backup file.';
        showToast(reason);
      }
    },
    [settings.language, showToast]
  );

  // Backup Export / Import / Wipe
  const handleExportBackup = useCallback(async () => {
    const payload = await dbApi.exportBackup(settings);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apna-hisab-plus-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    const msg =
      settings.language === 'ur'
        ? 'JSON بیک اپ کامیابی سے ڈاؤن لوڈ ہو گیا۔'
        : 'JSON backup exported successfully.';
    setBackupFeedback({ kind: 'success', message: msg });
    showToast(msg);
  }, [settings, showToast]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          throw new Error('Selected file is not valid JSON. Existing records were not modified.');
        }
        const stats = await dbApi.importBackup(parsed);
        const reloaded = await loadAllData();
        setTransactions(reloaded.transactions);
        setGoals(reloaded.goals);
        setSavingsEntries(reloaded.savingsEntries);
        setFuelLogs(reloaded.fuelLogs);
        setGoldHistory(reloaded.goldHistory);
        setBusinessEntries(reloaded.businessEntries);
        setBusinessLoans(reloaded.businessLoans);
        setProfile(reloaded.profile);
        setBusinessProfile(reloaded.businessProfile);
        setEducationProfile(reloaded.educationProfile);
        setSettings(loadSettings());
        setMapsSyncKey((k) => k + 1);
        const msg =
          settings.language === 'ur'
            ? `بیک اپ بحال ہو گیا: ${stats.transactions} لین دین، ${stats.savingsEntries} بچت ریکارڈز، ${stats.businessEntries} کاروباری اندراجات، ${stats.savingMaps} نقشے۔`
            : `Backup restored: ${stats.transactions} transactions, ${stats.savingsEntries} savings records, ${stats.businessEntries} business entries, ${stats.businessLoans} loans, ${stats.savingMaps} maps.`;
        setBackupFeedback({ kind: 'success', message: msg });
        showToast(settings.language === 'ur' ? 'بیک اپ بحال ہو گیا' : 'Backup restored successfully');
      } catch (err) {
        const reason =
          err instanceof Error
            ? err.message
            : 'Invalid backup JSON file. Existing records were not modified.';
        setBackupFeedback({ kind: 'error', message: reason });
        showToast(
          settings.language === 'ur' ? 'غلط بیک اپ فائل — موجودہ ڈیٹا محفوظ ہے۔' : 'Invalid backup file.'
        );
      }
    },
    [settings.language, showToast]
  );

  const handleRequestWipe = useCallback(() => {
    setConfirmState({
      open: true,
      title: settings.language === 'ur' ? 'تمام مقامی ڈیٹا حذف کریں' : 'Clear All Local Data',
      message:
        settings.language === 'ur'
          ? 'اس سے تمام لین دین، اہداف، لاگز اور پروفائل مستقل طور پر حذف ہو جائیں گے۔ پہلے بیک اپ ڈاؤن لوڈ کر لیں۔'
          : 'This permanently removes all transactions, goals, logs, and profile data from this browser. Export a backup first if needed.',
      onConfirm: async () => {
        try {
          await dbApi.wipeAllData();
          setTransactions([]);
          setGoals(DEFAULT_GOALS);
          setSavingsEntries([]);
          setFuelLogs([]);
          setGoldHistory([]);
          setBusinessEntries([]);
          setBusinessLoans([]);
          setProfile(DEFAULT_PROFILE);
          setBusinessProfile(DEFAULT_BUSINESS_PROFILE);
          setEducationProfile(DEFAULT_EDUCATION_PROFILE);
          setSettings(DEFAULT_SETTINGS);
          setMapsSyncKey((k) => k + 1);
          setBackupFeedback(null);
          setConfirmState((s) => ({ ...s, open: false }));
          navigate('home');
          showToast(settings.language === 'ur' ? 'تمام مقامی ڈیٹا حذف کر دیا گیا' : 'All local data cleared');
        } catch (err) {
          const reason = err instanceof Error ? err.message : 'Failed to clear all local data.';
          setBackupFeedback({ kind: 'error', message: reason });
          setConfirmState((s) => ({ ...s, open: false }));
          showToast(reason);
        }
      },
    });
  }, [navigate, settings.language, showToast]);

  return (
    <div
      className={`min-h-screen text-[#171717] w-full overflow-x-hidden ${
        showSplash ? 'h-screen overflow-hidden bg-[#FFF8F0]' : 'bg-[#F5F5F5]'
      }`}
    >
      {/* Centered 430px Mobile-App Screen Container */}
      <div
        aria-hidden={showSplash}
        className={`app-shell-430 flex flex-col ${
          showSplash && showOnboarding ? 'invisible' : ''
        }`}
      >
        {/* Main Content Area */}
        <main className="flex-1 min-w-0 px-3 pt-0 pb-8">
          <div className="w-full">
          {loadingDb ? (
            <div className="py-24 text-center">
              <ApnaHisabLogo size={64} showWordmark />
              <p className="text-sm text-[#777777] mt-4">{t.loading}</p>
            </div>
          ) : (
            <>
              {route !== 'home' && route !== 'daily_rashan' && (
                <header className="bg-[#1E7A4C] text-white -mx-3 px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-sm">
                  <a
                    href={getRoutePath('home')}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      navigate('home');
                    }}
                    className="flex items-center gap-2 min-w-0"
                  >
                    <ApnaHisabLogo size={28} inverted />
                    <span className="text-[13px] font-bold tracking-tight text-white truncate">
                      Apna Hisab Plus
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={openMenu}
                    aria-label={settings.language === 'ur' ? 'مینو' : 'Menu'}
                    className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                </header>
              )}

              {route === 'home' && (
                <HomeView
                  settings={settings}
                  profile={profile}
                  summary={summary}
                  businessSummary={businessAllSummary}
                  sixGoalsBreakdown={sixGoalsBreakdown}
                  sixGoalsTotalSaved={totalSavedWithBusinessProfit}
                  rates={rates}
                  isOwner={isOwner}
                  onNavigate={navigate}
                  onOpenMenu={openMenu}
                  onToggleHideBalances={() =>
                    updateSettings({ hideBalances: !settings.hideBalances })
                  }
                  onRefreshRates={handleRefreshRates}
                  onToggleLanguage={() =>
                    updateSettings({
                      language: settings.language === 'ur' ? 'en' : 'ur',
                      manualLanguageSelected: true,
                    })
                  }
                />
              )}

              {(route === 'rates_folder' ||
                route === 'hajj_umrah_folder' ||
                route === 'saving_folder') && (
                <FolderDirectoryView
                  route={route}
                  settings={settings}
                  isOwner={isOwner}
                  onBack={goBack}
                  onNavigate={navigate}
                />
              )}

              {route === 'my_maps' && (
                <MyMapsView settings={settings} syncKey={mapsSyncKey} onBack={goBack} />
              )}

              {route === 'home_hisab' && (
                <HomeHisabView
                  settings={settings}
                  transactions={transactions}
                  onBack={goBack}
                  onSaveTx={handleSaveTx}
                  onDeleteTx={requestDeleteTx}
                />
              )}

              {route === 'daily_rashan' && (
                <DailyRashanTool
                  settings={settings}
                  rates={rates}
                  onRefreshRates={handleRefreshRates}
                  onBack={goBack}
                  onToggleLanguage={() =>
                    updateSettings({
                      language: settings.language === 'ur' ? 'en' : 'ur',
                      manualLanguageSelected: true,
                    })
                  }
                  onOpenMenu={openMenu}
                />
              )}

              {route === 'gold' && (
                <div className="pt-4 lg:pt-0">
                  <GoldTool
                    settings={settings}
                    rates={rates}
                    goldHistory={goldHistory}
                    onBack={goBack}
                    onRefreshRates={handleRefreshRates}
                    onSaveGoldHistory={handleSaveGoldHistory}
                    onDeleteGoldHistory={handleDeleteGoldHistory}
                    onLogGoldTransaction={(type, cat) => openAddTx(type, 'gold', cat)}
                    onChangeGoldCity={(goldRateCity) => updateSettings({ goldRateCity })}
                    onChangeGoldUnit={(preferredGoldUnit) => updateSettings({ preferredGoldUnit })}
                  />
                </div>
              )}

              {route === 'petrol' && (
                <div className="pt-4 lg:pt-0">
                  <PetrolTool
                    settings={settings}
                    rates={rates}
                    fuelLogs={fuelLogs}
                    onBack={goBack}
                    onRefreshRates={handleRefreshRates}
                    onSaveFuelLog={handleSaveFuelLog}
                    onDeleteFuelLog={handleDeleteFuelLog}
                  />
                </div>
              )}

              {route === 'dollar' && (
                <div className="pt-4 lg:pt-0">
                  <DollarTool
                    settings={settings}
                    rates={rates}
                    onBack={goBack}
                    onRefreshRates={handleRefreshRates}
                    onAddExchangeTransaction={() =>
                      openAddTx('income', 'dollar', 'Currency Exchange')
                    }
                    onSwitchToExchange={() => navigate('currency_exchange')}
                  />
                </div>
              )}

              {route === 'currency_exchange' && (
                <div className="pt-4 lg:pt-0">
                  <CurrencyExchangeTool
                    settings={settings}
                    rates={rates}
                    onBack={goBack}
                    onRefreshRates={handleRefreshRates}
                    onSwitchToDollar={() => navigate('dollar')}
                  />
                </div>
              )}

              {route === 'diesel' && (
                <div className="pt-4 lg:pt-0">
                  <DieselTool
                    settings={settings}
                    rates={rates}
                    fuelLogs={fuelLogs}
                    onBack={goBack}
                    onRefreshRates={handleRefreshRates}
                    onSaveFuelLog={handleSaveFuelLog}
                    onDeleteFuelLog={handleDeleteFuelLog}
                  />
                </div>
              )}

              {route === 'hajj_zakat' && (
                <div className="pt-4 lg:pt-0">
                  <HajjZakatTool
                    settings={settings}
                    rates={rates}
                    onBack={goBack}
                    onNavigate={navigate}
                  />
                </div>
              )}

              {(route === 'business' ||
                route === 'business_earning' ||
                route === 'business_expense' ||
                route === 'business_profit' ||
                route === 'business_loan_given' ||
                route === 'business_loan_taken' ||
                route === 'business_cash') && (() => {
                const businessSubMap: Record<string, BusinessSubPage> = {
                  business: 'hub',
                  business_earning: 'earning',
                  business_expense: 'expense',
                  business_profit: 'profit',
                  business_loan_given: 'loan_given',
                  business_loan_taken: 'loan_taken',
                  business_cash: 'cash',
                };
                const subToRouteMap: Record<BusinessSubPage, RouteId> = {
                  hub: 'business',
                  earning: 'business_earning',
                  expense: 'business_expense',
                  profit: 'business_profit',
                  loan_given: 'business_loan_given',
                  loan_taken: 'business_loan_taken',
                  cash: 'business_cash',
                };
                return (
                  <div className="pt-4 lg:pt-0">
                    <BusinessTool
                      settings={settings}
                      businessProfile={businessProfile}
                      entries={businessEntries}
                      loans={businessLoans}
                      initialSubPage={businessSubMap[route] ?? 'hub'}
                      onBack={goBack}
                      onSubPageBack={goBack}
                      onSubPageChange={(sub) => navigate(subToRouteMap[sub])}
                      onSaveBusinessProfile={handleSaveBusinessProfile}
                      onSaveEntry={handleSaveBusinessEntry}
                      onDeleteEntry={handleDeleteBusinessEntry}
                      onSaveLoan={handleSaveBusinessLoan}
                      onDeleteLoan={handleDeleteBusinessLoan}
                      onAddRepayment={handleAddLoanRepayment}
                      onDeleteRepayment={handleDeleteLoanRepayment}
                      onExportBusinessBackup={handleExportBusinessBackup}
                      onImportBusinessBackup={handleImportBusinessBackup}
                    />
                  </div>
                );
              })()}

              {route === 'savings' && (
                <div className="pt-4 lg:pt-0">
                  <SavingMoneyView
                    settings={settings}
                    goals={goals}
                    savingsEntries={savingsEntries}
                    onBack={goBack}
                    onSaveGoal={handleSaveGoal}
                    onDeleteCustomGoal={handleDeleteCustomGoal}
                    onSaveEntry={handleSaveSavingsEntry}
                    onDeleteEntry={handleDeleteSavingsEntry}
                  />
                </div>
              )}

              {route === 'hajj' && (
                <div className="pt-4 lg:pt-0">
                  <HajjTool
                    settings={settings}
                    goals={goals}
                    savingsEntries={savingsEntries}
                    transactions={transactions}
                    onBack={goBack}
                    onSaveGoal={handleSaveGoal}
                    onSaveSavingsEntry={handleSaveSavingsEntry}
                    onDeleteSavingsEntry={handleDeleteSavingsEntry}
                    onDeleteTx={requestDeleteTx}
                  />
                </div>
              )}

              {route === 'education' && (
                <div className="pt-4 lg:pt-0">
                  <EducationTool
                    settings={settings}
                    educationProfile={educationProfile}
                    goals={goals}
                    savingsEntries={savingsEntries}
                    transactions={transactions}
                    onBack={goBack}
                    onSaveEducationProfile={handleSaveEducationProfile}
                    onSaveGoal={handleSaveGoal}
                    onSaveSavingsEntry={handleSaveSavingsEntry}
                    onDeleteSavingsEntry={handleDeleteSavingsEntry}
                    onAddEducationTx={(type, cat) => openAddTx(type, 'education', cat)}
                    onDeleteTx={requestDeleteTx}
                  />
                </div>
              )}

              {route === 'history' && (
                <div className="pt-4 lg:pt-0">
                  <HistoryView
                    settings={settings}
                    transactions={transactions}
                    onBack={goBack}
                    onAddTransaction={() => openAddTx('expense', 'general')}
                    onEditTx={openEditTx}
                    onDeleteTx={requestDeleteTx}
                  />
                </div>
              )}

              {route === 'map' && (
                <div className="pt-4 lg:pt-0">
                  <GoalsMapView
                    settings={settings}
                    goals={goals}
                    savingsEntries={savingsEntries}
                    transactions={transactions}
                    businessEntries={businessEntries}
                    businessLoans={businessLoans}
                    businessProfile={businessProfile}
                    onBack={goBack}
                    onNavigate={navigate}
                    onOpenGoal={handleOpenGoal}
                    onToggleHideBalances={() =>
                      updateSettings({ hideBalances: !settings.hideBalances })
                    }
                  />
                </div>
              )}

              {route === 'goal_detail' && (() => {
                const targetGoal =
                  goals.find((g) => g.id === activeGoalId) ??
                  goals.find((g) => g.id === 'saving_money') ??
                  DEFAULT_GOALS[0];
                return (
                  <div className="pt-4 lg:pt-0">
                    <GoalDetailView
                      settings={settings}
                      goal={targetGoal}
                      savingsEntries={savingsEntries}
                      businessEntries={businessEntries}
                      businessLoans={businessLoans}
                      businessProfile={businessProfile}
                      onBack={goBack}
                      onOpenBusinessLedger={() => navigate('business')}
                      onSaveGoal={handleSaveGoal}
                      onSaveSavingsEntry={handleSaveSavingsEntry}
                      onDeleteSavingsEntry={handleDeleteSavingsEntry}
                    />
                  </div>
                );
              })()}

              {(route === 'insights' ||
                route === 'insights_weekly' ||
                route === 'insights_top_category' ||
                route === 'insights_most_used_tool' ||
                route === 'insights_budget_health' ||
                route === 'insights_savings_progress' ||
                route === 'insights_income_expense' ||
                route === 'insights_category_breakdown') && (() => {
                const sectionMap: Record<string, InsightsSection> = {
                  insights: 'overview',
                  insights_weekly: 'weekly',
                  insights_top_category: 'top_category',
                  insights_most_used_tool: 'most_used_tool',
                  insights_budget_health: 'budget_health',
                  insights_savings_progress: 'savings_progress',
                  insights_income_expense: 'income_expense',
                  insights_category_breakdown: 'category_breakdown',
                };
                return (
                  <div className="pt-4 lg:pt-0">
                    <InsightsView
                      settings={settings}
                      goals={goals}
                      savingsEntries={savingsEntries}
                      transactions={transactions}
                      section={sectionMap[route] ?? 'overview'}
                      onBack={goBack}
                      onNavigate={navigate}
                    />
                  </div>
                );
              })()}

              {(route === 'profile' || route.startsWith('profile_')) && (() => {
                const profileSubMap: Record<string, ProfileSubPage> = {
                  profile: 'main',
                  profile_account: 'account',
                  profile_backup: 'backup',
                  profile_create_account: 'create_account',
                  profile_sign_in: 'sign_in',
                  profile_cloud_backup: 'cloud_backup',
                  profile_app_info: 'app_info',
                  profile_rate_app: 'rate_app',
                  profile_privacy: 'privacy',
                  profile_about: 'about',
                  profile_contact: 'contact',
                  profile_share_rates: 'rate_sharing',
                  profile_whatsapp: 'whatsapp',
                  profile_intro: 'app_info',
                };
                return (
                  <div className="pt-4 lg:pt-0">
                    <ProfileView
                      settings={settings}
                      profile={profile}
                      businessProfile={businessProfile}
                      summary={summary}
                      rates={rates}
                      initialSubPage={profileSubMap[route] ?? 'main'}
                      backupFeedback={backupFeedback}
                      storageBytes={getLocalStorageUsageBytes()}
                      isOwner={isOwner}
                      ownerEmail={ownerUser?.email ?? null}
                      ownerAuthBusy={ownerAuthBusy}
                      ownerAuthError={ownerAuthError}
                      onOwnerSignIn={handleOwnerSignIn}
                      onOwnerSignOut={handleOwnerSignOut}
                      onBack={goBack}
                      onNavigate={navigate}
                      onSaveProfile={handleSaveProfile}
                      onUpdateSettings={updateSettings}
                      onExportBackup={handleExportBackup}
                      onImportBackup={handleImportBackup}
                      onRequestWipeData={handleRequestWipe}
                      onReplayOnboarding={handleReplayOnboarding}
                    />
                  </div>
                );
              })()}

              <FooterDisclaimer lang={settings.language} />
            </>
          )}
        </div>
      </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#1E7A4C] text-white text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={txModal.open}
        onClose={() => setTxModal((m) => ({ ...m, open: false, editing: null }))}
        onSave={handleSaveTx}
        editing={txModal.editing}
        currency={settings.currency}
        lang={settings.language}
        defaultType={txModal.defaultType}
        defaultTool={txModal.defaultTool}
        defaultCategory={txModal.defaultCategory}
      />

      {/* Delete / Wipe Confirmation Dialog */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />

      {/* Three-Line File-Folder Navigation Drawer */}
      <FileFolderMenu
        open={menuOpen}
        activeRoute={route}
        activeGoalId={activeGoalId}
        settings={settings}
        goals={goals}
        focusProfileToken={focusProfileToken}
        isOwner={isOwner}
        onClose={() => setMenuOpen(false)}
        onNavigate={navigate}
        onReplayOnboarding={() => {
          setMenuOpen(false);
          handleReplayOnboarding();
        }}
      />

      {/* Five-Screen First-Visit Introduction (Always English, Replayable from Profile & Settings) */}
      {showOnboarding && (!showSplash || splashExiting) && (
        <OnboardingScreens
          lang="en"
          onComplete={handleFinishOnboarding}
          onSkip={handleFinishOnboarding}
        />
      )}

      {/* Branded Startup Splash Screen (shown on every open and refresh) */}
      {showSplash && (
        <SplashScreen
          onExitStart={handleSplashExitStart}
          onComplete={handleSplashComplete}
        />
      )}
      <Analytics />
    </div>
  );
}
