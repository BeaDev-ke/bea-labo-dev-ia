import React, { useState } from 'react';
import {
  ShieldCheck,
  LogOut,
  ArrowLeft,
  Sun,
  Moon,
  Pencil,
  Check,
  RotateCcw,
  GripVertical,
  Sliders,
} from 'lucide-react';
import { AppTheme } from '../types';
import type { HeaderItemId } from '../App';

interface AndreaHeaderProps {
  onLogout: () => void;
  isLoggedIn: boolean;
  userEmail: string;
  onNavigateHome?: () => void;
  theme: AppTheme;
  onToggleTheme: () => void;
  isEditMode?: boolean;
  onToggleEditMode?: () => void;
  onResetLayout?: () => void;
  itemOrder?: HeaderItemId[];
  onReorderItems?: (next: HeaderItemId[]) => void;
  onOpenCustomizer?: () => void;
}

const DEFAULT_ORDER: HeaderItemId[] = ['security', 'theme', 'logout'];

export const AndreaHeader: React.FC<AndreaHeaderProps> = ({
  onLogout,
  isLoggedIn,
  userEmail,
  onNavigateHome,
  theme,
  onToggleTheme,
  isEditMode = false,
  onToggleEditMode,
  onResetLayout,
  itemOrder = DEFAULT_ORDER,
  onReorderItems,
  onOpenCustomizer,
}) => {
  const [draggedId, setDraggedId] = useState<HeaderItemId | null>(null);

  const reorderBySwap = (fromId: HeaderItemId, toId: HeaderItemId) => {
    if (!onReorderItems || fromId === toId) return;
    const base = itemOrder.length ? [...itemOrder] : [...DEFAULT_ORDER];
    const fromIdx = base.indexOf(fromId);
    const toIdx = base.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    base.splice(fromIdx, 1);
    base.splice(toIdx, 0, fromId);
    onReorderItems(base);
  };

  const renderDraggableItem = (id: HeaderItemId) => {
    const wrapClass = isEditMode
      ? 'cursor-grab active:cursor-grabbing ring-1 ring-dashed ring-sky-400/70 rounded-xl px-1 py-0.5 bg-[#161530]/80 flex items-center gap-1 shrink-0'
      : 'flex items-center shrink-0';

    const dragProps = isEditMode
      ? {
          draggable: true,
          onDragStart: () => setDraggedId(id),
          onDragOver: (e: React.DragEvent) => e.preventDefault(),
          onDrop: () => {
            if (draggedId) reorderBySwap(draggedId, id);
            setDraggedId(null);
          },
          onPointerDown: () => setDraggedId(id),
          onPointerEnter: () => {
            if (draggedId && draggedId !== id) {
              reorderBySwap(draggedId, id);
            }
          },
          onPointerUp: () => setDraggedId(null),
        }
      : {};

    let node: React.ReactNode = null;
    if (id === 'security') {
      node = (
        <div className="hidden xl:flex items-center gap-1.5 text-emerald-400 font-semibold shrink-0 px-2 py-1 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Sécurisé</span>
        </div>
      );
    } else if (id === 'theme') {
      node = (
        <button
          type="button"
          onClick={() => {
            if (!isEditMode) onToggleTheme();
          }}
          className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border border-[#5A33FF44] bg-[#231a4a] hover:bg-[#2a2057] text-slate-200 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title={theme === 'dark' ? 'Passer au mode Clair' : 'Passer au mode Sombre'}
          aria-label={theme === 'dark' ? 'Passer au mode Clair' : 'Passer au mode Sombre'}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Clair</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="hidden sm:inline">Sombre</span>
            </>
          )}
        </button>
      );
    } else if (id === 'logout') {
      node = (
        <button
          type="button"
          onClick={() => {
            if (!isEditMode) onLogout();
          }}
          className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer font-medium px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-[#1A1930] whitespace-nowrap shrink-0"
          title={isLoggedIn ? `Connecté (${userEmail}) - Déconnexion` : 'Se connecter'}
          aria-label={isLoggedIn ? 'Déconnexion' : 'Connexion'}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{isLoggedIn ? 'Déconnexion' : 'Connexion'}</span>
        </button>
      );
    }

    if (!node) return null;

    return (
      <div key={id} className={wrapClass} {...dragProps}>
        {isEditMode && <GripVertical className="w-3 h-3 text-sky-300 shrink-0" />}
        {node}
      </div>
    );
  };

  return (
    <header className="bg-[#0c0b17] border-b border-[#5A33FF33] select-none z-30 shrink-0">
      <div className="min-h-14 py-1.5 px-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Crayon, Mon espace & Logo Andrea */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          {onToggleEditMode && (
            <button
              type="button"
              onClick={onToggleEditMode}
              title={
                isEditMode
                  ? 'Valider la nouvelle disposition des boutons'
                  : 'Modifier et personnaliser votre espace de travail'
              }
              aria-label="Modifier la disposition"
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isEditMode
                  ? 'bg-[#2563eb] border-sky-400 text-white shadow-md'
                  : 'bg-[#17162e] hover:bg-[#222042] border-[#5A33FF44] text-slate-300 hover:text-white'
              }`}
            >
              {isEditMode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>Terminer</span>
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="hidden sm:inline">Disposition</span>
                </>
              )}
            </button>
          )}

          {onOpenCustomizer && (
            <button
              type="button"
              onClick={onOpenCustomizer}
              title="Ouvrir le panneau rapide de disposition"
              className="px-2.5 py-1.5 rounded-lg bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-xs font-semibold text-sky-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sliders className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="hidden md:inline">Mon espace</span>
            </button>
          )}

          {onNavigateHome && (
            <button
              onClick={onNavigateHome}
              className="text-xs font-semibold text-slate-300 hover:text-white px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-[#1A1930] transition-colors cursor-pointer flex items-center gap-1.5 border border-[#5A33FF44] whitespace-nowrap shrink-0"
              title="Revenir sur la page vitrine d'accueil (/)"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="hidden lg:inline">Accueil Vitrine</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <img
              src="/logo_andrea.svg"
              alt="Andrea"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
            />
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-white truncate">
              Andrea
            </span>
          </div>
        </div>

        {/* Right streamlined toolbar (no tokens, no streak, no profile, no plugins) */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 text-xs">
          {itemOrder.map((id) => renderDraggableItem(id))}
        </div>
      </div>

      {isEditMode && (
        <div className="px-3 sm:px-6 py-1.5 border-t border-[#28346e] bg-[#11173b] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-sky-200 font-medium">
            Maintenez et glissez les boutons du haut ou de gauche pour réorganiser votre espace.
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenCustomizer && (
              <button
                type="button"
                onClick={onOpenCustomizer}
                className="px-2.5 py-1 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sliders className="w-3 h-3 shrink-0" />
                <span>Réglages blocs &amp; presets</span>
              </button>
            )}
            {onResetLayout && (
              <button
                type="button"
                onClick={onResetLayout}
                className="px-2.5 py-1 rounded-lg bg-[#141b3d] hover:bg-[#1c2654] border border-[#273473] text-slate-200 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
