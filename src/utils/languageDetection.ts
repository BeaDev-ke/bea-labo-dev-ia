import { AppLanguage } from '../types';

export const SUPPORTED_APP_LANGUAGES: AppLanguage[] = ['fr', 'en', 'es', 'de', 'pt', 'it'];

const TIMEZONE_TO_LANGUAGE: Array<{ match: string[]; lang: AppLanguage }> = [
  {
    lang: 'fr',
    match: [
      'Europe/Paris',
      'Europe/Brussels',
      'Europe/Luxembourg',
      'Europe/Monaco',
      'America/Montreal',
      'Africa/Abidjan',
      'Africa/Dakar',
      'Africa/Casablanca',
      'Africa/Tunis',
      'Africa/Algiers',
      'Africa/Douala',
      'Africa/Kinshasa',
      'Africa/Libreville',
      'Africa/Bamako',
      'Africa/Lome',
      'Indian/Reunion',
      'America/Martinique',
      'America/Guadeloupe',
    ],
  },
  {
    lang: 'es',
    match: [
      'Europe/Madrid',
      'Atlantic/Canary',
      'America/Mexico_City',
      'America/Monterrey',
      'America/Bogota',
      'America/Lima',
      'America/Santiago',
      'America/Buenos_Aires',
      'America/Argentina/',
      'America/Caracas',
      'America/Havana',
      'America/Santo_Domingo',
    ],
  },
  {
    lang: 'de',
    match: ['Europe/Berlin', 'Europe/Vienna', 'Europe/Zurich', 'Europe/Vaduz'],
  },
  {
    lang: 'pt',
    match: [
      'Europe/Lisbon',
      'Atlantic/Azores',
      'America/Sao_Paulo',
      'America/Fortaleza',
      'America/Recife',
      'America/Bahia',
      'America/Manaus',
      'Africa/Luanda',
      'Africa/Maputo',
    ],
  },
  {
    lang: 'it',
    match: ['Europe/Rome', 'Europe/San_Marino', 'Europe/Vatican'],
  },
  {
    lang: 'en',
    match: [
      'Europe/London',
      'Europe/Dublin',
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'America/Phoenix',
      'America/Toronto',
      'America/Vancouver',
      'Australia/',
      'Pacific/Auckland',
    ],
  },
];

const COUNTRY_CODE_TO_LANGUAGE: Record<string, AppLanguage> = {
  FR: 'fr',
  BE: 'fr',
  MC: 'fr',
  LU: 'fr',
  SN: 'fr',
  CI: 'fr',
  CM: 'fr',
  MA: 'fr',
  TN: 'fr',
  DZ: 'fr',
  ES: 'es',
  MX: 'es',
  AR: 'es',
  CO: 'es',
  CL: 'es',
  PE: 'es',
  VE: 'es',
  DE: 'de',
  AT: 'de',
  PT: 'pt',
  BR: 'pt',
  AO: 'pt',
  IT: 'it',
  SM: 'it',
  US: 'en',
  GB: 'en',
  UK: 'en',
  AU: 'en',
  NZ: 'en',
  IE: 'en',
};

export function isSupportedAppLanguage(code: string | null | undefined): code is AppLanguage {
  return Boolean(code && SUPPORTED_APP_LANGUAGES.includes(code as AppLanguage));
}

/**
 * Langue par défaut à l'arrivée sur le site :
 * - Utilise 'en' (anglais) par défaut, SAUF si le navigateur / pays détecté correspond
 *   à l'une des 6 langues parlées par Andrea (fr, en, es, de, pt, it).
 */
export function detectDefaultLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';

  const saved = localStorage.getItem('andrea_language');
  if (isSupportedAppLanguage(saved)) {
    return saved;
  }

  // 1. Vérifier la langue principale du navigateur (ex: "fr-FR", "es-ES", "ja-JP")
  const navLangs: string[] = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : navigator.language
    ? [navigator.language]
    : [];

  if (navLangs.length > 0) {
    const primary = navLangs[0].toLowerCase();
    const [base, region] = primary.split(/[-_]/);
    if (isSupportedAppLanguage(base)) {
      return base;
    }
    if (region) {
      const mapped = COUNTRY_CODE_TO_LANGUAGE[region.toUpperCase()];
      if (mapped) return mapped;
    }
  }

  // 2. Vérifier le fuseau horaire pour identifier le pays si la langue navigateur est neutre ou absente
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz) {
      for (const entry of TIMEZONE_TO_LANGUAGE) {
        if (entry.match.some((prefix) => tz === prefix || tz.startsWith(prefix))) {
          return entry.lang;
        }
      }
    }
  } catch {
    // Ignore Intl errors
  }

  // 3. Repli strict sur l'anglais pour tous les autres pays/langues
  return 'en';
}
