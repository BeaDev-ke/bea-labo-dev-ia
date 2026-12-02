import React, { useState } from 'react';
import { Zap, ShieldCheck, LogOut, User, ArrowLeft, Sun, Moon, KeyRound, Eye, EyeOff } from 'lucide-react';
import { AppTheme } from '../types';

interface AndreaHeaderProps {
  onOpenProfile: () => void;
  onLogout: () => void;
  isLoggedIn: boolean;
  userEmail: string;
  onNavigateHome?: () => void;
  theme: AppTheme;
  onToggleTheme: () => void;
  openRouterKey: string;
  onChangeOpenRouterKey: (val: string) => void;
  hfToken: string;
  onChangeHfToken: (val: string) => void;
}

export const AndreaHeader: React.FC<AndreaHeaderProps> = ({
  onOpenProfile,
  onLogout,
  isLoggedIn,
  userEmail,
  onNavigateHome,
  theme,
  onToggleTheme,
  openRouterKey,
  onChangeOpenRouterKey,
  hfToken,
  onChangeHfToken,
}) => {
  const [showOpenRouterKey, setShowOpenRouterKey] = useState(false);
  const [showHfToken, setShowHfToken] = useState(false);

  return (
    <header className="min-h-14 bg-[#0c0b17] border-b border-[#5A33FF33] px-2.5 sm:px-6 py-1.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 select-none z-30 shrink-0">
      {/* Left: Accueil Vitrine, Andrea Logo & Profil button */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
        {onNavigateHome && (
          <button
            onClick={onNavigateHome}
            className="text-xs font-semibold text-slate-300 hover:text-white p-1.5 sm:px-2.5 sm:py-1 rounded-lg hover:bg-[#1A1930] transition-colors cursor-pointer flex items-center gap-1.5 border border-[#5A33FF44] whitespace-nowrap shrink-0"
            title="Revenir sur la page vitrine d'accueil (/)"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="hidden lg:inline">Accueil Vitrine</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <img
            src="/logo_andrea.svg"
            alt="Andrea"
            className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
          />
          <span className="font-extrabold text-sm sm:text-base tracking-tight text-white truncate">Andrea</span>
        </div>

        <button
          onClick={onOpenProfile}
          className="text-xs font-semibold text-slate-300 hover:text-white px-2 sm:px-3 py-1 rounded-lg hover:bg-[#1A1930] transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
          title="Modifier les questions de personnalisation du prompt"
        >
          <User className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="hidden sm:inline">Profil</span>
        </button>
      </div>

      {/* Center: 2 champs API en haut (OPENROUTER_KEY et HF_TOKEN) */}
      <div className="order-3 lg:order-2 w-full lg:w-auto flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 flex-1 min-w-0">
        {/* OPENROUTER_KEY */}
        <div className="flex items-center gap-1.5 bg-[#1A1930] border border-[#5A33FF44] rounded-lg px-2 py-1 min-w-0">
          <KeyRound className="w-3 h-3 text-[#8B70FF] shrink-0" />
          <label htmlFor="header-openrouter-key" className="text-[10px] font-bold text-[#c4b5fd] shrink-0">
            OPENROUTER_KEY
          </label>
          <input
            id="header-openrouter-key"
            type={showOpenRouterKey ? 'text' : 'password'}
            value={openRouterKey}
            onChange={(e) => onChangeOpenRouterKey(e.target.value)}
            placeholder="Ajoute ta clé"
            aria-label="OPENROUTER_KEY"
            className="w-24 sm:w-32 bg-transparent text-[11px] text-white placeholder-amber-400/90 focus:outline-none font-mono"
          />
          {!openRouterKey.trim() && (
            <span className="text-[10px] font-semibold text-amber-400 whitespace-nowrap shrink-0">
              Ajoute ta clé
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowOpenRouterKey((v) => !v)}
            className="text-slate-400 hover:text-white cursor-pointer shrink-0"
            title={showOpenRouterKey ? 'Masquer OPENROUTER_KEY' : 'Afficher OPENROUTER_KEY'}
            aria-label={showOpenRouterKey ? 'Masquer OPENROUTER_KEY' : 'Afficher OPENROUTER_KEY'}
          >
            {showOpenRouterKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          </button>
        </div>

        {/* HF_TOKEN */}
        <div className="flex items-center gap-1.5 bg-[#1A1930] border border-[#5A33FF44] rounded-lg px-2 py-1 min-w-0">
          <KeyRound className="w-3 h-3 text-sky-400 shrink-0" />
          <label htmlFor="header-hf-token" className="text-[10px] font-bold text-[#c4b5fd] shrink-0">
            HF_TOKEN
          </label>
          <input
            id="header-hf-token"
            type={showHfToken ? 'text' : 'password'}
            value={hfToken}
            onChange={(e) => onChangeHfToken(e.target.value)}
            placeholder="Ajoute ta clé"
            aria-label="HF_TOKEN"
            className="w-24 sm:w-32 bg-transparent text-[11px] text-white placeholder-amber-400/90 focus:outline-none font-mono"
          />
          {!hfToken.trim() && (
            <span className="text-[10px] font-semibold text-amber-400 whitespace-nowrap shrink-0">
              Ajoute ta clé
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowHfToken((v) => !v)}
            className="text-slate-400 hover:text-white cursor-pointer shrink-0"
            title={showHfToken ? 'Masquer HF_TOKEN' : 'Afficher HF_TOKEN'}
            aria-label={showHfToken ? 'Masquer HF_TOKEN' : 'Afficher HF_TOKEN'}
          >
            {showHfToken ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Right status tokens, security, Clair/Sombre toggle, logout */}
      <div className="order-2 lg:order-3 flex items-center gap-1.5 sm:gap-3 text-xs shrink-0">
        {/* Tokens */}
        <div className="flex items-center gap-1 text-slate-300 font-medium shrink-0">
          <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
          <span className="hidden xl:inline text-slate-400">Tokens +0 série |</span>
          <span className="font-bold text-slate-100 tabular-nums text-[11px] sm:text-xs">
            10 000<span className="hidden xl:inline"> restants</span>
          </span>
        </div>

        {/* Security badge */}
        <div className="hidden xl:flex items-center gap-1.5 text-emerald-400 font-semibold shrink-0 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Sécurisé</span>
        </div>

        {/* Light / Dark Toggle right before Déconnexion */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1 rounded-lg border border-[#5A33FF44] bg-[#231a4a] hover:bg-[#2a2057] text-slate-200 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
              <Moon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="hidden sm:inline">Sombre</span>
            </>
          )}
        </button>

        {/* Logout / Login button */}
        <button
          onClick={onLogout}
          className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer font-medium pl-1.5 sm:pl-3 border-l border-[#5A33FF44] whitespace-nowrap shrink-0"
          title={isLoggedIn ? `Connecté (${userEmail}) - Déconnexion` : 'Se connecter'}
          aria-label={isLoggedIn ? 'Déconnexion' : 'Connexion'}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{isLoggedIn ? 'Déconnexion' : 'Connexion'}</span>
        </button>
      </div>
    </header>
  );
};
