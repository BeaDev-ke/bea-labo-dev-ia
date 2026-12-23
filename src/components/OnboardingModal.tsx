import React, { useState, useEffect } from 'react';
import { Sparkles, User, Mail, Check, Target, Lock } from 'lucide-react';
import { UserPreferences, PlanType } from '../types';
import { apiChangePassword } from '../services/authClient';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEmail: string;
  preferences: UserPreferences;
  currentPlan: PlanType;
  onSave: (email: string, prefs: UserPreferences, plan: PlanType) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onClose,
  currentEmail,
  preferences,
  currentPlan,
  onSave,
}) => {
  const [email, setEmail] = useState(currentEmail || '');
  const cleanInitialName =
    preferences.displayName && preferences.displayName !== 'Utilisateur' && preferences.displayName !== 'Member'
      ? preferences.displayName
      : '';
  const [displayName, setDisplayName] = useState(cleanInitialName);
  const [profile, setProfile] = useState(preferences.profile || 'createur');
  const [tone, setTone] = useState(preferences.tone || 'expert');
  const [objective, setObjective] = useState(
    preferences.objective || 'Progresser et avancer concrètement chaque jour'
  );
  const [plan, setPlan] = useState<PlanType>(currentPlan || 'free');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passStatus, setPassStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isUpdatingPass, setIsUpdatingPass] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEmail(currentEmail || '');
      setDisplayName(
        preferences.displayName && preferences.displayName !== 'Utilisateur' && preferences.displayName !== 'Member'
          ? preferences.displayName
          : ''
      );
      setProfile(preferences.profile || 'createur');
      setTone(preferences.tone || 'expert');
      setObjective(preferences.objective || 'Progresser et avancer concrètement chaque jour');
      setPlan(currentPlan || 'free');
      setCurrentPassword('');
      setNewPassword('');
      setPassStatus(null);
    }
  }, [isOpen, currentEmail, preferences, currentPlan]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenName = displayName.trim();
    if (!chosenName) return;
    onSave(
      (email || currentEmail).trim().toLowerCase(),
      {
        ...preferences,
        displayName: chosenName,
        profile,
        tone,
        objective: objective.trim() || 'Progresser et avancer concrètement chaque jour',
      },
      plan
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full max-w-xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="p-4 bg-[var(--andrea-surface-soft)] border-b border-[var(--andrea-border)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[var(--andrea-accent)]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[var(--andrea-text)]">Connexion &amp; Personnalisation</h3>
              <p className="text-[11px] text-[var(--andrea-accent)]">
                {displayName.trim()
                  ? `Andrea s'adressera à vous sous le nom « ${displayName.trim()} »`
                  : 'Adaptez Andrea à votre profil et choisissez votre nom'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] text-sm font-bold p-1 cursor-pointer">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                <span>Adresse Email :</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre@email.com"
                className="andrea-input w-full px-3 py-2 rounded-xl font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                <span>Nom choisi (Prénom ou Pseudo) :</span>
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Votre prénom ou nom choisi"
                className="andrea-input w-full px-3 py-2 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[var(--andrea-text)]">Rôle principal :</label>
              <select
                value={profile}
                onChange={(e) => setProfile(e.target.value)}
                className="andrea-input w-full px-3 py-2 rounded-xl cursor-pointer"
              >
                <option value="createur">Créateur de contenu</option>
                <option value="independant">Indépendant &amp; Freelance</option>
                <option value="entreprise">Dirigeant &amp; Entreprise</option>
                <option value="etudiant">Étudiant</option>
                <option value="salarie">Salarié &amp; Manager</option>
                <option value="recherche_emploi">En recherche d&apos;emploi</option>
                <option value="parent">Parent</option>
                <option value="enseignant">Enseignant</option>
                <option value="autre">Autre projet</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[var(--andrea-text)]">Style de réponse :</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="andrea-input w-full px-3 py-2 rounded-xl cursor-pointer"
              >
                <option value="expert">Pédagogique &amp; Détaillé</option>
                <option value="bienveillant">Bienveillant &amp; Ludique</option>
                <option value="direct">Direct &amp; Stratégique</option>
                <option value="challengeur">Challengeur &amp; Socratique</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
              <span>Objectif prioritaire :</span>
            </label>
            <input
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="andrea-input w-full px-3 py-2 rounded-xl"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-[var(--andrea-text)]">Formule active :</label>
            <div className="px-3 py-2 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text)] font-bold flex items-center justify-between">
              <span>
                {plan === 'abo'
                  ? 'Andrea Ultra'
                  : plan === 'pro'
                  ? 'Andrea Pro'
                  : plan === 'bea'
                  ? 'Andrea Essentiel'
                  : 'Gratuit (Découverte)'}
              </span>
              <span className="text-[10px] text-[var(--andrea-accent)] font-normal">Vérifié par le serveur</span>
            </div>
          </div>

          {Boolean(currentEmail) && (
            <div className="pt-2 border-t border-[var(--andrea-border)] space-y-2">
              <div className="font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                <span>Mettre à jour votre mot de passe</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="password"
                  autoComplete="new-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Mot de passe actuel"
                  className="andrea-input px-3 py-1.5 rounded-xl"
                />
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nouveau mot de passe (6+ car.)"
                  className="andrea-input px-3 py-1.5 rounded-xl"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                {passStatus ? (
                  <span className={`text-[11px] font-semibold ${passStatus.ok ? 'text-[var(--andrea-accent)]' : 'text-[var(--andrea-text)] underline'}`}>
                    {passStatus.msg}
                  </span>
                ) : (
                  <span className="text-[11px] text-[var(--andrea-text-sec)]">Hachage sécurisé côté serveur</span>
                )}
                <button
                  type="button"
                  disabled={isUpdatingPass || !currentPassword || newPassword.length < 6}
                  onClick={async () => {
                    setIsUpdatingPass(true);
                    setPassStatus(null);
                    const r = await apiChangePassword(currentPassword, newPassword);
                    setIsUpdatingPass(false);
                    if (r.ok) {
                      setCurrentPassword('');
                      setNewPassword('');
                      setPassStatus({ ok: true, msg: 'Mot de passe mis à jour avec succès.' });
                    } else {
                      setPassStatus({ ok: false, msg: r.error || 'Échec de la mise à jour.' });
                    }
                  }}
                  className="px-3 py-1 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] disabled:opacity-40 text-[var(--andrea-accent)] font-bold cursor-pointer"
                >
                  Mettre à jour
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--andrea-border)] flex items-center justify-between">
            <button type="button" onClick={onClose} className="px-4 py-1.5 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer font-semibold">
              Annuler
            </button>
            <button
              type="submit"
              className="andrea-cta px-5 py-2 font-extrabold rounded-xl cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Enregistrer</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
