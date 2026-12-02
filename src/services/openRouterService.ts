import { AppLanguage, ChatMessage } from '../types';

export const OPENROUTER_MODEL = 'qwen/qwen3.8-27b:free';
const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export interface OpenRouterChatParams {
  prompt: string;
  apiKey?: string;
  displayName?: string;
  userProfile?: string;
  language?: AppLanguage;
  history?: ChatMessage[];
  modelChoice?: 'rapide' | 'puissant';
}

export interface OpenRouterChatResult {
  text: string;
  missingKey?: boolean;
  error?: string;
}

export function getStoredOpenRouterKey(override?: string): string {
  if (override && override.trim()) return override.trim();
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('andrea_openrouter_key');
    if (saved && saved.trim()) return saved.trim();
  }
  const envKey = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_OPENROUTER_KEY : '';
  return typeof envKey === 'string' ? envKey.trim() : '';
}

const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  fr: 'français',
  en: 'anglais',
  es: 'espagnol',
  de: 'allemand',
  pt: 'portugais',
  ar: 'arabe',
};

function stripReasoningBlocks(raw: string): string {
  return raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export async function sendOpenRouterChat(params: OpenRouterChatParams): Promise<OpenRouterChatResult> {
  const key = getStoredOpenRouterKey(params.apiKey);
  if (!key) {
    return {
      text: 'Ajoute ta clé',
      missingKey: true,
    };
  }

  const name = (params.displayName || 'Utilisateur').trim();
  const profile = params.userProfile || 'createur';
  const langLabel = LANGUAGE_LABELS[params.language || 'fr'] || 'français';

  const systemInstruction = `Tu es Andrea, une intelligence stratégique et créative bienveillante.
Tu t'adresses à ${name} (profil : ${profile}) et tu réponds en ${langLabel}.
Posture par défaut : explique les concepts avec pédagogie, clarté et profondeur (comme un enseignant attentif), en prose fluide et structurée sans imposer de plan rigide en 3 étapes sauf si on te le demande.
Adapte immédiatement ton style si ${name} te le demande dans la conversation (par exemple des idées de jeu, un ton plus court, ludique ou interactif).`;

  const recentHistory = (params.history || [])
    .slice(-10)
    .filter((m) => m.text && m.text.trim() && m.text !== 'Ajoute ta clé')
    .map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.text,
    }));

  const messages = [
    { role: 'system' as const, content: systemInstruction },
    ...recentHistory,
  ];

  const lastMsg = messages[messages.length - 1];
  if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content !== params.prompt) {
    messages.push({ role: 'user' as const, content: params.prompt });
  }

  try {
    const response = await fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...(typeof window !== 'undefined' ? { 'HTTP-Referer': window.location.origin } : {}),
        'X-Title': 'Andrea Studio',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages,
        temperature: params.modelChoice === 'rapide' ? 0.5 : 0.7,
        max_tokens: 2048,
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const apiErr = data?.error?.message || `Erreur OpenRouter (${response.status})`;
      if (response.status === 401 || response.status === 403) {
        return {
          text: `Clé OPENROUTER_KEY invalide ou expirée (${apiErr}). Vérifie ta clé en haut.`,
          error: apiErr,
        };
      }
      return {
        text: `Impossible de joindre OpenRouter (${OPENROUTER_MODEL}) : ${apiErr}`,
        error: apiErr,
      };
    }

    const rawContent = data?.choices?.[0]?.message?.content;
    const cleanText = typeof rawContent === 'string' ? stripReasoningBlocks(rawContent) : '';

    if (!cleanText) {
      return {
        text: "OpenRouter n'a renvoyé aucune réponse pour le moment. Réessaie dans un instant.",
        error: 'Empty completion',
      };
    }

    return { text: cleanText };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erreur réseau';
    return {
      text: `Erreur de connexion à OpenRouter (${OPENROUTER_MODEL}) : ${msg}`,
      error: msg,
    };
  }
}

export async function generateHookWithOpenRouter(
  prompt: string,
  apiKey?: string
): Promise<string | null> {
  const key = getStoredOpenRouterKey(apiKey);
  if (!key) return null;

  try {
    const res = await fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...(typeof window !== 'undefined' ? { 'HTTP-Referer': window.location.origin } : {}),
        'X-Title': 'Andrea Studio',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          {
            role: 'system',
            content:
              "Tu rédiges uniquement une phrase d'accroche vidéo courte (max 18 mots), percutante et en français, sans guillemets.",
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.75,
        max_tokens: 80,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    const cleaned = typeof content === 'string' ? stripReasoningBlocks(content) : '';
    return cleaned || null;
  } catch {
    return null;
  }
}
