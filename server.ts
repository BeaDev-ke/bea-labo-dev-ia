import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '10mb' }));

// POST /api/andrea/chat
// 1er recours : OpenRouter (qwen/qwen3.8-27b:free) | 2e recours : Groq (Llama 3.3 70B) | Repli : moteur local
app.post('/api/andrea/chat', async (req, res) => {
  try {
    const {
      message,
      messages: incomingMessages,
      profileType = 'createur',
      callName = 'client',
      language = 'fr',
      modelChoice = 'puissant',
    } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message requis' });
    }

    const systemInstruction = `Tu es Andrea, l'intelligence stratégique et créative.
Tu t'adresses directement à "${callName}" (profil : ${profileType}) en langue "${language}".
Explique chaque sujet avec pédagogie, clarté et profondeur, et adapte ton style à la conversation.`;

    const chatMessages =
      Array.isArray(incomingMessages) && incomingMessages.length > 0
        ? incomingMessages
        : [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: message },
          ];

    // 1. OpenRouter (principal : qwen/qwen3.8-27b:free)
    const openRouterKey = (
      process.env.OPENROUTER_API_KEY ||
      process.env.OPENROUTER_KEY ||
      process.env.VITE_OPENROUTER_KEY ||
      ''
    ).trim();

    if (openRouterKey) {
      try {
        const orResp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
            'X-Title': 'Andrea Studio',
          },
          body: JSON.stringify({
            model: 'qwen/qwen3.8-27b:free',
            messages: chatMessages,
            temperature: modelChoice === 'rapide' ? 0.5 : 0.7,
            max_tokens: 2048,
          }),
        });

        if (orResp.ok) {
          const data: any = await orResp.json().catch(() => null);
          const raw = data?.choices?.[0]?.message?.content;
          if (typeof raw === 'string' && raw.trim()) {
            return res.status(200).json({
              reply: raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim(),
              provider: 'openrouter',
              model: 'qwen/qwen3.8-27b:free',
            });
          }
        }
      } catch (err) {
        console.warn('[OpenRouter fallback -> Groq]', err);
      }
    }

    // 2. Groq (2e recours si OpenRouter échoue ou n'est pas configuré)
    const groqKey = (process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY || '').trim();
    if (groqKey) {
      try {
        const groqModel = modelChoice === 'rapide' ? 'llama-3.1-8b-instant' : 'llama-3.3-70b-versatile';
        const groqResp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${groqKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: groqModel,
            messages: chatMessages,
            temperature: modelChoice === 'rapide' ? 0.5 : 0.7,
            max_tokens: 2048,
          }),
        });

        if (groqResp.ok) {
          const data: any = await groqResp.json().catch(() => null);
          const raw = data?.choices?.[0]?.message?.content;
          if (typeof raw === 'string' && raw.trim()) {
            return res.status(200).json({
              reply: raw.trim(),
              provider: 'groq',
              model: groqModel,
            });
          }
        }
      } catch (err) {
        console.warn('[Groq fallback -> local]', err);
      }
    }

    return res.status(200).json({
      useLocalFallback: true,
      reply: null,
    });
  } catch (error: any) {
    console.error('[API Andrea Chat Error]', error);
    return res.status(200).json({
      useLocalFallback: true,
      reply: null,
    });
  }
});

