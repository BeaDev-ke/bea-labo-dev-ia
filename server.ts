import express from 'express';
import { createServer as createViteServer } from 'vite';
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
// Endpoint OpenRouter avec qwen/qwen3.8-27b:free
app.post('/api/andrea/chat', async (req, res) => {
  try {
    const {
      message,
      profileType = 'createur',
      callName = 'client',
      openRouterKey,
    } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message requis' });
    }

    const apiKey = (typeof openRouterKey === 'string' && openRouterKey.trim()) || process.env.OPENROUTER_KEY || process.env.VITE_OPENROUTER_KEY || '';
    if (!apiKey) {
      return res.status(200).json({
        missingKey: true,
        reply: 'Ajoute ta clé',
      });
    }

    const systemInstruction = `Tu es Andrea, l'intelligence stratégique et créative.
Tu t'adresses directement à "${callName}". Ton profil d'utilisateur est : ${profileType}.
Explique chaque sujet avec pédagogie, clarté et profondeur, et adapte ton style à la conversation.`;

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'Andrea Studio',
      },
      body: JSON.stringify({
        model: 'qwen/qwen3.8-27b:free',
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: message },
        ],
        temperature: 0.7,
      }),
    });

    const data: any = await response.json().catch(() => null);
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || `Erreur OpenRouter (${response.status})`,
      });
    }

    const rawReply = data?.choices?.[0]?.message?.content || "Je suis à votre écoute pour avancer.";
    const reply = String(rawReply).replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

    return res.status(200).json({
      reply,
      model: 'qwen/qwen3.8-27b:free',
    });
  } catch (error: any) {
    console.error('[API Andrea OpenRouter Error]', error);
    return res.status(500).json({
      error: error.message || 'Erreur API OpenRouter',
    });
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
