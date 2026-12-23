import { AppLanguage, PlanType } from '../types';

export interface TokenQuotaStatus {
  used: number;
  limit: number;
  remaining: number;
  period: 'week' | 'day';
  periodLabel: string;
  windowKey: string;
  resetAt: number;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  plan: PlanType;
  role: 'user' | 'admin';
  emailVerified: boolean;
  prefs?: {
    displayName?: string;
    style?: 'Direct' | 'Doux' | 'Détaillé' | 'Expert comportemental';
    profileType?: string;
    customProfile?: string;
    focusDomain?: string;
    customFocusDomain?: string;
    mainObstacle?: string;
    bestMoment?: string;
    sessionDuration?: string;
    voiceEnabled?: boolean;
    gender?: 'masculin' | 'feminin' | '';
    objective?: string;
    language?: AppLanguage;
    schoolCountry?: string;
    studyLevel?: string;
  };
  tokenQuota?: TokenQuotaStatus;
  createdAt?: number;
}

export function notifyTokenQuotaUpdated(quota?: TokenQuotaStatus | null) {
  if (typeof window === 'undefined' || !quota) return;
  window.dispatchEvent(new CustomEvent<TokenQuotaStatus>('andrea-token-quota-updated', { detail: quota }));
}

// Strict in-memory token storage only (never persisted to localStorage / sessionStorage)
let inMemoryAuthToken = '';

export function setAuthToken(token: string) {
  inMemoryAuthToken = token || '';
}

export function clearAuthToken() {
  inMemoryAuthToken = '';
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    ...(extra || {}),
  };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

export async function apiRegister(payload: {
  email: string;
  password: string;
  displayName?: string;
  profileType?: string;
  customProfile?: string;
  focusDomain?: string;
  customFocusDomain?: string;
  mainObstacle?: string;
  bestMoment?: string;
  sessionDuration?: string;
  voiceEnabled?: boolean;
  gender?: 'masculin' | 'feminin' | '';
  objective?: string;
  style?: string;
  language?: AppLanguage;
}): Promise<{ ok: boolean; user?: AuthSessionUser; error?: string }> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data?.error || 'Impossible de créer le compte.' };
    }
    if (data?.token) setAuthToken(String(data.token));
    notifyTokenQuotaUpdated(data?.user?.tokenQuota);
    return { ok: true, user: data?.user };
  } catch {
    return { ok: false, error: 'Serveur d’authentification inaccessible.' };
  }
}

export async function apiLogin(payload: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; user?: AuthSessionUser; error?: string; status?: number }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: data?.error || 'Identifiants incorrects.',
      };
    }
    if (data?.token) setAuthToken(String(data.token));
    notifyTokenQuotaUpdated(data?.user?.tokenQuota);
    return { ok: true, user: data?.user };
  } catch {
    return { ok: false, error: 'Serveur d’authentification inaccessible.' };
  }
}

export async function apiFetchMe(): Promise<{ ok: boolean; user?: AuthSessionUser }> {
  try {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { ok: false };
    const data = await res.json().catch(() => ({}));
    if (!data?.user) return { ok: false };
    notifyTokenQuotaUpdated(data.user.tokenQuota);
    return { ok: true, user: data.user };
  } catch {
    return { ok: false };
  }
}

export async function apiFetchTokenQuota(): Promise<{ ok: boolean; quota?: TokenQuotaStatus }> {
  try {
    const res = await fetch('/api/account/quota', {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { ok: false };
    const data = await res.json().catch(() => ({}));
    if (!data?.quota) return { ok: false };
    notifyTokenQuotaUpdated(data.quota);
    return { ok: true, quota: data.quota };
  } catch {
    return { ok: false };
  }
}

export async function apiFetchBootstrapStatus(): Promise<{ hasUsers: boolean; adminClaimed: boolean }> {
  try {
    const res = await fetch('/api/auth/bootstrap-status', {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return { hasUsers: true, adminClaimed: true };
    const data = await res.json().catch(() => ({}));
    return {
      hasUsers: Boolean(data?.hasUsers),
      adminClaimed: Boolean(data?.adminClaimed),
    };
  } catch {
    return { hasUsers: true, adminClaimed: true };
  }
}

export async function apiUpdateProfile(prefs: Record<string, unknown>): Promise<{
  ok: boolean;
  user?: AuthSessionUser;
  error?: string;
}> {
  try {
    const res = await fetch('/api/auth/profile', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ prefs }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data?.error || 'Mise à jour refusée.' };
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: 'Erreur réseau lors de la mise à jour du profil.' };
  }
}

export async function apiLogout(): Promise<void> {
  clearAuthToken();
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
    });
  } catch {
    // ignore network failure on logout
  }
}

export async function apiChangePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data?.error || 'Impossible de modifier le mot de passe.' };
    }
    if (data?.token) setAuthToken(String(data.token));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Serveur d’authentification inaccessible.' };
  }
}

export async function apiCreateCheckout(
  planId: 'bea' | 'pro' | 'abo'
): Promise<{ ok: boolean; checkoutUrl?: string; error?: string }> {
  try {
    const res = await fetch('/api/stripe/checkout-session', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ planId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error || 'Le paiement sécurisé Stripe est indisponible pour le moment.',
      };
    }
    return { ok: true, checkoutUrl: data?.checkoutUrl };
  } catch {
    return { ok: false, error: 'Impossible de joindre le serveur de paiement.' };
  }
}
