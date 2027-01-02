import { ArrowLeft, ChevronRight, FolderOpen } from 'lucide-react';
import type { AppSettings, RouteId } from '../../types/types';
import { getFolderByRoute } from '../../config/navigation';
import { getRoutePath } from '../../config/seoRoutes';

interface FolderDirectoryViewProps {
  route: 'rates_folder' | 'hajj_umrah_folder' | 'saving_folder';
  settings: AppSettings;
  isOwner?: boolean;
  onBack?: () => void;
  onNavigate: (route: RouteId) => void;
}

/**
 * File-folder directory page for standalone folder URLs (/rates, /hajj-umrah, /saving).
 * Styled with the exact existing Apna Hisab Plus colors and clean list rows.
 */
export function FolderDirectoryView({
  route,
  settings,
  isOwner = false,
  onBack,
  onNavigate,
}: FolderDirectoryViewProps) {
  const isUr = settings.language === 'ur';
  const folder = getFolderByRoute(route);
  if (!folder) return null;

  const visibleItems = folder.children.filter(
    (item) =>
      (!item.pakistanOnly || settings.country === 'PK') &&
      (!item.ownerOnly || Boolean(isOwner))
  );

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, target: RouteId) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <div className="space-y-4 pt-3">
      {/* Header Row with Standard Back Button + Folder Title */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : onNavigate('home'))}
          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
          aria-label={isUr ? 'واپس' : 'Back'}
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <div className="flex items-center gap-1.5 text-xs text-[#6B7280] min-w-0">
          <a
            href={getRoutePath('home')}
            onClick={(e) => handleLinkClick(e, 'home')}
            className="text-[#1E7A4C] font-semibold hover:underline shrink-0"
          >
            {isUr ? 'ڈیش بورڈ' : 'Dashboard'}
          </a>
          <span>/</span>
          <span className="font-semibold text-[#171717] truncate">
            {isUr ? folder.labelUr : folder.labelEn}
          </span>
        </div>
      </div>

      {/* Folder Header Card */}
      <div className="card-surface p-4 flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-[#E8F5F0] border border-[#D1E7DC] text-[#1E7A4C] flex items-center justify-center shrink-0">
          <FolderOpen className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-[#171717] leading-snug">
            {isUr ? folder.labelUr : folder.labelEn}
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
            {isUr ? folder.descriptionUr : folder.descriptionEn}
          </p>
        </div>
      </div>

      {/* Clean File-Folder Item List */}
      <div className="card-surface overflow-hidden divide-y divide-[#E5E7EB]">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.route}
              href={getRoutePath(item.route)}
              onClick={(e) => handleLinkClick(e, item.route)}
              className="flex items-center gap-3 px-4 py-3.5 hover:bg-[#E8F5F0]/60 transition-colors"
            >
              <span className="w-9 h-9 rounded-lg bg-[#E8F5F0] text-[#1E7A4C] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#171717] truncate">
                  {isUr ? item.labelUr : item.labelEn}
                </p>
                <p className="text-[11.5px] text-[#6B7280] truncate mt-0.5">
                  {isUr ? item.descriptionUr : item.descriptionEn}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0 rtl:rotate-180" />
            </a>
          );
        })}
      </div>
    </div>
  );
}
