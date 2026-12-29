import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Folder,
  FolderOpen,
  LayoutDashboard,
  Target,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  RouteId,
  SavingsGoal,
} from '../../types';
import { NAVIGATION_FOLDERS, PROFILE_FOLDER_TREE } from '../../config/navigation';
import { getRoutePath } from '../../lib/seoRoutes';
import { ApnaHisabLogo } from '../ApnaHisabLogo';

interface FileFolderMenuProps {
  open: boolean;
  activeRoute: RouteId;
  activeGoalId?: string | null;
  settings: AppSettings;
  goals: SavingsGoal[];
  focusProfileToken: number;
  onClose: () => void;
  onNavigate: (route: RouteId, goalId?: string) => void;
  onReplayOnboarding?: () => void;
}

export function FileFolderMenu({
  open,
  activeRoute,
  activeGoalId,
  settings,
  goals,
  focusProfileToken,
  onClose,
  onNavigate,
  onReplayOnboarding,
}: FileFolderMenuProps) {
  const isUr = settings.language === 'ur';
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    rates: true,
    hajj_umrah: false,
    saving: false,
    business: false,
    insights: false,
    goals: false,
    profile: false,
    profile_backup: false,
    profile_app_info: false,
  });
  const profileSectionRef = useRef<HTMLLIElement>(null);

  // Auto-expand the folder that contains the active route whenever the menu opens
  useEffect(() => {
    if (!open) return;
    const match = NAVIGATION_FOLDERS.find(
      (f) => f.route === activeRoute || f.children.some((c) => c.route === activeRoute)
    );
    if (match && match.children.length > 1) {
      setExpanded((prev) => ({ ...prev, [match.id]: true }));
    }
    if (activeRoute === 'map' || activeRoute === 'goal_detail') {
      setExpanded((prev) => ({ ...prev, goals: true }));
    }
    const inProfile =
      activeRoute === 'profile' ||
      activeRoute.startsWith('profile_');
    if (inProfile) {
      const next: Record<string, boolean> = { profile: true };
      if (
        activeRoute === 'profile_backup' ||
        activeRoute === 'profile_create_account' ||
        activeRoute === 'profile_sign_in' ||
        activeRoute === 'profile_cloud_backup'
      ) {
        next.profile_backup = true;
      }
      if (
        activeRoute === 'profile_app_info' ||
        activeRoute === 'profile_rate_app' ||
        activeRoute === 'profile_privacy' ||
        activeRoute === 'profile_about' ||
        activeRoute === 'profile_contact' ||
        activeRoute === 'profile_share_rates' ||
        activeRoute === 'profile_whatsapp' ||
        activeRoute === 'profile_intro'
      ) {
        next.profile_app_info = true;
      }
      setExpanded((prev) => ({ ...prev, ...next }));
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

  // Expand & scroll to Profile folder when opened via focusProfileToken
  useEffect(() => {
    if (!open || focusProfileToken === 0) return;
    setExpanded((prev) => ({ ...prev, profile: true }));
    const timer = window.setTimeout(() => {
      profileSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [open, focusProfileToken]);

  if (!open) return null;

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    route: RouteId,
    goalId?: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (route === 'profile_intro' && onReplayOnboarding) {
      onClose();
      onReplayOnboarding();
      return;
    }
    onNavigate(route, goalId);
    onClose();
  };

  const toggleFolder = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isGoalsActive = activeRoute === 'map' || activeRoute === 'goal_detail';
  const isProfileActive = activeRoute === 'profile' || activeRoute.startsWith('profile_');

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

        {/* Scrollable File-Manager Folder List */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <nav aria-label={isUr ? 'فولڈرز' : 'Folders'} className="py-2 pb-10">
            {/* 1. Dashboard */}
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

            {/* 2–8. Exact order: Rate Update, Hajj and Umrah, Saving Money Tools, Business, Insights, Ghar, My Maps */}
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

              {/* 9. Goals folder (below My Maps, before Profile) — lists every existing goal as a file */}
              <li>
                <div
                  className={`flex items-center gap-1 px-4 py-2 transition-colors ${
                    isGoalsActive && !expanded.goals
                      ? 'bg-[#E8F5F0]/70 text-[#1E7A4C]'
                      : 'text-[#171717] hover:bg-[#F5F5F5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleFolder('goals')}
                    aria-expanded={!!expanded.goals}
                    className="flex items-center gap-2 flex-1 min-w-0 py-0.5 text-start text-[13.5px] font-medium cursor-pointer"
                  >
                    {expanded.goals ? (
                      <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0 rtl:rotate-180" />
                    )}
                    {expanded.goals ? (
                      <FolderOpen className="w-4 h-4 text-[#1E7A4C] shrink-0" strokeWidth={2} />
                    ) : (
                      <Folder className="w-4 h-4 text-[#1E7A4C] shrink-0" strokeWidth={1.9} />
                    )}
                    <span className="truncate">{isUr ? 'اہداف (Goals)' : 'Goals'}</span>
                  </button>

                  <a
                    href={getRoutePath('map')}
                    onClick={(e) => handleLinkClick(e, 'map')}
                    title={isUr ? 'تمام اہداف (/goals)' : 'Goals (/goals)'}
                    aria-label="Open Goals page"
                    className="p-1.5 rounded text-[#6B7280] hover:text-[#1E7A4C] hover:bg-[#E8F5F0] transition-colors shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {expanded.goals && (
                  <ul className="ms-6 border-s border-[#D1E7DC] bg-[#FAFAFA]">
                    <li>
                      <a
                        href={getRoutePath('map')}
                        onClick={(e) => handleLinkClick(e, 'map')}
                        aria-current={activeRoute === 'map' ? 'page' : undefined}
                        className={`flex items-center gap-2.5 ps-4 pe-4 py-2 text-[13px] border-t border-[#F0F0F0] transition-colors ${
                          activeRoute === 'map'
                            ? 'bg-[#E8F5F0] text-[#1E7A4C] font-bold'
                            : 'text-[#374151] hover:bg-[#F0F5F2]'
                        }`}
                      >
                        <Target className="w-3.5 h-3.5 text-[#1E7A4C] shrink-0" strokeWidth={1.9} />
                        <span className="truncate">{isUr ? 'تمام اہداف' : 'All Goals'}</span>
                      </a>
                    </li>
                    {goals.map((g) => {
                      const isItemActive =
                        activeRoute === 'goal_detail' && activeGoalId === g.id;
                      return (
                        <li key={g.id}>
                          <a
                            href={getRoutePath('goal_detail', g.id)}
                            onClick={(e) => handleLinkClick(e, 'goal_detail', g.id)}
                            aria-current={isItemActive ? 'page' : undefined}
                            className={`flex items-center gap-2.5 ps-4 pe-4 py-2 text-[13px] border-t border-[#F0F0F0] transition-colors ${
                              isItemActive
                                ? 'bg-[#E8F5F0] text-[#1E7A4C] font-bold'
                                : 'text-[#374151] hover:bg-[#F0F5F2]'
                            }`}
                          >
                            <Target
                              className="w-3.5 h-3.5 text-[#1E7A4C] shrink-0"
                              strokeWidth={1.9}
                            />
                            <span className="truncate">
                              {isUr ? g.titleUr : g.titleEn}
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>

              {/* 10. Profile folder (below Goals) with nested file-folder tree */}
              <li ref={profileSectionRef}>
                <div
                  className={`flex items-center gap-1 px-4 py-2 transition-colors ${
                    isProfileActive && !expanded.profile
                      ? 'bg-[#E8F5F0]/70 text-[#1E7A4C]'
                      : 'text-[#171717] hover:bg-[#F5F5F5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleFolder('profile')}
                    aria-expanded={!!expanded.profile}
                    className="flex items-center gap-2 flex-1 min-w-0 py-0.5 text-start text-[13.5px] font-medium cursor-pointer"
                  >
                    {expanded.profile ? (
                      <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0 rtl:rotate-180" />
                    )}
                    {expanded.profile ? (
                      <FolderOpen className="w-4 h-4 text-[#1E7A4C] shrink-0" strokeWidth={2} />
                    ) : (
                      <Folder className="w-4 h-4 text-[#1E7A4C] shrink-0" strokeWidth={1.9} />
                    )}
                    <span className="truncate">{isUr ? 'پروفائل (Profile)' : 'Profile'}</span>
                  </button>

                  <a
                    href={getRoutePath('profile')}
                    onClick={(e) => handleLinkClick(e, 'profile')}
                    title={isUr ? 'پروفائل (/profile)' : 'Profile (/profile)'}
                    aria-label="Open Profile page"
                    className="p-1.5 rounded text-[#6B7280] hover:text-[#1E7A4C] hover:bg-[#E8F5F0] transition-colors shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {expanded.profile && (
                  <ul className="ms-6 border-s border-[#D1E7DC] bg-[#FAFAFA]">
                    {PROFILE_FOLDER_TREE.map((node) => {
                      const NodeIcon = node.icon;
                      const hasChildren = Boolean(node.children && node.children.length > 0);
                      const subKey = `profile_${node.id}`;
                      const subOpen = !!expanded[subKey];
                      const nodeActive =
                        activeRoute === node.route ||
                        Boolean(node.children?.some((c) => c.route === activeRoute));

                      if (!hasChildren) {
                        return (
                          <li key={node.id}>
                            <a
                              href={getRoutePath(node.route)}
                              onClick={(e) => handleLinkClick(e, node.route)}
                              aria-current={activeRoute === node.route ? 'page' : undefined}
                              className={`flex items-center gap-2.5 ps-4 pe-4 py-2 text-[13px] border-t border-[#F0F0F0] transition-colors ${
                                activeRoute === node.route
                                  ? 'bg-[#E8F5F0] text-[#1E7A4C] font-bold'
                                  : 'text-[#374151] hover:bg-[#F0F5F2]'
                              }`}
                            >
                              <NodeIcon
                                className="w-3.5 h-3.5 text-[#1E7A4C] shrink-0"
                                strokeWidth={1.9}
                              />
                              <span className="truncate">
                                {isUr ? node.labelUr : node.labelEn}
                              </span>
                            </a>
                          </li>
                        );
                      }

                      return (
                        <li key={node.id} className="border-t border-[#F0F0F0]">
                          <div
                            className={`flex items-center gap-1 ps-2.5 pe-3 py-1.5 transition-colors ${
                              nodeActive && !subOpen
                                ? 'bg-[#E8F5F0]/70 text-[#1E7A4C]'
                                : 'text-[#374151] hover:bg-[#F0F5F2]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleFolder(subKey)}
                              aria-expanded={subOpen}
                              className="flex items-center gap-1.5 flex-1 min-w-0 py-0.5 text-start text-[13px] font-medium cursor-pointer"
                            >
                              {subOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-[#6B7280] shrink-0 rtl:rotate-180" />
                              )}
                              {subOpen ? (
                                <FolderOpen
                                  className="w-3.5 h-3.5 text-[#1E7A4C] shrink-0"
                                  strokeWidth={2}
                                />
                              ) : (
                                <Folder
                                  className="w-3.5 h-3.5 text-[#1E7A4C] shrink-0"
                                  strokeWidth={1.9}
                                />
                              )}
                              <span className="truncate">
                                {isUr ? node.labelUr : node.labelEn}
                              </span>
                            </button>

                            <a
                              href={getRoutePath(node.route)}
                              onClick={(e) => handleLinkClick(e, node.route)}
                              title={`${isUr ? node.labelUr : node.labelEn} (${getRoutePath(node.route)})`}
                              aria-label={`Open ${node.labelEn} page`}
                              className="p-1 rounded text-[#6B7280] hover:text-[#1E7A4C] hover:bg-[#E8F5F0] transition-colors shrink-0"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>

                          {subOpen && (
                            <ul className="ms-5 border-s border-[#D1E7DC] bg-white">
                              {node.children!.map((child) => {
                                const ChildIcon = child.icon;
                                const childActive = activeRoute === child.route;
                                return (
                                  <li key={child.route}>
                                    <a
                                      href={getRoutePath(child.route)}
                                      onClick={(e) => handleLinkClick(e, child.route)}
                                      aria-current={childActive ? 'page' : undefined}
                                      className={`flex items-center gap-2 ps-3.5 pe-3 py-2 text-[12.5px] border-t border-[#F3F4F6] transition-colors ${
                                        childActive
                                          ? 'bg-[#E8F5F0] text-[#1E7A4C] font-bold'
                                          : 'text-[#374151] hover:bg-[#F0F5F2]'
                                      }`}
                                    >
                                      <ChildIcon
                                        className="w-3.5 h-3.5 text-[#1E7A4C] shrink-0"
                                        strokeWidth={1.9}
                                      />
                                      <span className="truncate">
                                        {isUr ? child.labelUr : child.labelEn}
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
                )}
              </li>
            </ul>
          </nav>
        </div>
      </aside>
    </div>
  );
}
