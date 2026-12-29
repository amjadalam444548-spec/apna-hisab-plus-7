import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Folder,
  FolderOpen,
  LayoutDashboard,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  BusinessProfile,
  ProfileSubPage,
  RatesState,
  RouteId,
  UserProfile,
} from '../../types';
import type { LedgerSummary } from '../../lib/accounting';
import { NAVIGATION_FOLDERS } from '../../config/navigation';
import { getRoutePath } from '../../lib/seoRoutes';
import { ApnaHisabLogo } from '../ApnaHisabLogo';
import { ProfileView, type BackupFeedback } from '../ProfileView';

interface FileFolderMenuProps {
  open: boolean;
  activeRoute: RouteId;
  settings: AppSettings;
  profile: UserProfile;
  businessProfile: BusinessProfile;
  summary: LedgerSummary;
  rates: RatesState;
  profileSubPage: ProfileSubPage;
  focusProfileToken: number;
  backupFeedback?: BackupFeedback | null;
  storageBytes: number;
  onClose: () => void;
  onNavigate: (route: RouteId) => void;
  onSaveProfile: (profile: UserProfile) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onRequestWipeData: () => void;
  onReplayOnboarding?: () => void;
}

export function FileFolderMenu({
  open,
  activeRoute,
  settings,
  profile,
  businessProfile,
  summary,
  rates,
  profileSubPage,
  focusProfileToken,
  backupFeedback,
  storageBytes,
  onClose,
  onNavigate,
  onSaveProfile,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onRequestWipeData,
  onReplayOnboarding,
}: FileFolderMenuProps) {
  const isUr = settings.language === 'ur';
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    rates: true,
    hajj_umrah: false,
    saving: false,
    insights: false,
  });
  const profileSectionRef = useRef<HTMLDivElement>(null);

  // Auto-expand the folder that contains the active route whenever the menu opens
  useEffect(() => {
    if (!open) return;
    const match = NAVIGATION_FOLDERS.find(
      (f) => f.route === activeRoute || f.children.some((c) => c.route === activeRoute)
    );
    if (match && match.children.length > 1) {
      setExpanded((prev) => ({ ...prev, [match.id]: true }));
    }
  }, [open, activeRoute]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Prevent background scroll while drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Scroll to Profile & Settings section when opened via /profile alias or profile request
  useEffect(() => {
    if (!open || focusProfileToken === 0) return;
    const timer = window.setTimeout(() => {
      profileSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [open, focusProfileToken]);

  if (!open) return null;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: RouteId) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
    onClose();
  };

  const toggleFolder = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={isUr ? 'مینو' : 'Navigation menu'}
      onClick={onClose}
    >
      <aside
        className="w-full max-w-[380px] h-full bg-white flex flex-col shadow-2xl border-s border-[#E5E7EB]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Green Header matching Apna Hisab Plus branding */}
        <div className="bg-[#1E7A4C] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ApnaHisabLogo size={32} inverted />
            <div className="min-w-0">
              <p className="text-[14px] font-bold leading-tight truncate">Apna Hisab Plus</p>
              <p className="text-[10.5px] text-[#E8F5F0] leading-tight truncate">
                {isUr ? 'فولڈر مینو' : 'Menu'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isUr ? 'مینو بند کریں' : 'Close menu'}
            className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable File-Manager Folder List + Profile & Settings directly below */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <nav aria-label={isUr ? 'فولڈرز' : 'Folders'} className="py-2">
            {/* 1. First item: Dashboard */}
            <a
              href={getRoutePath('home')}
              onClick={(e) => handleLinkClick(e, 'home')}
              aria-current={activeRoute === 'home' ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-[13.5px] border-b border-[#F3F4F6] transition-colors ${
                activeRoute === 'home'
                  ? 'bg-[#E8F5F0] text-[#1E7A4C] font-bold'
                  : 'text-[#171717] hover:bg-[#F5F5F5] font-medium'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-[#1E7A4C] shrink-0" />
              <span className="truncate">{isUr ? 'ڈیش بورڈ' : 'Dashboard'}</span>
            </a>

            {/* 2–8. Exact requested folders in exact order */}
            <ul className="divide-y divide-[#F3F4F6]">
              {NAVIGATION_FOLDERS.map((folder) => {
                const visibleChildren = folder.children.filter(
                  (child) => !child.pakistanOnly || settings.country === 'PK'
                );
                const isMulti = visibleChildren.length > 1;
                const isOpen = !!expanded[folder.id];
                const isFolderActive =
                  activeRoute === folder.route ||
                  visibleChildren.some((c) => c.route === activeRoute);
                const folderLabel = isUr ? folder.labelUr : folder.labelEn;

                if (!isMulti) {
                  const targetRoute = folder.route;
                  return (
                    <li key={folder.id}>
                      <a
                        href={getRoutePath(targetRoute)}
                        onClick={(e) => handleLinkClick(e, targetRoute)}
                        aria-current={activeRoute === targetRoute ? 'page' : undefined}
                        className={`flex items-center gap-2.5 px-4 py-2.5 text-[13.5px] transition-colors ${
                          activeRoute === targetRoute
                            ? 'bg-[#E8F5F0] text-[#1E7A4C] font-bold'
                            : 'text-[#171717] hover:bg-[#F5F5F5] font-medium'
                        }`}
                      >
                        <span className="w-4 shrink-0" aria-hidden="true" />
                        <Folder
                          className="w-4 h-4 text-[#1E7A4C] shrink-0"
                          strokeWidth={1.9}
                        />
                        <span className="truncate flex-1">{folderLabel}</span>
                      </a>
                    </li>
                  );
                }

                return (
                  <li key={folder.id}>
                    <div
                      className={`flex items-center gap-1 px-4 py-2 transition-colors ${
                        isFolderActive && !isOpen
                          ? 'bg-[#E8F5F0]/70 text-[#1E7A4C]'
                          : 'text-[#171717] hover:bg-[#F5F5F5]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleFolder(folder.id)}
                        aria-expanded={isOpen}
                        className="flex items-center gap-2 flex-1 min-w-0 py-0.5 text-start text-[13.5px] font-medium cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0 rtl:rotate-180" />
                        )}
                        {isOpen ? (
                          <FolderOpen
                            className="w-4 h-4 text-[#1E7A4C] shrink-0"
                            strokeWidth={2}
                          />
                        ) : (
                          <Folder
                            className="w-4 h-4 text-[#1E7A4C] shrink-0"
                            strokeWidth={1.9}
                          />
                        )}
                        <span className="truncate">{folderLabel}</span>
                      </button>

                      <a
                        href={getRoutePath(folder.route)}
                        onClick={(e) => handleLinkClick(e, folder.route)}
                        title={`${folderLabel} (${getRoutePath(folder.route)})`}
                        aria-label={`Open ${folderLabel} page`}
                        className="p-1.5 rounded text-[#6B7280] hover:text-[#1E7A4C] hover:bg-[#E8F5F0] transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {isOpen && (
                      <ul className="ms-6 border-s border-[#D1E7DC] bg-[#FAFAFA]">
                        {visibleChildren.map((item) => {
                          const Icon = item.icon;
                          const itemActive = activeRoute === item.route;
                          return (
                            <li key={`${folder.id}-${item.route}`}>
                              <a
                                href={getRoutePath(item.route)}
                                onClick={(e) => handleLinkClick(e, item.route)}
                                aria-current={itemActive ? 'page' : undefined}
                                className={`flex items-center gap-2.5 ps-4 pe-4 py-2 text-[13px] border-t border-[#F0F0F0] transition-colors ${
                                  itemActive
                                    ? 'bg-[#E8F5F0] text-[#1E7A4C] font-bold'
                                    : 'text-[#374151] hover:bg-[#F0F5F2]'
                                }`}
                              >
                                <Icon
                                  className="w-3.5 h-3.5 text-[#1E7A4C] shrink-0"
                                  strokeWidth={1.9}
                                />
                                <span className="truncate">
                                  {isUr ? item.labelUr : item.labelEn}
                                </span>
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Divider separating folders from everything that was inside Profile */}
          <div
            ref={profileSectionRef}
            className="border-t-2 border-[#E5E7EB] bg-[#F5F5F5] px-3 pt-4 pb-8"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] px-1 mb-3">
              {isUr ? 'پروفائل اور سیٹنگز' : 'Profile & Settings'}
            </p>
            <ProfileView
              embedded
              settings={settings}
              profile={profile}
              businessProfile={businessProfile}
              summary={summary}
              rates={rates}
              initialSubPage={profileSubPage}
              backupFeedback={backupFeedback}
              storageBytes={storageBytes}
              onBack={onClose}
              onSaveProfile={onSaveProfile}
              onUpdateSettings={onUpdateSettings}
              onExportBackup={onExportBackup}
              onImportBackup={onImportBackup}
              onRequestWipeData={onRequestWipeData}
              onReplayOnboarding={onReplayOnboarding}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
