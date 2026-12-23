# Andrea — Modèles IA open source, hiérarchie & indépendance

Cette architecture garantit un fonctionnement **100 % gratuit, open source et sans aucune API payante** (aucune clé Groq ni Hugging Face Inference).

## 1. Modèles open source retenus (quantifiés WebGPU)

| Rôle | Modèle retenu | Licence | Taille quantifiée approx. | Chargement |
| --- | --- | --- | --- | --- |
| Texte, code, raisonnement & vision (mobile limité < 6 Go RAM) | **Qwen3.5 2B** (`ONNX q4f16`) | Apache-2.0 | ~1,35 Go | Silencieux au démarrage |
| Texte, code, raisonnement & vision (défaut) | **Qwen3.5 4B** (`ONNX q4f16`) | Apache-2.0 | ~2,6 Go | Silencieux au démarrage |
| Texte, code, raisonnement & vision (PC puissant ≥ 12 Go RAM + GPU) | **Qwen3.5 9B** (`ONNX q4f16`) | Apache-2.0 | ~5,6 Go | Silencieux au démarrage |
| Écoute micro (STT) — appareil limité | **Whisper Base** (`ONNX q8`) | MIT | ~75 Mo | Après le modèle principal |
| Écoute micro (STT) — défaut | **Whisper Small** (`ONNX q8`) | MIT | ~250 Mo | Après le modèle principal |
| Voix française (TTS, optionnelle OFF par défaut) | **Kokoro 82M v1.0** (`ONNX q8`, voix `ff_siwis`) | Apache-2.0 | ~105 Mo | Après l’écoute (repli `speechSynthesis`) |
| Génération d’image | **Z-Image-Turbo** (`ONNX q4f16/f16`) | Apache-2.0 | ~5,6 Go | **À la demande uniquement** (PC puissant) |
| Montage & rendu vidéo 9:16 | **Templates Cinetic v3** (`Canvas + MediaRecorder`) | Local | 0 Mo | 100 % dans le navigateur |

## 2. Double hiérarchie croisée (`worker/src/routeur.js`)

Le routeur croise systématiquement **deux hiérarchies** sans jamais calculer de réponse lui-même :

1. **Plafond matériel (`PLAFOND_APPAREIL`)** — ne jamais dépasser la capacité de l’appareil :
   - `telephone_faible` (< 6 Go RAM ou sans WebGPU) → `qwen3_5_2b` + `whisper_base` + `kokoro_82m_fr` (image refusée proprement)
   - `normal` → `qwen3_5_4b` (repli `qwen3_5_2b`) + `whisper_small` (repli `whisper_base`) + `kokoro_82m_fr` (image refusée proprement)
   - `pc_puissant` (desktop ≥ 12 Go RAM + GPU) → `qwen3_5_9b` (repli `4b` → `2b`) + `whisper_small` + `kokoro_82m_fr` + `z_image_turbo` à la demande
2. **Modèle idéal par tâche (`HIERARCHIE_TACHES`)** :
   - `simple` : `4b` → `2b`
   - `code` / `raisonnement` : `9b` → `4b` → `2b`
   - `vision` : `4b` → `9b` → `2b`
   - `ecoute` : `whisper_small` → `whisper_base`
   - `voix` : `kokoro_82m_fr` (repli silencieux `window.speechSynthesis`)
   - `image` : `z_image_turbo` (jamais préchargé ni préchauffé)
   - `video` : Cinetic v3 local

Un seul gros modèle est conservé en mémoire à la fois : il est déchargé avant tout changement. Si le premier mot dépasse 8 secondes, le système bascule silencieusement vers le niveau inférieur.

## 3. Méthode pour rester 100 % indépendant

1. **Zéro dépendance API d’inférence** : aucun appel serveur à Groq, Hugging Face Inference, OpenAI ou autre fournisseur payant.
2. **Morceaux statiques maîtrisés (`modeles.yml`)** : chaque modèle open source est téléchargé une seule fois par GitHub Actions, découpé en morceaux `.bin` de **25 Mo** (sous la limite de 2 GiB/fichier de GitHub Releases), avec empreinte **SHA-256** et taille exacte.
3. **Manifeste dynamique (`manifest.json`)** : aucune URL de morceau n’est écrite en dur dans le code. Le Worker lit `MANIFEST_URL` et peut rediriger vers n’importe quel nouveau dépôt ou miroir sans redéployer l’interface.
4. **Préchauffage permanent ("faux clients")** : le Cron Cloudflare (`*/10 * * * *`) préchauffe les morceaux par priorité (`principal` → `écoute` → `voix`, jamais `image`) dans le cache edge (`caches.default`). Le navigateur les télécharge ensuite en parallèle dans son Cache API local.
5. **Remplacement sans refonte** : pour remplacer un modèle par une version plus performante ou plus légère, il suffit de changer son dépôt source dans `.github/workflows/modeles.yml` et de relancer le workflow ; `manifest.json` est régénéré automatiquement.
6. **Protection du code client** : `.github/workflows/protection.yml` applique `bla-agents protect --intensity balanced` uniquement au code livré au navigateur (`_site_protege/`), sans exposer `worker/`, `supabase/` ni de fichiers `.map`.
