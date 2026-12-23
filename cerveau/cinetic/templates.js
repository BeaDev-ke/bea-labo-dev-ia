// ============================================================================
// ANDREA — Templates vidéo Cinetic v3 (rendu 100% navigateur : Canvas + MediaRecorder)
// Emplacement dans le dépôt GitHub : cerveau/cinetic/templates.js
// ============================================================================

export const CINETIC_V3_TEMPLATES = {
  hook_3sec_viral_ultra: {
    id: 'hook_3sec_viral_ultra',
    nom: 'Accroche 3 Secondes',
    categorie: 'Dynamique',
    aspectRatio: '9:16',
    fondHaut: '#0B0E12',
    fondBas: '#0D2B2F',
    accent: '#60A5FA',
    texte: '#F2F6F6',
    transitionDefaut: 'zoom_in',
    dureeSceneDefaut: 2.2,
    description: 'Ouverture vive dès la première seconde avec contraste fort.',
  },
  photo_template: {
    id: 'photo_template',
    nom: 'Séquence Fluide',
    categorie: 'Diaporama',
    aspectRatio: '9:16',
    fondHaut: '#151D20',
    fondBas: '#123338',
    accent: '#60A5FA',
    texte: '#F2F6F6',
    transitionDefaut: 'fade',
    dureeSceneDefaut: 2.4,
    description: 'Enchaînement régulier et épuré sur un rythme apaisé.',
  },
  editorial_doc_ultra: {
    id: 'editorial_doc_ultra',
    nom: 'Éditorial Sobre',
    categorie: 'Documentaire',
    aspectRatio: '9:16',
    fondHaut: '#F6F7F9',
    fondBas: '#E3EFF0',
    accent: '#2563EB',
    texte: '#14191A',
    transitionDefaut: 'slide',
    dureeSceneDefaut: 2.8,
    description: 'Style magazine clair et typographie nette.',
  },
  beat_sync_rythme: {
    id: 'beat_sync_rythme',
    nom: 'Cadence Rapide',
    categorie: 'Rythme',
    aspectRatio: '9:16',
    fondHaut: '#0C1113',
    fondBas: '#12292D',
    accent: '#60A5FA',
    texte: '#FFFFFF',
    transitionDefaut: 'white_flash',
    dureeSceneDefaut: 1.6,
    description: 'Coupes nerveuses et éclats lumineux synchronisés.',
  },
  avant_apres_contraste: {
    id: 'avant_apres_contraste',
    nom: 'Avant / Après',
    categorie: 'Contraste',
    aspectRatio: '16:9',
    fondHaut: '#0B0E12',
    fondBas: '#0F3035',
    accent: '#2563EB',
    texte: '#FFFFFF',
    transitionDefaut: 'slide',
    dureeSceneDefaut: 2.6,
    description: 'Mise en valeur nette d’une transformation ou comparaison.',
  },
  vintage_pellicule: {
    id: 'vintage_pellicule',
    nom: 'Pellicule Rétro',
    categorie: 'Ambiance',
    aspectRatio: '9:16',
    fondHaut: '#161B1D',
    fondBas: '#1E2D30',
    accent: '#93C5FD',
    texte: '#EFF5F5',
    transitionDefaut: 'fade',
    dureeSceneDefaut: 2.5,
    description: 'Grain subtil et profondeur douce inspirée des films 35 mm.',
  },
};

export function dimensionsPourFormat(aspectRatio) {
  if (aspectRatio === '16:9') return { width: 1280, height: 720 };
  if (aspectRatio === '1:1') return { width: 1080, height: 1080 };
  return { width: 720, height: 1280 };
}

function decouperLignes(ctx, texte, maxWidth) {
  const mots = String(texte || '').split(/\s+/).filter(Boolean);
  const lignes = [];
  let courante = '';
  for (const mot of mots) {
    const test = courante ? `${courante} ${mot}` : mot;
    if (ctx.measureText(test).width > maxWidth && courante) {
      lignes.push(courante);
      courante = mot;
    } else {
      courante = test;
    }
  }
  if (courante) lignes.push(courante);
  return lignes;
}

/**
 * Rend un plan Cinetic v3 en vidéo WebM directement dans le navigateur client.
 * Aucun téléchargement ni traitement serveur requis.
 */
