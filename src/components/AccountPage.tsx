import React, { useState } from 'react';
import { Sparkles, Shield, Zap, Lock, ArrowRight, CheckCircle2, Crown, ExternalLink, Loader2 } from 'lucide-react';
import { PlanType } from '../types';
import { apiCreateCheckout } from '../services/authClient';

interface AccountPageProps {
  currentPlan: PlanType;
  onUpgrade?: (plan: PlanType) => void;
  chatUsed: number;
  chatLimit: number;
  codeUsed: number;
  codeLimit: number;
  onClearHistory: () => void;
}

const STRIPE_PAYMENT_LINKS: Partial<Record<'pro' | 'abo', string>> = {
  pro: (import.meta.env.VITE_STRIPE_PRO_LINK as string | undefined)?.trim() || '',
  abo: (import.meta.env.VITE_STRIPE_ULTRA_LINK as string | undefined)?.trim() || '',
};

export const AccountPage: React.FC<AccountPageProps> = ({ currentPlan }) => {
  const [processingPlan, setProcessingPlan] = useState<PlanType | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const handleSelectPlan = async (planId: 'pro' | 'abo') => {
    if (processingPlan) return;
    setCheckoutError(null);

    const directLink = STRIPE_PAYMENT_LINKS[planId];
    if (directLink && /^https:\/\/buy\.stripe\.com\//i.test(directLink)) {
      window.location.href = directLink;
      return;
    }

    setProcessingPlan(planId);
    const res = await apiCreateCheckout(planId);
    setProcessingPlan(null);

    if (res.ok && res.checkoutUrl) {
      window.location.href = res.checkoutUrl;
      return;
    }
    setCheckoutError(
      res.error ||
        'Les liens Stripe Pro et Ultra seront activés dès réception de vos liens de paiement Stripe.'
    );
  };

  const plans = [
    {
      id: 'pro' as const,
      name: 'Offre Pro',
      price: '14,90 €',
      period: '/ mois',
      popular: false,
      tokenBadge: '40 000 tokens IA / mois',
      desc: 'L’essentiel complet pour monter vos vidéos, visuels et discussions avec un quota mensuel maîtrisé.',
      features: [
        '40 000 tokens IA / mois pour vos discussions & scripts',
        'Accès aux 50 modèles de montage illustrés & création Z-Image',
        'Jusqu’à 3 outils actifs & 3 routines sur-mesure',
        'Voix off multilingue & sous-titres synchronisés (.srt)',
        'Création jusqu’à 5 sites ou applications web / mois',
      ],
    },
    {
      id: 'abo' as const,
      name: 'Offre Ultra',
      price: '24,90 €',
      period: '/ mois',
      popular: true,
      tokenBadge: '250 000 tokens IA / mois',
      desc: 'Capacité maximale, rendu prioritaire, tous les outils et automatisations sans plafond.',
      features: [
        '250 000 tokens IA / mois (6× plus de capacité pour usage intensif)',
        'Tous les 7 outils intelligents actifs + routines sur-mesure illimitées',
        'Détecteur de silences & rythme + Audit Accessibilité complet',
        'Synchronisation Cloud & Drive + Webhooks d’export automatiques',
        'Création illimitée de sites, applications web & rendus prioritaires',
      ],
    },
  ];

  return (
    <div className="h-full flex flex-col justify-between gap-3 max-w-5xl mx-auto overflow-y-auto lg:overflow-hidden overflow-x-hidden">
      {/* Compact Header */}
      <div className="shrink-0 text-center space-y-1.5 pt-1">
        <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
          Choisissez la puissance adaptée à{' '}
          <span className="bg-gradient-to-r from-[#38bdf8] to-[#818cf8] bg-clip-text text-transparent">
            votre rythme de création
          </span>
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-sky-400" />
            <span>Sans engagement</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-indigo-400" />
            <span>Activation immédiate</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Paiement sécurisé Stripe</span>
          </div>
        </div>
      </div>

      {checkoutError && (
        <div className="shrink-0 rounded-xl border border-amber-500/50 bg-amber-950/60 px-4 py-2 text-xs text-amber-200 text-center">
          {checkoutError}
        </div>
      )}

      {/* Banner Recommendation */}
      <div className="shrink-0 p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-[#171f4c] to-[#252f75] border border-[#3a499c] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Offre Ultra · Pensée pour créer, monter et synchroniser sans limites</span>
          </div>
          <p className="text-[11px] text-slate-200">
            Passez à 250 000 tokens mensuels, tous les outils intelligents débloqués et la création illimitée de projets.
          </p>
        </div>

        <button
          type="button"
          disabled={processingPlan !== null}
          onClick={() => void handleSelectPlan('abo')}
          className="px-4 py-2 bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-50 text-white font-extrabold text-xs rounded-xl cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
        >
          {processingPlan === 'abo' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ArrowRight className="w-3.5 h-3.5" />
          )}
          <span>Choisir Offre Ultra</span>
        </button>
      </div>

      {/* Pricing Cards: Pro vs Ultra */}
      <div className="flex-1 min-h-0 flex flex-col gap-2.5 lg:overflow-hidden">
        <h2 className="shrink-0 text-center text-base sm:text-lg font-black text-white">
          Offre Pro &amp; Offre Ultra
        </h2>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-4 lg:overflow-hidden">
          {plans.map((p) => {
            const isCurrent = currentPlan === p.id;
            return (
              <div
                key={p.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between relative overflow-hidden ${
                  p.popular
                    ? 'bg-[#151c44] border-[#38bdf8] ring-1 ring-sky-400/40'
                    : 'bg-[#0f1430] border-[#222c5e]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-sky-300 tabular-nums">
                      {p.tokenBadge}
                    </span>
                    {p.popular && (
                      <div className="px-2.5 py-0.5 rounded-md bg-[#2563eb] text-[10px] font-black uppercase text-white flex items-center gap-1">
                        <Crown className="w-3 h-3 text-amber-300" />
                        <span>Ultra</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-white">{p.name}</h3>
                    <p className="text-xs text-slate-300 leading-snug mt-0.5">{p.desc}</p>
                  </div>

                  <div className="flex items-baseline gap-1 tabular-nums">
                    <span className="text-3xl font-black text-white">{p.price}</span>
                    <span className="text-xs text-slate-400">{p.period}</span>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#222c5e]">
                    {p.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#222c5e] mt-3">
                  {isCurrent ? (
                    <div className="w-full py-2.5 text-center text-xs font-black text-emerald-400 bg-emerald-950/40 border border-emerald-500/40 rounded-xl">
                      Forfait actif
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={processingPlan !== null}
                      onClick={() => void handleSelectPlan(p.id)}
                      className={`w-full py-2.5 text-white text-xs font-black rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                        p.popular
                          ? 'bg-[#2563eb] hover:bg-[#1d4ed8]'
                          : 'bg-[#1b2b73] hover:bg-[#243996] border border-[#384fa6]'
                      }`}
                    >
                      <span>Sélectionner {p.name}</span>
                      {processingPlan === p.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ExternalLink className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
