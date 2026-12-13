import React, { useState } from 'react';
import {
  MessageSquare,
  FolderOpen,
  CreditCard,
  Globe,
  Sliders,
  Plus,
  GripVertical,
  User,
  Palette,
} from 'lucide-react';
import { PlanType } from '../types';

export type MainNavTab =
  | 'discussion'
  | 'projets'
  | 'tarifs'
  | 'memoire'
  | 'personnalisation'
  | 'parametres';

interface AndreaSidebarProps {
  activeTab: MainNavTab;
  onSelectTab: (tab: MainNavTab) => void;
  onNewChat: () => void;
  onOpenProfile?: () => void;
  displayName: string;
  plan: PlanType;
  collapsed?: boolean;
  autoHideOnDesktop?: boolean;
  isLoggedIn?: boolean;
  projectCount?: number;
  isEditMode?: boolean;
  navOrder?: MainNavTab[];
  onReorderNav?: (next: MainNavTab[]) => void;
}

const DEFAULT_NAV_ORDER: MainNavTab[] = [
  'discussion',
  'projets',
  'tarifs',
  'memoire',
  'personnalisation',
  'parametres',
];

export const AndreaSidebar: React.FC<AndreaSidebarProps> = ({
  activeTab,
  onSelectTab,
  onNewChat,
  onOpenProfile,
  displayName,
  plan,
  collapsed = false,
  autoHideOnDesktop = false,
  isLoggedIn = false,
  projectCount = 0,
  isEditMode = false,
  navOrder = DEFAULT_NAV_ORDER,
  onReorderNav,
}) => {
  const [draggedTab, setDraggedTab] = useState<MainNavTab | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const effectiveCollapsed = collapsed || (autoHideOnDesktop && !isHovered);

  const PLAN_TAGS: Record<PlanType, { label: string; color: string }> = {
    free: { label: 'FREE', color: 'bg-[#10b981]/20 text-[#10b981] border-[#10b981]/40' },
    bea: { label: 'PRO', color: 'bg-[#3b82f6]/20 text-[#3b82f6] border-[#3b82f6]/40' },
    pro: { label: 'PRO', color: 'bg-[#6366f1]/20 text-[#6366f1] border-[#6366f1]/40' },
    abo: { label: 'ULTRA', color: 'bg-[#8b5cf6]/20 text-[#8b5cf6] border-[#8b5cf6]/40' },
  };

  const planTag = PLAN_TAGS[plan] || PLAN_TAGS.free;

  const baseNavMap: Record<MainNavTab, { id: MainNavTab; label: string; icon: typeof MessageSquare; badge?: number; visible: boolean }> = {
    discussion: { id: 'discussion', label: 'Discussion', icon: MessageSquare, visible: true },
    projets: { id: 'projets', label: 'Projets', icon: FolderOpen, badge: projectCount, visible: Boolean(isLoggedIn) },
    tarifs: { id: 'tarifs', label: 'Offres & Tarifs', icon: CreditCard, visible: true },
    memoire: { id: 'memoire', label: 'Mémoire', icon: Globe, visible: true },
    personnalisation: { id: 'personnalisation', label: 'Personnalisation', icon: Palette, visible: true },
    parametres: { id: 'parametres', label: 'Paramètres', icon: Sliders, visible: true },
  };

  const effectiveOrder = navOrder.length ? navOrder : DEFAULT_NAV_ORDER;
  const navItems = effectiveOrder
    .map((id) => baseNavMap[id])
    .filter((item) => item && item.visible);

  const reorderNavBySwap = (fromId: MainNavTab, toId: MainNavTab) => {
    if (!onReorderNav || fromId === toId) return;
    const base = [...effectiveOrder];
    const fromIdx = base.indexOf(fromId);
    const toIdx = base.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    base.splice(fromIdx, 1);
    base.splice(toIdx, 0, fromId);
    onReorderNav(base);
  };

  const railWidth = effectiveCollapsed ? 'w-14' : 'w-14 md:w-56';

  return (
    <aside
      onMouseEnter={() => {
        if (autoHideOnDesktop) setIsHovered(true);
      }}
      onMouseLeave={() => {
        if (autoHideOnDesktop) setIsHovered(false);
      }}
      className={`${railWidth} bg-[#0c0b17] border-r border-[#5A33FF33] flex flex-col h-full min-h-0 select-none shrink-0 overflow-hidden text-white transition-all duration-200 z-20`}
    >
      <div
        className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden bea-scroll ${
          effectiveCollapsed ? 'p-1.5 space-y-2' : 'p-1.5 md:p-3.5 space-y-2 md:space-y-3'
        }`}
      >
        {/* Logo Andrea en haut quand barre réduite façon barre des tâches */}
        {effectiveCollapsed ? (
          <div
            className="w-9 h-9 mx-auto rounded-xl bg-[#18163a] border border-[#5A33FF66] flex items-center justify-center p-1.5"
            title="Andrea Studio (survolez pour afficher le menu)"
          >
            <img src="/logo_andrea.svg" alt="Andrea" className="w-full h-full object-contain" />
          </div>
        ) : (
          <>
            <div
              className="md:hidden w-9 h-9 mx-auto rounded-xl bg-[#18163a] border border-[#5A33FF66] flex items-center justify-center p-1.5"
              title={`${displayName || 'Utilisateur'} (${planTag.label})`}
            >
              <img src="/logo_andrea.svg" alt="Andrea" className="w-full h-full object-contain" />
            </div>
            <div className="hidden md:block space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-sm text-white tracking-tight truncate">
                  {displayName || 'Utilisateur'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border shrink-0 ${planTag.color}`}
                >
                  {planTag.label}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-medium truncate">
                Espace : <span className="text-slate-300 font-semibold">{displayName || 'Utilisateur'}</span>
              </div>
            </div>
          </>
        )}

        <button
          onClick={onNewChat}
          title="Nouvelle discussion"
          aria-label="Nouvelle discussion"
          className={`w-full bea-btn-primary text-white rounded-xl text-xs font-bold flex items-center justify-center cursor-pointer whitespace-nowrap ${
            effectiveCollapsed ? 'p-2.5' : 'p-2.5 md:py-2 md:px-3 md:gap-2'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          {!effectiveCollapsed && <span className="hidden md:inline">Nouvelle discussion</span>}
        </button>

        <nav aria-label="Navigation principale" className="space-y-1.5 pt-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                draggable={isEditMode}
                onDragStart={() => setDraggedTab(item.id)}
                onDragOver={(e) => {
                  if (isEditMode) e.preventDefault();
                }}
                onDrop={() => {
                  if (isEditMode && draggedTab) reorderNavBySwap(draggedTab, item.id);
                  setDraggedTab(null);
                }}
                onPointerDown={() => {
                  if (isEditMode) setDraggedTab(item.id);
                }}
                onPointerEnter={() => {
                  if (isEditMode && draggedTab && draggedTab !== item.id) {
                    reorderNavBySwap(draggedTab, item.id);
                  }
                }}
                onPointerUp={() => setDraggedTab(null)}
                onClick={() => {
                  if (!isEditMode) onSelectTab(item.id);
                }}
                title={isEditMode ? `Maintenir et glisser « ${item.label} »` : item.label}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full rounded-xl text-xs font-bold transition-all flex items-center whitespace-nowrap ${
                  effectiveCollapsed
                    ? 'justify-center p-2.5'
                    : 'justify-center md:justify-start p-2.5 md:px-3 md:py-2.5 md:gap-3'
                } ${
                  isEditMode
                    ? 'cursor-grab active:cursor-grabbing border border-dashed border-sky-400/70 bg-[#18163a]'
                    : isActive
                    ? 'bg-[#2a2057] text-white shadow-md border border-[#5A33FF66] cursor-pointer'
                    : 'text-slate-300 border border-transparent hover:bg-[#1A1930] hover:text-white cursor-pointer'
                }`}
              >
                {isEditMode && !effectiveCollapsed && (
                  <GripVertical className="hidden md:block w-3.5 h-3.5 text-sky-300 shrink-0" />
                )}
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#a78bfa]' : 'text-slate-400'}`} />
                {!effectiveCollapsed && (
                  <span className="hidden md:flex items-center justify-between flex-1 min-w-0">
                    <span className="truncate">{item.label}</span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="text-[10px] font-mono tabular-nums text-slate-400 ml-1">
                        {item.badge}
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Profil déplacé dans le sidebar de gauche + Logo Andrea */}
      <div className="p-2 border-t border-[#5A33FF33] shrink-0 space-y-2">
        {onOpenProfile && (
          <button
            type="button"
            onClick={onOpenProfile}
            title="Profil & préférences"
            aria-label="Profil"
            className={`w-full rounded-xl text-xs font-bold text-slate-200 hover:text-white bg-[#17162e] hover:bg-[#222042] border border-[#5A33FF44] transition-colors flex items-center cursor-pointer whitespace-nowrap ${
              effectiveCollapsed ? 'justify-center p-2' : 'justify-center md:justify-start p-2 md:px-3 md:gap-2.5'
            }`}
          >
            <User className="w-4 h-4 text-sky-400 shrink-0" />
            {!effectiveCollapsed && <span className="hidden md:inline truncate">Profil</span>}
          </button>
        )}

        <div className="flex items-center justify-center">
          {effectiveCollapsed ? (
            <img src="/logo_andrea.svg" alt="Andrea" className="w-6 h-6 object-contain opacity-90" />
          ) : (
            <>
              <img src="/logo_andrea.svg" alt="Andrea" className="md:hidden w-6 h-6 object-contain opacity-90" />
              <div className="hidden md:block text-center text-[10px] text-slate-400 font-mono">
                Andrea Studio
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
};