export async function rendreVideoCinetic({ canvas, plan, onProgress }) {
  const template = CINETIC_V3_TEMPLATES[plan?.templateId] || CINETIC_V3_TEMPLATES.hook_3sec_viral_ultra;
  const dims = dimensionsPourFormat(plan?.aspectRatio || template.aspectRatio);
  canvas.width = dims.width;
  canvas.height = dims.height;

  const ctx = canvas.getContext('2d');
  const scenes = Array.isArray(plan?.scenes) && plan.scenes.length > 0
    ? plan.scenes
    : [
        {
          duration: 2.5,
          headline: String(plan?.title || 'Andrea Studio'),
          subline: 'Créez avec clarté et rythme.',
          transition: template.transitionDefaut,
        },
      ];

  const fps = 30;
  const dureeTotale = scenes.reduce((acc, s) => acc + Math.max(1.2, Math.min(8, Number(s.duration) || template.dureeSceneDefaut)), 0);
  const stream = canvas.captureStream(fps);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const renduTermine = new Promise((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start();

  const totalFrames = Math.max(1, Math.round(dureeTotale * fps));
  const msParFrame = 1000 / fps;

  // Construction de la timeline par scène
  let curseur = 0;
  const timeline = scenes.map((s) => {
    const dur = Math.max(1.2, Math.min(8, Number(s.duration) || template.dureeSceneDefaut));
    const item = { ...s, debut: curseur, fin: curseur + dur, duree: dur };
    curseur += dur;
    return item;
  });

  for (let frame = 0; frame <= totalFrames; frame++) {
    const t = frame / fps;
    const active = timeline.find((s) => t >= s.debut && t <= s.fin) || timeline[timeline.length - 1];
    const localProgress = Math.max(0, Math.min(1, (t - active.debut) / active.duree));
    const idxScene = timeline.indexOf(active);

    // Fond dégradé
    const grad = ctx.createLinearGradient(0, 0, dims.width, dims.height);
    grad.addColorStop(0, template.fondHaut);
    grad.addColorStop(1, template.fondBas);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, dims.width, dims.height);

    // Lueur d'accentuation animée
    const cx = dims.width * (0.25 + 0.5 * Math.sin(t * 0.9 + idxScene));
    const cy = dims.height * (0.3 + 0.25 * Math.cos(t * 0.7));
    const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, dims.width * 0.75);
    halo.addColorStop(0, 'rgba(37, 99, 235, 0.28)');
    halo.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, dims.width, dims.height);

    // Transition d'entrée
    const trans = active.transition || template.transitionDefaut;
    const entree = Math.min(1, localProgress * 4);
    let offsetX = 0;
    let scale = 1;
    let alpha = 1;

    if (trans === 'fade') {
      alpha = entree;
    } else if (trans === 'slide') {
      offsetX = (1 - entree) * dims.width * 0.18;
      alpha = entree;
    } else if (trans === 'zoom_in') {
      scale = 0.9 + 0.1 * entree + localProgress * 0.04;
      alpha = Math.min(1, entree * 1.2);
    } else if (trans === 'white_flash' && localProgress < 0.1) {
      ctx.fillStyle = `rgba(255,255,255,${(1 - localProgress / 0.1) * 0.65})`;
      ctx.fillRect(0, 0, dims.width, dims.height);
    }

    ctx.save();
    ctx.translate(dims.width / 2 + offsetX, dims.height / 2);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Numéro de séquence discret
    ctx.fillStyle = template.accent;
    ctx.font = `700 ${Math.round(dims.width * 0.032)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(`0${idxScene + 1} / 0${timeline.length}`, 0, -dims.height * 0.18);

    // Titre principal
    const tailleTitre = Math.round(dims.width * (dims.width > dims.height ? 0.048 : 0.072));
    ctx.fillStyle = template.texte;
    ctx.font = `800 ${tailleTitre}px system-ui, -apple-system, sans-serif`;
    const lignesTitre = decouperLignes(ctx, active.headline || '', dims.width * 0.82);
    const interligneTitre = tailleTitre * 1.18;
    lignesTitre.slice(0, 3).forEach((ligne, i) => {
      const y = -((lignesTitre.length - 1) * interligneTitre) / 2 + i * interligneTitre - dims.height * 0.02;
      ctx.fillText(ligne, 0, y);
    });

    // Sous-ligne
    if (active.subline) {
      const tailleSub = Math.round(dims.width * (dims.width > dims.height ? 0.024 : 0.038));
      ctx.font = `500 ${tailleSub}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = template.texte;
      ctx.globalAlpha = alpha * 0.82;
      const lignesSub = decouperLignes(ctx, active.subline, dims.width * 0.78);
      lignesSub.slice(0, 2).forEach((ligne, i) => {
        ctx.fillText(ligne, 0, dims.height * 0.14 + i * (tailleSub * 1.35));
      });
    }

    ctx.restore();

    // Barre de progression en bas
    const progGlobal = Math.max(0, Math.min(1, t / dureeTotale));
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(dims.width * 0.1, dims.height - 46, dims.width * 0.8, 6);
    ctx.fillStyle = template.accent;
    ctx.fillRect(dims.width * 0.1, dims.height - 46, dims.width * 0.8 * progGlobal, 6);

    if (typeof onProgress === 'function' && frame % 4 === 0) {
      onProgress(Math.round(progGlobal * 100));
    }

    await new Promise((r) => setTimeout(r, msParFrame));
  }

  recorder.stop();
  const blob = await renduTermine;
  return { blob, url: URL.createObjectURL(blob), duree: dureeTotale };
}
