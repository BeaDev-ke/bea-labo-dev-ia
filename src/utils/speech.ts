/**
 * Moteur Vocal Multilingue Haute Fidélité & Mode Mains-Libres pour Andrea
 * - File de lecture découpée par phrases pour une prosodie continue et naturelle
 * - Effets sonores discrets Web Audio lors de l'activation micro / réponse prête
 * - Écoute mains-libres continue avec mot-clé ("Andrea" / "Hey Andrea") + dictée naturelle
 * - Classement prioritaire des voix neuronales et haute définition du navigateur
 */

export type SupportedLanguageCode =
  | 'fr'
  | 'en'
  | 'es'
  | 'de'
  | 'pt'
  | 'it'
  | 'nl'
  | 'ar'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'ru'
  | 'hi'
  | 'tr'
  | 'pl';

const VOICE_CODE_BY_LANG: Record<SupportedLanguageCode, string> = {
  fr: 'fr-FR',
  en: 'en-US',
  es: 'es-ES',
  de: 'de-DE',
  pt: 'pt-BR',
  it: 'it-IT',
  nl: 'nl-NL',
  ar: 'ar-SA',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ru: 'ru-RU',
  hi: 'hi-IN',
  tr: 'tr-TR',
  pl: 'pl-PL',
};

export interface VoiceOption {
  name: string;
  lang: string;
}

export type VoiceGender = 'feminine' | 'masculine';

class AndreaVoiceAssistantEngine {
  private synth: SpeechSynthesis | null = null;
  private isSpeakingState = false;
  private listeners: ((speaking: boolean) => void)[] = [];
  private selectedGender: VoiceGender = 'feminine';
  private currentLanguage: SupportedLanguageCode = 'fr';
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private speechQueue: string[] = [];
  private queueGenerationId = 0;
  private activeAudio: HTMLAudioElement | null = null;
  private activeAbortController: AbortController | null = null;
  private audioCache = new Map<string, string>();

