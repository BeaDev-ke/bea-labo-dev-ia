import { AppLanguage, ChatMessage } from '../types';
import { TokenQuotaStatus } from './authClient';
import { isLocalEngineReady, runLocalAiChat } from './localAiEngine';

export interface ChatEngineParams {
  prompt: string;
  displayName?: string;
  userProfile?: string;
  language?: AppLanguage;
  history?: ChatMessage[];
  modelChoice?: 'rapide' | 'puissant';
  smartReflection?: boolean;
  behavioralMode?: 'auto' | 'always' | 'off';
}

export interface ChatEngineResult {
  text: string | null;
  provider?: 'andrea-core' | 'local';
  quotaExceeded?: boolean;
  quotaError?: string;
  tokenQuota?: TokenQuotaStatus;
}

/**
 * Moteur de dialogue 100% local dans le navigateur (indépendant de tout service API tiers).
 */
export async function sendOpenRouterChat(params: ChatEngineParams): Promise<ChatEngineResult> {
  try {
    if (isLocalEngineReady()) {
      const localReply = await runLocalAiChat({
        prompt: params.prompt,
        displayName: params.displayName,
        userProfile: params.userProfile,
        language: params.language,
        history: params.history,
        smartReflection: params.smartReflection,
        behavioralMode: params.behavioralMode,
      });
      if (localReply) {
        return { text: localReply, provider: 'local' };
      }
    }
  } catch {
    // Repli silencieux sur le moteur intégré léger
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