// POST /api/andrea/image
// Génération d'images haute qualité via Hugging Face (Tongyi-MAI/Z-Image-Turbo -> fallback FLUX.1-schnell)
app.post('/api/andrea/image', async (req, res) => {
  try {
    const { prompt, width = 1024, height = 1024 } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt requis' });
    }

    const hfToken = (process.env.HF_TOKEN || process.env.VITE_HF_TOKEN || '').trim();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'image/png',
    };
    if (hfToken) {
      headers['Authorization'] = `Bearer ${hfToken}`;
    }

    const attempts = [
      {
        url: 'https://router.huggingface.co/hf-inference/models/Tongyi-MAI/Z-Image-Turbo',
        body: { inputs: prompt, parameters: { num_inference_steps: 9, guidance_scale: 0.0, width, height } },
        model: 'Tongyi-MAI/Z-Image-Turbo',
      },
      {
        url: 'https://router.huggingface.co/hf-inference/models/Tongyi-MAI/Z-Image-Turbo',
        body: { inputs: prompt },
        model: 'Tongyi-MAI/Z-Image-Turbo',
      },
      {
        url: 'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',
        body: { inputs: prompt },
        model: 'black-forest-labs/FLUX.1-schnell',
      },
    ];

    for (const attempt of attempts) {
      try {
        const hfRes = await fetch(attempt.url, {
          method: 'POST',
          headers,
          body: JSON.stringify(attempt.body),
        });
        if (hfRes.ok) {
          const contentType = hfRes.headers.get('content-type') || 'image/png';
          const buf = Buffer.from(await hfRes.arrayBuffer());
          if (buf.byteLength > 1000 && (contentType.startsWith('image/') || buf.byteLength > 8000)) {
            const b64 = buf.toString('base64');
            return res.status(200).json({
              dataUrl: `data:${contentType.startsWith('image/') ? contentType : 'image/png'};base64,${b64}`,
              modelUsed: attempt.model,
            });
          }
        }
      } catch {
        // Try next attempt
      }
    }

    return res.status(200).json({ useClientFallback: true });
  } catch (err) {
    console.error('[API Image Error]', err);
    return res.status(200).json({ useClientFallback: true });
  }
});

// POST /api/andrea/remove-bg — Suppression d'arrière-plan IA via Hugging Face RMBG-1.4
app.post('/api/andrea/remove-bg', express.raw({ type: ['image/*', 'application/octet-stream'], limit: '8mb' }), async (req, res) => {
  try {
    const hfToken = (process.env.HF_TOKEN || process.env.VITE_HF_TOKEN || '').trim();
    if (!hfToken || !req.body || !(req.body as Buffer).length) {
      return res.status(204).end();
    }
    const resp = await fetch('https://router.huggingface.co/hf-inference/models/briaai/RMBG-1.4', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hfToken}`,
        'Content-Type': (req.headers['content-type'] as string) || 'image/png',
        Accept: 'image/png',
      },
      body: req.body as unknown as BodyInit,
    });
    if (!resp.ok) {
      return res.status(204).end();
    }
    const outBuf = Buffer.from(await resp.arrayBuffer());
    const ct = resp.headers.get('content-type') || 'image/png';
    if (!ct.startsWith('image/') || outBuf.byteLength < 800) {
      return res.status(204).end();
    }
    res.setHeader('Content-Type', ct);
    return res.status(200).send(outBuf);
  } catch {
    return res.status(204).end();
  }
});

// GET /api/andrea/music-search?q=...
// Recherche universelle en direct de musiques, chansons et sons
app.get('/api/andrea/music-search', async (req, res) => {
  try {
    const query = (req.query.q as string || '').trim();
    if (!query) {
      return res.json({ results: [] });
    }

    const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=40`;
    const resp = await fetch(itunesUrl, {
      headers: { 'Accept': 'application/json' }
    });

    if (!resp.ok) {
      return res.json({ results: [] });
    }

    const data: any = await resp.json();
    const tracks = (data.results || []).map((t: any) => ({
      id: String(t.trackId || Math.random()),
      title: t.trackName || 'Titre inconnu',
      artist: t.artistName || 'Artiste',
      previewUrl: t.previewUrl || '',
      artwork: t.artworkUrl100 || t.artworkUrl60 || '',
      durationSec: Math.round((t.trackTimeMillis || 30000) / 1000),
      durationLabel: `${Math.floor((t.trackTimeMillis || 30000) / 60000)}:${String(Math.floor(((t.trackTimeMillis || 30000) % 60000) / 1000)).padStart(2, '0')}`,
      genre: t.primaryGenreName || 'Musique'
    }));

    return res.json({ results: tracks });
  } catch (err: any) {
    console.error('[Music Search API Error]', err);
    return res.status(200).json({ results: [] });
  }
});

// Middleware Vite pour le développement
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Andrea running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
