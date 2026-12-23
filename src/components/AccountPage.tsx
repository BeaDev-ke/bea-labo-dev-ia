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
  quotaPeriod?: 'week' | 'day';
  quotaPeriodLabel?: string;
  quotaResetAt?: number;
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

function formatQuotaResetLabel(period: 'week' | 'day', resetAt?: number): string {
  if (resetAt && Number.isFinite(resetAt)) {
    try {
      const formatted = new Intl.DateTimeFormat('fr-FR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }).format(new Date(resetAt));
      return period === 'day'
        ? `Renouvellement quotidien · prochain le ${formatted}`
        : `Renouvellement hebdomadaire · prochain lundi (${formatted})`;
    } catch {
      // Fallback below
    }
  }
  return period === 'day' ? 'Renouvellement chaque jour à 00h UTC' : 'Renouvellement chaque lundi';
}

export const AccountPage: React.FC<AccountPageProps> = ({
  currentPlan,
  chatUsed,
  chatLimit,
  quotaPeriod,
  quotaPeriodLabel,
  quotaResetAt,
}) => {
  const [processingPlan, setProcessingPlan] = useState<PlanType | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const effectivePeriod: 'week' | 'day' =
    quotaPeriod || (currentPlan === 'abo' ? 'day' : 'week');
  const effectiveLimit =
    chatLimit > 0
      ? chatLimit
      : currentPlan === 'abo'
      ? 10000
      : currentPlan === 'pro' || currentPlan === 'bea'
      ? 12000
      : 1500;
  const effectiveUsed = Math.max(0, chatUsed || 0);
  const remainingTokens = Math.max(0, effectiveLimit - effectiveUsed);
  const usagePercent = Math.min(100, Math.round((effectiveUsed / Math.max(1, effectiveLimit)) * 100));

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
      badge: '1 500 tokens IA / semaine',
      desc: 'Idéal pour tester Andrea avant de débloquer les modèles Pro et Ultra.',
      features: [
        { label: 'Quota découverte limité (1 500 tokens IA / semaine)', included: true },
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
      badge: '12 000 tokens IA / semaine',
      desc: 'Un quota hebdomadaire solide, les 56 modèles Pro sans filigrane et création visuelle IA.',
      features: [
        { label: '12 000 tokens IA / semaine (renouvelé chaque lundi)', included: true },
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
      badge: '10 000 tokens IA / jour',
      desc: 'Pour +1,10 € : recharge quotidienne de 10 000 tokens/jour, 66 modèles et tous les outils.',
      features: [
        { label: '10 000 tokens IA / jour (renouvelé chaque jour · ~300k/mois)', included: true },
        { label: 'Tous les 66 modèles dont 10 exclusifs Ultra (3D Parallax, Match Cut...)', included: true },
        { label: 'Tous les 7 outils intelligents + routines illimitées', included: true },
        { label: 'Détecteur de silences, Audit Accessibilité & Sync Cloud/Drive', included: true },
        { label: 'Analyse vidéo & musique prioritaire + export HD', included: true },
      ],
    },
  ];

  const activePlanLabel =
    currentPlan === 'abo'
      ? 'Offre Ultra · Par jour'
      : currentPlan === 'pro' || currentPlan === 'bea'
      ? 'Offre Pro · Par semaine'
      : 'Offre Gratuite · Par semaine';

  return (
    <div className="h-full flex flex-col justify-between gap-2.5 max-w-6xl mx-auto overflow-y-auto lg:overflow-hidden overflow-x-hidden">
      {/* Compact Header */}
      <div className="shrink-0 text-center space-y-1 pt-0.5">
        <h1 className="text-xl sm:text-3xl font-black text-[var(--andrea-text)] tracking-tight">
          Choisissez la puissance adaptée à{' '}
          <span className="text-[var(--andrea-accent)]">
            votre rythme de création
          </span>
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-xs text-[var(--andrea-text-sec)]">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
            <span>Activation immédiate</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
            <span>Paiement sécurisé Stripe</span>
          </div>
        </div>
      </div>

      {checkoutError && (
        <div className="shrink-0 rounded-xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-accent-soft)] px-4 py-2 text-xs text-[var(--andrea-text)] text-center">
          {checkoutError}
        </div>
      )}

      {/* Active Quota Live Bar */}
      <div className="shrink-0 px-3.5 py-2.5 rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[var(--andrea-text)]">
            <span>{activePlanLabel}</span>
            <span className="text-[11px] font-mono font-bold text-[var(--andrea-accent)] tabular-nums">
              {effectiveUsed.toLocaleString('fr-FR')} / {effectiveLimit.toLocaleString('fr-FR')} tokens utilisés
            </span>
          </div>
          <p className="text-[11px] text-[var(--andrea-text-sec)]">
            {quotaPeriodLabel || formatQuotaResetLabel(effectivePeriod, quotaResetAt)} ·{' '}
            <span className="text-[var(--andrea-text)] font-semibold tabular-nums">
              {remainingTokens.toLocaleString('fr-FR')} restants
            </span>
          </p>
        </div>

        <div className="w-full sm:w-56 shrink-0 space-y-1">
          <div className="h-2 w-full rounded-full bg-[var(--andrea-surface-soft)] overflow-hidden border border-[var(--andrea-border)]">
            <div
              className={`h-full transition-all duration-300 ${
                usagePercent >= 90
                  ? 'bg-[var(--andrea-text)]'
                  : usagePercent >= 70
                  ? 'bg-[var(--andrea-accent)]'
                  : 'bg-[var(--andrea-accent)]'
              }`}
              style={{ width: `${usagePercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-[var(--andrea-text-sec)] font-mono tabular-nums">
            <span>{usagePercent}% consommé</span>
            <span>{effectivePeriod === 'day' ? 'Cycle : Jour' : 'Cycle : Semaine'}</span>
          </div>
        </div>
      </div>

      {/* Banner Recommendation */}
      <div className="shrink-0 p-3 sm:p-3.5 rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border-strong)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-[var(--andrea-text)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
            <span>Offre Ultra à 16,00 €/mois · 10 000 tokens renouvelés chaque jour pour +1,10 € vs Pro (par semaine)</span>
          </div>
          <p className="text-[11px] text-[var(--andrea-text-sec)]">
            Débloquez les 66 modèles de montage illustrés, les 10 créations exclusives Ultra, les 7 outils intelligents et l’export HD sans filigrane.
          </p>
        </div>

        <button
          type="button"
          disabled={processingPlan !== null}
          onClick={() => void handleSelectPlan('abo')}
          className="px-4 py-2 andrea-cta disabled:opacity-50 text-xs rounded-xl cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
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
                className={`p-3.5 rounded-2xl border flex flex-col justify-between relative overflow-hidden shadow-sm ${
                  p.popular
                    ? 'bg-[var(--andrea-surface)] border-[var(--andrea-accent)] ring-1 ring-[var(--andrea-accent)]'
                    : isFree
                    ? 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)]'
                    : 'bg-[var(--andrea-surface)] border-[var(--andrea-border-strong)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold tabular-nums ${
                        isFree ? 'text-[var(--andrea-text-sec)]' : 'text-[var(--andrea-accent)]'
                      }`}
                    >
                      {p.badge}
                    </span>
                    {p.popular && (
                      <div className="px-2 py-0.5 rounded-md andrea-cta text-[10px] font-black uppercase flex items-center gap-1">
                        <Crown className="w-3 h-3" />
                        <span>Ultra</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-black text-[var(--andrea-text)]">{p.name}</h3>
                    <p className="text-[11px] text-[var(--andrea-text-sec)] leading-snug mt-0.5">{p.desc}</p>
                  </div>

                  <div className="flex items-baseline gap-1 tabular-nums">
                    <span className="text-2xl sm:text-3xl font-black text-[var(--andrea-text)]">{p.price}</span>
                    <span className="text-xs text-[var(--andrea-text-sec)]">{p.period}</span>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[var(--andrea-border)]">
                    {p.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2 text-[11px] ${
                          feat.included ? 'text-[var(--andrea-text)]' : 'text-[var(--andrea-text-sec)] opacity-70'
                        }`}
                      >
                        {feat.included ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-[var(--andrea-text-sec)] opacity-60 shrink-0 mt-0.5" />
                        )}
                        <span>{feat.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[var(--andrea-border)] mt-2">
                  {isCurrent ? (
                    <div className="w-full py-2 text-center text-xs font-black text-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] rounded-xl">
                      Forfait actif
                    </div>
                  ) : isFree ? (
                    <div className="w-full py-2 text-center text-[11px] font-bold text-[var(--andrea-text-sec)] bg-[var(--andrea-surface)] border border-[var(--andrea-border)] rounded-xl">
                      Inclus de base (limité)
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={processingPlan !== null}
                      onClick={() => void handleSelectPlan(p.id)}
                      className={`w-full py-2 text-xs font-black rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                        p.popular
                          ? 'andrea-cta'
                          : 'bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-accent)] text-[var(--andrea-text)]'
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