  // Hands-free wake-word recognition state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private activeRecognition: any = null;
  private wakeWordEnabled = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      try {
        const savedGender = localStorage.getItem('andrea_voice_gender');
        if (savedGender === 'masculine' || savedGender === 'feminine') {
          this.selectedGender = savedGender;
        }
        const savedLang = localStorage.getItem('andrea_language') as SupportedLanguageCode;
        if (savedLang) {
          this.currentLanguage = savedLang;
        }
      } catch {}

      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => {
          this.loadVoices();
        };
      }
    }
  }

  private loadVoices(): void {
    if (!this.synth) return;
    try {
      const voices = this.synth.getVoices();
      if (voices && voices.length > 0) {
        this.cachedVoices = voices;
      }
    } catch {}
  }

  public isAvailable(): boolean {
    return this.synth !== null;
  }

  public setGender(gender: VoiceGender): void {
    this.selectedGender = gender;
    try {
      localStorage.setItem('andrea_voice_gender', gender);
    } catch {}
  }

  public getGender(): VoiceGender {
    return this.selectedGender;
  }

  public setLanguage(lang: SupportedLanguageCode): void {
    this.currentLanguage = lang;
    try {
      localStorage.setItem('andrea_language', lang);
    } catch {}
  }

  public getLanguage(): SupportedLanguageCode {
    return this.currentLanguage;
  }

  public subscribe(listener: (speaking: boolean) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(speaking: boolean) {
    this.isSpeakingState = speaking;
    this.listeners.forEach((l) => l(speaking));
  }

  public getAllVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    this.loadVoices();
    return this.cachedVoices;
  }

  /**
   * Petit signal acoustique façon assistant vocal (sans audio externe bloquant)
   */
  public playChime(type: 'activate' | 'reply' | 'stop' = 'activate'): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const freqs = type === 'activate' ? [523.25, 783.99] : type === 'reply' ? [659.25, 880] : [440, 329.63];

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.18);
      });
    } catch {}
  }

  /**
   * Classement prioritaire des voix neuronales selon la langue ciblée
   */
  private scoreVoice(voice: SpeechSynthesisVoice, targetGender: VoiceGender, langCode: string): number {
    let score = 0;
    const name = voice.name.toLowerCase();
    const uri = (voice.voiceURI || '').toLowerCase();
    const lang = voice.lang.toLowerCase();

    if (!lang.startsWith(langCode.toLowerCase())) {
      return -100;
    }

    const isNatural = name.includes('natural') || uri.includes('natural');
    const isNeural = name.includes('neural') || uri.includes('neural');
    const isOnline = name.includes('online') || uri.includes('online');
    const isEnhanced = name.includes('enhanced') || uri.includes('enhanced');
    const isPremium = name.includes('premium') || uri.includes('premium');

    if (isNatural) score += 78;
    if (isNeural) score += 72;
    if (isPremium) score += 60;
    if (isOnline) score += 52;
    if (isEnhanced) score += 48;

    // Voix haute fidélité connues (FR/EN/ES/DE/PT/IT)
    const preferredFemale = ['vivienne', 'denise', 'amélie', 'amelie', 'audrey', 'eloise', 'coralie', 'brigitte', 'hortense', 'jenny', 'aria', 'samantha', 'elena', 'elsa', 'alice', 'katja', 'francisca', 'female', 'femme'];
    const preferredMale = ['henri', 'remy', 'rémy', 'thomas', 'paul', 'nicolas', 'david', 'george', 'stefan', 'jorge', 'diego', 'male', 'homme'];

    if (targetGender === 'masculine') {
      if (preferredMale.some((m) => name.includes(m) || uri.includes(m))) score += 45;
      if (preferredFemale.some((f) => name.includes(f) || uri.includes(f))) score -= 50;
    } else {
      if (preferredFemale.some((f) => name.includes(f) || uri.includes(f))) score += 45;
      if (preferredMale.some((m) => name.includes(m) || uri.includes(m))) score -= 50;
    }

    if (name.includes('desktop') && !isNatural && !isNeural) {
      score -= 40;
    }

    return score;
  }

  public selectBestVoice(
    gender: VoiceGender = this.selectedGender,
    langCode: string = this.currentLanguage
  ): SpeechSynthesisVoice | null {
    const allVoices = this.getAllVoices();
    if (allVoices.length === 0) return null;

    const matching = allVoices.filter((v) => v.lang.toLowerCase().startsWith(langCode.toLowerCase()));
    if (matching.length === 0) {
      return allVoices[0];
    }

    const ranked = [...matching].sort((a, b) => {
      return this.scoreVoice(b, gender, langCode) - this.scoreVoice(a, gender, langCode);
    });

    return ranked[0] || matching[0];
  }

  /**
   * Nettoyage markdown & respiration naturelle pour la diction orale
   */
  public humanizeTextForSpeech(text: string): string {
    return text
      .replace(/```[\s\S]*?```/g, ' Bloc de code prêt. ')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/#{1,6}\s?/g, '')
      .replace(/`{1,3}(.*?)`{1,3}/g, '$1')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/[-*•]\s+/g, ', ')
      .replace(/\.{2,}/g, '. ')
      .replace(/!{2,}/g, ' !')
      .replace(/\?{2,}/g, ' ?')
      .replace(/:\s*/g, ', ')
      .replace(/;\s*/g, ', ')
      .replace(/\n+/g, '. ')
      .replace(/,\s*,+/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Découpe un texte long en segments naturels (<= 175 caractères) façon streaming TTS
   * pour empêcher les blocages SpeechSynthesis sur Chrome/Edge.
   */
  private splitIntoSpeechChunks(cleanText: string): string[] {
    const rawSentences = cleanText.split(/(?<=[.!?])\s+/).filter(Boolean);
    const chunks: string[] = [];

    for (const sentence of rawSentences) {
      if (sentence.length <= 175) {
        chunks.push(sentence);
      } else {
        const subParts = sentence.split(/,\s*/).filter(Boolean);
        let acc = '';
        for (const part of subParts) {
          if ((acc + ', ' + part).length > 170 && acc) {
            chunks.push(acc.trim());
            acc = part;
          } else {
            acc = acc ? `${acc}, ${part}` : part;
          }
        }
        if (acc.trim()) chunks.push(acc.trim());
      }
    }
    return chunks.length > 0 ? chunks : [cleanText];
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (this.synth && this.synth.speaking && !this.synth.paused) {
        this.synth.pause();
        this.synth.resume();
      }
    }, 4500);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  public speak(
    text: string,
    onEnd?: () => void,
    options?: { pitch?: number; rate?: number; gender?: VoiceGender; lang?: SupportedLanguageCode }
  ): void {
    this.stop();

    const humanized = this.humanizeTextForSpeech(text);
    if (!humanized) {
      if (onEnd) onEnd();
      return;
    }

    const targetLang = options?.lang ?? this.currentLanguage;
    const targetGender = options?.gender ?? this.selectedGender;
    const myGenId = ++this.queueGenerationId;
    this.notify(true);

    const speakWithBrowserFallback = () => {
      if (!this.synth || myGenId !== this.queueGenerationId) {
        if (myGenId === this.queueGenerationId) {
          this.notify(false);
          if (onEnd) onEnd();
        }
        return;
      }

      const voiceCode = VOICE_CODE_BY_LANG[targetLang] || 'fr-FR';
      const bestVoice = this.selectBestVoice(targetGender, targetLang);
      this.speechQueue = this.splitIntoSpeechChunks(humanized);
      this.startHeartbeat();

      const speakNext = () => {
        if (!this.synth || myGenId !== this.queueGenerationId || this.speechQueue.length === 0) {
          this.stopHeartbeat();
          if (myGenId === this.queueGenerationId) {
            this.notify(false);
            if (onEnd) onEnd();
          }
          return;
        }

        const chunk = this.speechQueue.shift()!;
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = voiceCode;
        utterance.pitch = options?.pitch ?? 1.04;
        utterance.rate = options?.rate ?? 1.03;
        if (bestVoice) utterance.voice = bestVoice;

        utterance.onend = () => {
          if (myGenId === this.queueGenerationId) speakNext();
        };
        utterance.onerror = () => {
          if (myGenId === this.queueGenerationId) speakNext();
        };

        try {
          this.synth.speak(utterance);
        } catch {
          speakNext();
        }
      };

      speakNext();
    };

    const playAudioUrl = (audioSrc: string) => {
      if (myGenId !== this.queueGenerationId) return;
      try {
        const audio = new Audio(audioSrc);
        this.activeAudio = audio;
        if (options?.rate) audio.playbackRate = options.rate;
        audio.onended = () => {
          if (this.activeAudio === audio) this.activeAudio = null;
          if (myGenId === this.queueGenerationId) {
            this.notify(false);
            if (onEnd) onEnd();
          }
        };
        audio.onerror = () => {
          if (this.activeAudio === audio) this.activeAudio = null;
          speakWithBrowserFallback();
        };
        audio.play().catch(() => {
          if (this.activeAudio === audio) this.activeAudio = null;
          speakWithBrowserFallback();
        });
      } catch {
        speakWithBrowserFallback();
      }
    };

    const clipped = humanized.slice(0, 1200);
    const cacheKey = `${targetLang}:${targetGender}:${clipped}`;
    const cachedUrl = this.audioCache.get(cacheKey);
    if (cachedUrl) {
      playAudioUrl(cachedUrl);
      return;
    }

    const controller = new AbortController();
    this.activeAbortController = controller;
    const timer = setTimeout(() => controller.abort(), 7500);

    fetch('/api/andrea/voice', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: clipped,
        language: targetLang,
        gender: targetGender,
      }),
      signal: controller.signal,
    })
      .then(async (res) => {
        clearTimeout(timer);
        if (!res.ok || myGenId !== this.queueGenerationId) {
          speakWithBrowserFallback();
          return;
        }
        const data = (await res.json().catch(() => null)) as { dataUrl?: string } | null;
        if (myGenId !== this.queueGenerationId) return;
        if (data?.dataUrl) {
          if (this.audioCache.size > 30) {
            const firstKey = this.audioCache.keys().next().value;
            if (firstKey) this.audioCache.delete(firstKey);
          }
          this.audioCache.set(cacheKey, data.dataUrl);
          playAudioUrl(data.dataUrl);
        } else {
          speakWithBrowserFallback();
        }
      })
      .catch(() => {
        clearTimeout(timer);
        if (myGenId === this.queueGenerationId) {
          speakWithBrowserFallback();
        }
      });
  }

  /**
   * Mode assistant vocal continu :
   * écoute continue qui déclenche la commande vocale automatiquement lorsqu'on dit "Andrea ..."
   */
  public startHandsFreeListener(
    lang: string,
    onCommand: (spokenText: string) => void,
    onStateChange?: (active: boolean, notice?: string) => void
  ): boolean {
    if (typeof window === 'undefined') return false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      onStateChange?.(false, "L'écoute vocale continue n'est pas prise en charge par ce navigateur.");
      return false;
    }

    this.stopHandsFreeListener();
    this.wakeWordEnabled = true;

    const launchLoop = () => {
      if (!this.wakeWordEnabled) return;
      const rec = new SpeechRec();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = false;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (event: any) => {
        const lastIdx = event.results.length - 1;
        const transcript: string = (event.results[lastIdx]?.[0]?.transcript || '').trim();
        if (!transcript) return;
        const clean = transcript.replace(/^(hey|ok|salut|bonjour)?\s*andrea[,:\s]*/i, '').trim();
        if (clean.length > 1) {
          this.playChime('reply');
          onCommand(clean);
        }
      };

      rec.onerror = () => {
        if (this.wakeWordEnabled) {
          setTimeout(launchLoop, 450);
        } else {
          onStateChange?.(false);
        }
      };

      rec.onend = () => {
        if (this.wakeWordEnabled) {
          setTimeout(launchLoop, 300);
        } else {
          onStateChange?.(false);
        }
      };

      this.activeRecognition = rec;
      try {
        rec.start();
        onStateChange?.(true);
      } catch {
        this.wakeWordEnabled = false;
        onStateChange?.(false);
      }
    };

    this.playChime('activate');
    launchLoop();
    return true;
  }

  public stopHandsFreeListener(): void {
    this.wakeWordEnabled = false;
    if (this.activeRecognition) {
      try {
        this.activeRecognition.stop();
      } catch {}
      this.activeRecognition = null;
    }
  }

  public isHandsFreeActive(): boolean {
    return this.wakeWordEnabled;
  }

  public testVoice(
    gender: VoiceGender = this.selectedGender,
    lang: SupportedLanguageCode = this.currentLanguage,
    onEnd?: () => void
  ): void {
    const samples: Record<string, string> = {
      fr: "Bonjour ! Je suis Andrea, votre assistante vocale et créative. Mon moteur neuronal est synchronisé pour vous répondre avec fluidité et précision.",
      en: "Hello! I am Andrea, your voice and creative assistant. My engine is tuned for natural, continuous speech without interruption.",
      es: "¡Hola! Soy Andrea, tu asistente de voz y creación. Mi motor vocal responde de forma fluida y natural.",
      de: "Hallo! Ich bin Andrea, Ihre Sprachassistentin. Meine Stimme ist natürlich und flüssig, um Sie direkt zu begleiten.",
      it: "Ciao! Sono Andrea, la tua assistente vocale e creativa. La mia voce è naturale e fluida per guidarti passo dopo passo.",
      pt: "Olá! Eu sou Andrea, sua assistente de voz. Minha fala natural e contínua está pronta para ajudar.",
    };
    const sample = samples[lang] || samples.fr;
    this.speak(sample, onEnd, { gender, lang });
  }

  public stop(): void {
    this.queueGenerationId++;
    this.speechQueue = [];
    this.stopHeartbeat();
    if (this.activeAbortController) {
      try {
        this.activeAbortController.abort();
      } catch {}
      this.activeAbortController = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.src = '';
      } catch {}
      this.activeAudio = null;
    }
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch {}
    }
    this.notify(false);
  }

  public isSpeaking(): boolean {
    return this.isSpeakingState;
  }
}

export const andreaVoice = new AndreaVoiceAssistantEngine();
export const beaVoice = andreaVoice;
