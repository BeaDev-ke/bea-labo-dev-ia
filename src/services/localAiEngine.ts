// ============================================================================
// ANDREA — Moteur IA local téléchargeable (React/Vite)
// 100% indépendant de Groq et Hugging Face, zéro API key requise.
// ============================================================================

import { AppLanguage, ChatMessage } from '../types';
import { ANTI_AI_STYLE_RULES_FR, humanizeText } from './textHumanizer';

export interface LocalAIProgress {
  pct: number;
  message: string;
}

// Identifiants internes (jamais affichés dans l'interface utilisateur)
const LOCAL_WEBGPU_MODELS = [
  'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',
  'Llama-3.2-1B-Instruct-q4f32_1-MLC',
];

let cachedEngine: any = null;
let loadingPromise: Promise<any> | null = null;

export function isWebGpuSupported(): boolean {
  return typeof navigator !== 'undefined' && Boolean((navigator as any).gpu);
}

export function isLocalEngineReady(): boolean {
  return Boolean(cachedEngine);
}

function sanitizeOutput(raw: string): string {
  return String(raw || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(
      /\b(groq|hugging\s*face|huggingface|openrouter|cloudflare|qwen[\w.-]*|llama[\w.-]*|deepseek[\w.-]*|mistral[\w.-]*|gpt[\w.-]*|openai|gemini|claude|z-image[\w.-]*|flux[\w.-]*|sdxl[\w.-]*|smollm[\w.-]*)\b/gi,
      'Andrea'
    )
    .trim();
}

export async function loadLocalAiEngine(
  onProgress?: (progress: LocalAIProgress) => void
): Promise<any | null> {
  if (cachedEngine) return cachedEngine;
  if (loadingPromise) return loadingPromise;
  if (!isWebGpuSupported()) return null;

  loadingPromise = (async () => {
    try {
      onProgress?.({ pct: 5, message: 'Préparation du moteur local Andrea…' });
      const cdnUrl = 'https://esm.run/@mlc-ai/web-llm';
      const webllm = await import(/* @vite-ignore */ cdnUrl);

      for (const modelId of LOCAL_WEBGPU_MODELS) {
        try {
          const instance = await webllm.CreateMLCEngine(modelId, {
            initProgressCallback: (report: any) => {
              const pct = typeof report?.progress === 'number' ? Math.round(report.progress * 100) : 15;
              const message =
                pct < 20
                  ? 'Initialisation du moteur local…'
                  : pct < 88
                  ? `Téléchargement du moteur local… ${pct}%`
                  : 'Activation sur votre appareil…';
              onProgress?.({ pct: Math.max(0, Math.min(100, pct)), message });
            },
          });
          cachedEngine = instance;
          onProgress?.({ pct: 100, message: 'Moteur local Andrea prêt.' });
          return cachedEngine;
        } catch {
          continue;
        }
      }
    } catch {
      // Bascule silencieuse vers le moteur intégré léger
    } finally {
      loadingPromise = null;
    }
    return null;
  })();

  return loadingPromise;
}

export async function runLocalAiChat(params: {
  prompt: string;
  displayName?: string;
  userProfile?: string;
  language?: AppLanguage;
  history?: ChatMessage[];
  smartReflection?: boolean;
  behavioralMode?: 'auto' | 'always' | 'off';
  onProgress?: (progress: LocalAIProgress) => void;
}): Promise<string | null> {
  const engine = cachedEngine || (await loadLocalAiEngine(params.onProgress));
  if (!engine) return null;

  const lang = params.language || 'fr';
  const name = (params.displayName || '').trim();
  const profile = params.userProfile || 'createur';
  const reflectionOn = params.smartReflection !== false;
  const behavioralMode = params.behavioralMode || 'auto';

  const systemContent = [
    'Tu es Andrea, intelligence comportementale, stratégique et créative fonctionnant localement sur l’appareil de l’utilisateur.',
    `Réponds dans la langue "${lang}" avec un vocabulaire idiomatique et naturel (jamais de traduction littérale).`,
    name ? `Adresse-toi naturellement à "${name}".` : '',
    `Contexte utilisateur : ${profile}.`,
    'Ne reprends jamais la requête de la personne entre guillemets.',
    reflectionOn
      ? 'ÉTAPE DE RÉFLEXION SILENCIEUSE : avant de répondre, détermine l’intention exacte (création vidéo/visuelle, montage, code, information simple, ou vrai blocage/habitude).'
      : '',
    behavioralMode === 'off'
      ? 'N’utilise aucune méthode psychologique ni biais cognitif : réponds de façon purement directe, créative ou pratique.'
      : behavioralMode === 'always'
      ? 'Quand cela enrichit la réponse, appuie-toi sur UN seul biais cognitif ou méthode prouvée expliqué naturellement (sans jamais en empiler).'
      : 'RÈGLE STRICTE : si la demande porte sur la création d’une vidéo, d’une image, d’un montage, de code ou d’une info factuelle, exécute directement la demande SANS mentionner de méthode psychologique ni de biais cognitif. N’utilise UN seul levier comportemental que si la personne exprime réellement un blocage, un manque de motivation, de la procrastination ou une difficulté à tenir une habitude.',
    'Ne suis aucun schéma figé : adapte-toi librement pour répondre au mieux.',
    'Ne mentionne jamais de nom technique de modèle ni de fournisseur tiers.',
    ANTI_AI_STYLE_RULES_FR,
  ]
    .filter(Boolean)
    .join('\n');

  const recent = (params.history || [])
    .slice(-8)
    .filter((m) => m.text && m.text.trim())
    .map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text.slice(0, 2000),
    }));

  try {
    const completion = await engine.chat.completions.create({
      messages: [
        { role: 'system', content: systemContent },
        ...recent,
        { role: 'user', content: params.prompt.slice(0, 3000) },
      ],
      temperature: 0.68,
      max_tokens: 700,
    });
    const raw = completion?.choices?.[0]?.message?.content || '';
    const clean = humanizeText(sanitizeOutput(raw), lang);
    return clean || null;
  } catch {
    return null;
  }
}
