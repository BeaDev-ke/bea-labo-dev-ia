import { AppLanguage, ChatMessage } from '../types';
import { getAuthHeaders } from './authClient';

export const OPENROUTER_MODEL = 'qwen/qwen3.8-27b:free';
export const GROQ_FALLBACK_HIERARCHY = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'qwen/qwen3-32b',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'llama-3.3-70b-versatile',
  'openai/gpt-oss-20b',
  'llama-3.1-8b-instant',
] as const;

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
  const recentHistory = (params.history || [])
    .slice(-10)
    .filter((m) => m.text && m.text.trim())
    .map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.text,
    }));

  const messages = [...recentHistory];
  const lastMsg = messages[messages.length - 1];
  if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content !== params.prompt) {
    messages.push({ role: 'user' as const, content: params.prompt });
  }
  return messages;
}

/**
 * Pipeline interne sécurisé côté serveur (/api/andrea/chat) :
 * 1) OpenRouter qwen/qwen3.8-27b:free
 * 2) Groq en repli selon hiérarchie décroissante (qwen3-32b -> gpt-oss-120b -> llama-4-maverick -> llama-3.3-70b -> llama-3.1-8b)
 * 3) Moteur pédagogique local si aucun fournisseur distant configuré
 */
export async function sendOpenRouterChat(params: ChatEngineParams): Promise<ChatEngineResult> {
  const messages = buildMessages(params);
  const langLabel = LANGUAGE_LABELS[params.language || 'fr'] || 'français';

  try {
    const srvRes = await fetch('/api/andrea/chat', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        message: params.prompt,
        messages,
        profileType: params.userProfile || 'createur',
        callName: params.displayName || 'Utilisateur',
        language: params.language || 'fr',
        languageLabel: langLabel,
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
    // Bascule sur le moteur local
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
