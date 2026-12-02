import { AppLanguage, ChatMessage } from '../types';

export const OPENROUTER_MODEL = 'qwen/qwen3.8-27b:free';
export const GROQ_FALLBACK_MODEL = 'llama-3.3-70b-versatile';

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

export interface ChatEngineParams {
  prompt: string;
  displayName?: string;
  userProfile?: string;
  language?: AppLanguage;
  history?: ChatMessage[];
  modelChoice?: 'rapide' | 'puissant';
}

export interface ChatEngineResult {
  text: string | null;
  provider?: 'openrouter' | 'groq' | 'local';
  modelUsed?: string;
}

const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  fr: 'français',
  en: 'anglais',
  es: 'espagnol',
  de: 'allemand',
  pt: 'portugais',
  it: 'italien',
};

function stripReasoningBlocks(raw: string): string {
  return raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function buildMessages(params: ChatEngineParams) {
  const name = (params.displayName || 'Utilisateur').trim();
  const profile = params.userProfile || 'createur';
  const langLabel = LANGUAGE_LABELS[params.language || 'fr'] || 'français';

  const systemInstruction = `Tu es Andrea, une intelligence stratégique et créative bienveillante.
Tu t'adresses à ${name} (profil : ${profile}) et tu réponds exclusivement en ${langLabel}.
Posture par défaut : explique les concepts avec pédagogie, clarté et profondeur (comme un enseignant attentif), en prose fluide et structurée sans imposer de plan rigide en 3 étapes sauf si on te le demande.
Adapte immédiatement ton style si ${name} te le demande dans la conversation (par exemple des idées de jeu, un ton plus court, ludique ou interactif).`;

  const recentHistory = (params.history || [])
    .slice(-10)
    .filter((m) => m.text && m.text.trim())
    .map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.text,
    }));

  const messages = [{ role: 'system' as const, content: systemInstruction }, ...recentHistory];
  const lastMsg = messages[messages.length - 1];
  if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content !== params.prompt) {
    messages.push({ role: 'user' as const, content: params.prompt });
  }
  return messages;
}

/**
 * Pipeline interne de chat :
 * 1) Proxy serveur /api/andrea/chat (OpenRouter qwen/qwen3.8-27b:free -> fallback Groq llama-3.3-70b-versatile)
 * 2) Repli direct client si variables VITE_* fournies (OpenRouter -> Groq)
 * 3) Retourne null si aucun fournisseur distant actif afin de basculer proprement sur le moteur local
 */
export async function sendOpenRouterChat(params: ChatEngineParams): Promise<ChatEngineResult> {
  const messages = buildMessages(params);

  // 1. Essai via la route serveur /api/andrea/chat
  try {
    const srvRes = await fetch('/api/andrea/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: params.prompt,
        messages,
        profileType: params.userProfile || 'createur',
        callName: params.displayName || 'Utilisateur',
        language: params.language || 'fr',
        modelChoice: params.modelChoice || 'puissant',
      }),
    });

    if (srvRes.ok) {
      const data = await srvRes.json().catch(() => null);
      if (data?.reply && !data.useLocalFallback) {
        return {
          text: stripReasoningBlocks(String(data.reply)),
          provider: data.provider || 'openrouter',
          modelUsed: data.model || OPENROUTER_MODEL,
        };
      }
    }
  } catch {
    // Continue vers tentative directe si configurée
  }

  // 2. Tentative directe OpenRouter (si VITE_OPENROUTER_KEY présent)
  const envOrKey =
    (typeof import.meta !== 'undefined' &&
      ((import.meta.env?.VITE_OPENROUTER_KEY as string) ||
        (import.meta.env?.VITE_OPENROUTER_API_KEY as string))) ||
    '';

  if (envOrKey.trim()) {
    try {
      const response = await fetch(OPENROUTER_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${envOrKey.trim()}`,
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

      if (response.ok) {
        const data = await response.json().catch(() => null);
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && stripReasoningBlocks(content)) {
          return {
            text: stripReasoningBlocks(content),
            provider: 'openrouter',
            modelUsed: OPENROUTER_MODEL,
          };
        }
      }
    } catch {
      // Bascule sur Groq en 2e recours
    }
  }

  // 3. 2e recours : Groq (si VITE_GROQ_API_KEY présent)
  const envGroqKey =
    (typeof import.meta !== 'undefined' && (import.meta.env?.VITE_GROQ_API_KEY as string)) || '';

  if (envGroqKey.trim()) {
    try {
      const groqModel =
        params.modelChoice === 'rapide' ? 'llama-3.1-8b-instant' : GROQ_FALLBACK_MODEL;
      const groqRes = await fetch(GROQ_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${envGroqKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: groqModel,
          messages,
          temperature: params.modelChoice === 'rapide' ? 0.5 : 0.7,
          max_tokens: 2048,
        }),
      });

      if (groqRes.ok) {
        const data = await groqRes.json().catch(() => null);
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && stripReasoningBlocks(content)) {
          return {
            text: stripReasoningBlocks(content),
            provider: 'groq',
            modelUsed: groqModel,
          };
        }
      }
    } catch {
      // Bascule moteur pédagogique local
    }
  }

  return { text: null, provider: 'local' };
}

export async function generateHookWithOpenRouter(prompt: string): Promise<string | null> {
  const res = await sendOpenRouterChat({
    prompt: `Rédige uniquement une phrase d'accroche vidéo courte (max 16 mots), percutante et sans guillemets sur le sujet : ${prompt}`,
    modelChoice: 'rapide',
  });
  return res.text ? res.text.replace(/^["«]|["»]$/g, '').trim() : null;
}
