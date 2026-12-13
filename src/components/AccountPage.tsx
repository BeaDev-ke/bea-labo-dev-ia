import React, { useState } from 'react';
import {
  Sparkles,
  Zap,
  Lock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Crown,
  ExternalLink,
  Loader2,
} from 'lucide-react';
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
  pro:
    (import.meta.env.VITE_STRIPE_PRO_LINK as string | undefined)?.trim() ||
    'https://buy.stripe.com/test_cNieVea1P0c62B08523wQ00',
  abo:
    (import.meta.env.VITE_STRIPE_ULTRA_LINK as string | undefined)?.trim() ||
    'https://buy.stripe.com/test_8x27sMei58IC6Rg3OM3wQ01',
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
    setCheckoutError(res.error || 'Paiement Stripe indisponible pour le moment.');
  };

  const plans = [
    {
      id: 'free' as const,
      name: 'Offre Gratuite',
      price: '0 €',
      period: '/ mois',
      popular: false,
      badge: 'Découverte limitée',
      desc: 'Idéal pour tester Andrea avant de débloquer les modèles Pro et Ultra.',
      features: [
        { label: 'Quota restreint (5 000 tokens IA / mois)', included: true },
        { label: '10 modèles photo de base uniquement', included: true },
        { label: 'Export 720p avec filigrane Andrea discret', included: true },
        { label: 'Modèles Pro (56) & exclusifs Ultra (66) verrouillés', included: false },
        { label: 'Sans Détecteur de silences, Audit ni Sync Cloud', included: false },
      ],
    },
    {
      id: 'pro' as const,
      name: 'Offre Pro',
      price: '14,90 €',
      period: '/ mois',
      popular: false,
      badge: '40 000 tokens IA / mois',
      desc: 'Tous les modèles de montage Pro sans filigrane et les visuels Z-Image.',
      features: [
        { label: '40 000 tokens IA / mois (8× plus que Gratuit)', included: true },
        { label: '56 modèles illustrés (Diaporama, Rétro, Beat Sync, Pro)', included: true },
        { label: 'Export HD 1080p sans aucun filigrane + sous-titres .srt', included: true },
        { label: '3 outils intelligents actifs & 3 routines sur-mesure', included: true },
        { label: '10 modèles exclusifs Ultra & 7 outils complets', included: false },
      ],
    },
    {
      id: 'abo' as const,
      name: 'Offre Ultra',
      price: '16,00 €',
      period: '/ mois',
      popular: true,
      badge: '250 000 tokens IA / mois',
      desc: 'Pour +1,10 € de plus : tous les 66 modèles, tous les outils et capacité maximale.',
      features: [
        { label: '250 000 tokens IA / mois + priorité de calcul', included: true },
        { label: 'Tous les 66 modèles dont 10 exclusifs Ultra (3D Parallax, Match Cut...)', included: true },
        { label: 'Tous les 7 outils intelligents + routines illimitées', included: true },
        { label: 'Détecteur de silences, Audit Accessibilité & Sync Cloud/Drive', included: true },
        { label: 'Analyse vidéo & musique illimitée + export prioritaire', included: true },
      ],
    },
  ];

  return (
    <div className="h-full flex flex-col justify-between gap-3 max-w-6xl mx-auto overflow-y-auto lg:overflow-hidden overflow-x-hidden">
      {/* Compact Header — sans mention "Sans engagement" */}
      <div className="shrink-0 text-center space-y-1.5 pt-1">
        <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
          Choisissez la puissance adaptée à{' '}
          <span className="bg-gradient-to-r from-[#38bdf8] to-[#818cf8] bg-clip-text text-transparent">
            votre rythme de création
          </span>
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-xs text-slate-300">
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
            <span>Offre Ultra à 16,00 €/mois · 6× plus de capacité pour seulement +1,10 € vs Pro</span>
          </div>
          <p className="text-[11px] text-slate-200">
            Débloquez les 66 modèles de montage illustrés, les 10 créations exclusives Ultra, les 7 outils intelligents et l’export HD sans filigrane.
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
          <span>Passer à Ultra (16 €)</span>
        </button>
      </div>

      {/* Pricing Cards: Gratuit vs Pro vs Ultra */}
      <div className="flex-1 min-h-0 flex flex-col gap-2.5 lg:overflow-hidden">
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-3 gap-3.5 lg:overflow-hidden">
          {plans.map((p) => {
            const isCurrent = currentPlan === p.id;
            const isFree = p.id === 'free';
            return (
              <div
                key={p.id}
                className={`p-4 rounded-2xl border flex flex-col justify-between relative overflow-hidden ${
                  p.popular
                    ? 'bg-[#151c44] border-[#38bdf8] ring-1 ring-sky-400/40'
                    : isFree
                    ? 'bg-[#0b1024] border-[#1f2957]'
                    : 'bg-[#0f1430] border-[#273678]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold tabular-nums ${
                        isFree ? 'text-slate-400' : 'text-sky-300'
                      }`}
                    >
                      {p.badge}
                    </span>
                    {p.popular && (
                      <div className="px-2 py-0.5 rounded-md bg-[#2563eb] text-[10px] font-black uppercase text-white flex items-center gap-1">
                        <Crown className="w-3 h-3 text-amber-300" />
                        <span>Ultra</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-black text-white">{p.name}</h3>
                    <p className="text-[11px] text-slate-300 leading-snug mt-0.5">{p.desc}</p>
                  </div>

                  <div className="flex items-baseline gap-1 tabular-nums">
                    <span className="text-2xl sm:text-3xl font-black text-white">{p.price}</span>
                    <span className="text-xs text-slate-400">{p.period}</span>
                  </div>

                  <div className="space-y-1.5 pt-2.5 border-t border-[#222c5e]">
                    {p.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2 text-[11px] ${
                          feat.included ? 'text-slate-200' : 'text-slate-500'
                        }`}
                      >
                        {feat.included ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400/70 shrink-0 mt-0.5" />
                        )}
                        <span>{feat.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#222c5e] mt-2.5">
                  {isCurrent ? (
                    <div className="w-full py-2 text-center text-xs font-black text-emerald-400 bg-emerald-950/40 border border-emerald-500/40 rounded-xl">
                      Forfait actif
                    </div>
                  ) : isFree ? (
                    <div className="w-full py-2 text-center text-[11px] font-bold text-slate-400 bg-[#11173b] border border-[#232f6b] rounded-xl">
                      Inclus de base (limité)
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
                      <span>Choisir {p.name} ({p.price})</span>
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
