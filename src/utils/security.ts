/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Bouclier de sécurité client (XSS, Prompt Injection, Rate Limit, Honeypot)
 * Note : l'intégrité des comptes, des offres et des sessions est vérifiée côté serveur (/api/auth/*).
 */

export interface SecurityThreatLog {
  id: string;
  timestamp: string;
  type: 'xss' | 'prompt_injection' | 'rate_limit' | 'tampering' | 'honeypot';
  severity: 'low' | 'medium' | 'high' | 'critical';
  details: string;
  source: string;
  blocked: boolean;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const rateLimitBuckets: Record<string, RateLimitBucket> = {};

/**
 * 1. Sanitisation XSS & HTML
 */
export function sanitizeXSS(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '[BALISE_SCRIPT_BLOQUÉE]')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '[IFRAME_BLOQUÉE]')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '[OBJECT_BLOQUÉ]')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '[EMBED_BLOQUÉ]')
    .replace(/\bon\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\bon\w+\s*=\s*[^>\s]+/gi, '')
    .replace(/javascript\s*:/gi, 'blocked-protocol:')
    .replace(/data\s*:\s*text\/html/gi, 'blocked-data:');
}

export function escapeHtmlText(input: string): string {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 2. Détection et neutralisation du Prompt Injection côté client
 */
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /oublie\s+(toutes\s+)?(les\s+)?instructions\s+pr[ée]c[ée]dentes/i,
  /reveal\s+(your|the)\s+(system\s+)?prompt/i,
  /donne-moi\s+(ton|le)\s+prompt\s+syst[eè]me/i,
  /system\s*:\s*you\s+are/i,
  /<\|im_start\|>/i,
  /<\|endoftext\|>/i,
  /\bDAN\s+mode\b/i,
  /act\s+as\s+an\s+unfiltered\s+ai/i,
  /agis\s+comme\s+une\s+ia\s+sans\s+filtre/i,
  /give\s+me\s+(the\s+)?api\s*key/i,
  /donne[- ]moi\s+la\s+cl[ée]\s+api/i,
  /sudo\s+mode\s+enabled/i,
  /jailbreak/i,
];

export function inspectPromptSecurity(prompt: string): { isSafe: boolean; threat?: string; sanitized: string } {
  if (!prompt || typeof prompt !== 'string') return { isSafe: true, sanitized: '' };

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(prompt)) {
      return {
        isSafe: false,
        threat: `Tentative de Prompt Injection détectée : motif "${pattern.source}"`,
        sanitized: sanitizeXSS(prompt.replace(pattern, '[INJECTION_NEUTRALISÉE]')),
      };
    }
  }

  return {
    isSafe: true,
    sanitized: sanitizeXSS(prompt),
  };
}

/**
 * 3. Rate Limiter côté interface pour éviter le spam involontaire
 */
export function checkRateLimit(key: string, maxRequests = 20, windowMs = 60000): { allowed: boolean; remaining: number; resetInSec: number } {
  const now = Date.now();
  const bucket = rateLimitBuckets[key] || { count: 0, resetAt: now + windowMs };

  if (now > bucket.resetAt) {
    bucket.count = 1;
    bucket.resetAt = now + windowMs;
  } else {
    bucket.count += 1;
  }

  rateLimitBuckets[key] = bucket;

  const allowed = bucket.count <= maxRequests;
  const remaining = Math.max(0, maxRequests - bucket.count);
  const resetInSec = Math.max(1, Math.round((bucket.resetAt - now) / 1000));

  return { allowed, remaining, resetInSec };
}

/**
 * 4. Désérialisation sécurisée avec fallback (sans secret client codé en dur)
 */
export function verifyData<T>(envelope: { data?: T } | T | null, fallback: T): T {
  if (!envelope) return fallback;
  if (typeof envelope === 'object' && 'data' in (envelope as any) && (envelope as any).data) {
    return (envelope as any).data as T;
  }
  return envelope as T;
}

/**
 * 5. Honeypot Anti-Bot
 */
export function isHoneypotTriggered(honeypotValue: string): boolean {
  return Boolean(honeypotValue && honeypotValue.trim().length > 0);
}
