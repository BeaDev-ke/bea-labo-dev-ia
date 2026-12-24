import {
  AIParameters,
  AnimatedVisualHotspot,
  AnimatedVisualProject,
  AspectRatio,
  AudioTrackClip,
  ClipTransitionType,
  LumetriConfig,
  VideoGenerationResult,
  VideoScene,
} from '../types';
import {
  BUILTIN_MUSIC_TRACKS,
  BUILTIN_SFX_TRACKS,
  OnlineMusicTrack,
  createSynthesizedSfxUrl,
} from './musicSearchService';
import { generateImageZImageTurbo } from './videoService';
import { generateVoice, generateWhisperSubtitles } from './voiceService';
import { DEFAULT_LUMETRI, exportCompositedMontageVideo, LUMETRI_PRESETS } from './videoCompositorService';
import { generateHookWithOpenRouter } from './openRouterService';

export type MontageTemplateCategory =
  | 'photo_dumps'
  | 'retro_vintage'
  | 'beat_sync'
  | 'collages_split'
  | 'thematiques'
  | 'styles_animation';

export type TemplateVisualArchetype =
  | 'photo_sequence'
  | 'carousel_dump'
  | 'calendar_monthly'
  | 'weekly_strip'
  | 'pastel_aesthetic'
  | 'motion_blur_dump'
  | 'gallery_frame'
  | 'memories_soft'
  | 'camera_roll_scroll'
  | 'quick_flash_slides'
  | 'retro_grain'
  | 'vintage_slide_proj'
  | 'film_roll_sprocket'
  | 'polaroid_stack'
  | 'disposable_cam'
  | 'camcorder_90s'
  | 'vhs_analog'
  | 'old_film_sepia'
  | 'kodak_warm'
  | 'nostalgia_gold'
  | 'beat_waveform'
  | 'shot_hot_zoom'
  | 'velocity_curve'
  | 'zoom_tunnel'
  | 'flash_white_cut'
  | 'shake_impact'
  | 'dynamic_flip_card'
  | 'glitch_slice'
  | 'fast_cut_bars'
  | 'spin_vortex'
  | 'photo_grid_collage'
  | 'animated_grid_3x3'
  | 'split_screen_3'
  | 'scrapbook_tape'
  | 'torn_paper_edge'
  | 'magazine_cover'
  | 'tween_3d_depth'
  | 'moodboard_free'
  | 'stacked_frames'
  | 'dual_comparison'
  | 'love_glow'
  | 'couple_duo'
  | 'besties_fun'
  | 'travel_postcard'
  | 'summer_sun'
  | 'birthday_confetti'
  | 'night_neon'
  | 'glow_up_reveal'
  | 'good_vibes_bright'
  | 'day_in_life_clock'
  | 'kinetic_type_pro'
  | 'before_after_slider'
  | 'mini_vlog_chapter'
  | 'paper_cutout_pro'
  | 'podcast_clip_pro'
  | 'edu_carousel_pro'
  | 'parallax_3d_ultra'
  | 'seamless_match_ultra'
  | 'editorial_doc_ultra'
  | 'bento_motion_ultra'
  | 'hyperlapse_city_ultra'
  | 'neon_beat_drop_ultra'
  | 'cinema_scope_ultra'
  | 'liquid_morph_ultra'
  | 'product_hero_360_ultra'
  | 'hook_3sec_viral_ultra'
  | 'anim_pixel_art'
  | 'anim_gravure_bois'
  | 'anim_vitrail'
  | 'anim_origami'
  | 'anim_ligne_claire'
  | 'anim_craie_tableau'
  | 'anim_mosaique_romaine'
  | 'anim_film_noir'
  | 'anim_encre_sumie'
  | 'anim_retrowave'
  | 'anim_blocs_jouet'
  | 'anim_feutrine_brodee'
  | 'custom_ai_visual';

export const MONTAGE_TEMPLATE_CATEGORIES: Array<{ id: MontageTemplateCategory | 'all' | 'ultra_exclusif'; label: string }> = [
  { id: 'all', label: 'Tous (78)' },
  { id: 'styles_animation', label: 'Styles d’animation (12)' },
  { id: 'ultra_exclusif', label: 'Exclusifs Ultra (10)' },
  { id: 'photo_dumps', label: 'Diaporamas & Dumps' },
  { id: 'retro_vintage', label: 'Rétro & Pellicule' },
  { id: 'beat_sync', label: 'Beat Sync & Dynamique' },
  { id: 'collages_split', label: 'Collages & Split' },
  { id: 'thematiques', label: 'Thématiques' },
];

export interface ChatMontageTemplate {
  id: string;
  number?: number;
  planTier?: 'pro' | 'ultra';
  category: MontageTemplateCategory;
  visualArchetype: TemplateVisualArchetype;
  name: string;
  tagline: string;
  biasLabel: string;
  biasExplanation: string;
  aspectRatio: AspectRatio;
  defaultDurationPerClip: number;
  transitionPattern: ClipTransitionType[];
  lumetriPresetId: string;
  motionStyle: string;
  defaultMusicId: string;
  accentColor: string;
  secondaryColor?: string;
  autoPromptTemplate: string;
  isCustomGenerated?: boolean;
}

export const CHAT_MONTAGE_TEMPLATES: ChatMontageTemplate[] = [
  // 1. Diaporamas et Photo Dumps (1-10)
  {
    id: 'photo_template',
    number: 1,
    category: 'photo_dumps',
    visualArchetype: 'photo_sequence',
    name: 'Photo Template',
    tagline: 'Enchaîne plusieurs photos de votre pellicule sur un rythme simple.',
    biasLabel: 'Fluidité Perceptive',
    biasExplanation: 'Cadence régulière qui rend l’enchaînement immédiat et sans effort cognitif.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.8,
    transitionPattern: ['fade', 'slide', 'fade'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Enchaînement simple cadencé',
    defaultMusicId: 'mus_1',
    accentColor: '#3b82f6',
    secondaryColor: '#93c5fd',
    autoPromptTemplate: 'Monte mes photos dans l’ordre avec le modèle Photo Template sur un rythme simple et fluide',
  },
  {
    id: 'photo_dump',
    number: 2,
    category: 'photo_dumps',
    visualArchetype: 'carousel_dump',
    name: 'Photo Dump',
    tagline: 'Assemblage décontracté de clichés façon carrousel souvenir.',
    biasLabel: 'Authenticité Sociale',
    biasExplanation: 'L’aspect spontané augmente la confiance et la proximité émotionnelle.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.6,
    transitionPattern: ['slide', 'push', 'fade'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Carrousel décontracté',
    defaultMusicId: 'mus_5',
    accentColor: '#60a5fa',
    secondaryColor: '#bae6fd',
    autoPromptTemplate: 'Assemble mes clichés avec le modèle Photo Dump façon carrousel souvenir décontracté',
  },
  {
    id: 'monthly_dump',
    number: 3,
    category: 'photo_dumps',
    visualArchetype: 'calendar_monthly',
    name: 'Monthly Dump',
    tagline: 'Modèle conçu pour résumer vos meilleurs moments du mois.',
    biasLabel: 'Effet de Récence & Bilan',
    biasExplanation: 'Regroupe les temps forts mensuels en une narration satisfaisante.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.5,
    transitionPattern: ['push', 'fade', 'zoom_in'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Chapitres mensuels rythmés',
    defaultMusicId: 'mus_3',
    accentColor: '#2563eb',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Crée un récapitulatif Monthly Dump de mes meilleurs moments du mois',
  },
  {
    id: 'weekly_recap',
    number: 4,
    category: 'photo_dumps',
    visualArchetype: 'weekly_strip',
    name: 'Weekly Recap',
    tagline: 'Récapitulatif rapide de votre semaine en 5 à 8 photos.',
    biasLabel: 'Séquence Rapide (5–8 plans)',
    biasExplanation: 'Format court idéal pour capturer la progression hebdomadaire sans perte d’attention.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.2,
    transitionPattern: ['slide', 'whip_pan', 'fade'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Bandeau hebdomadaire nerveux',
    defaultMusicId: 'mus_2',
    accentColor: '#0ea5e9',
    secondaryColor: '#7dd3fc',
    autoPromptTemplate: 'Monte mon Weekly Recap en 5 à 8 plans dynamiques sur ma semaine',
  },
  {
    id: 'my_aesthetic',
    number: 5,
    category: 'photo_dumps',
    visualArchetype: 'pastel_aesthetic',
    name: 'My Aesthetic',
    tagline: 'Montage doux aux teintes pastel et transitions fluides.',
    biasLabel: 'Harmonie Chromatique',
    biasExplanation: 'Les teintes pastel adoucissent le regard et prolongent le visionnage apaisé.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.3,
    transitionPattern: ['fade', 'zoom_out', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Fondus pastel soyeux',
    defaultMusicId: 'mus_5',
    accentColor: '#f472b6',
    secondaryColor: '#c4b5fd',
    autoPromptTemplate: 'Applique le modèle My Aesthetic avec teintes pastel douces et transitions fluides',
  },
  {
    id: 'aesthetic_dump',
    number: 6,
    category: 'photo_dumps',
    visualArchetype: 'motion_blur_dump',
    name: 'Aesthetic Dump',
    tagline: 'Enchaînement épuré avec léger flou de mouvement entre les images.',
    biasLabel: 'Continuité Cinétique',
    biasExplanation: 'Le léger flou de transition lie chaque image sans cassure visuelle.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.7,
    transitionPattern: ['whip_pan', 'fade', 'slide'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Glissement fluide avec motion blur',
    defaultMusicId: 'mus_1',
    accentColor: '#818cf8',
    secondaryColor: '#93c5fd',
    autoPromptTemplate: 'Réalise un montage Aesthetic Dump épuré avec léger flou de mouvement entre mes médias',
  },
  {
    id: 'gallery_snap',
    number: 7,
    category: 'photo_dumps',
    visualArchetype: 'gallery_frame',
    name: 'Gallery Snap',
    tagline: 'Affiche vos photos comme dans une galerie d’art défilante.',
    biasLabel: 'Effet Cadre d’Exposition',
    biasExplanation: 'Le passe-partout muséal valorise instantanément chaque cliché.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.4,
    transitionPattern: ['slide', 'fade', 'slide'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Défilement de cadres muraux',
    defaultMusicId: 'mus_4',
    accentColor: '#e2e8f0',
    secondaryColor: '#3b82f6',
    autoPromptTemplate: 'Présente mes photos avec le modèle Gallery Snap façon galerie d’art défilante',
  },
  {
    id: 'memories_recap',
    number: 8,
    category: 'photo_dumps',
    visualArchetype: 'memories_soft',
    name: 'Memories Recap',
    tagline: 'Transitions automatiques idéales pour vos anciens souvenirs.',
    biasLabel: 'Résonance Nostalgique',
    biasExplanation: 'Rappelle l’affect des archives personnelles avec des enchaînements progressifs.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.2,
    transitionPattern: ['fade', 'zoom_in', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Apparitions souvenirs douces',
    defaultMusicId: 'mus_5',
    accentColor: '#38bdf8',
    secondaryColor: '#a78bfa',
    autoPromptTemplate: 'Crée un montage Memories Recap automatique avec transitions douces pour mes souvenirs',
  },
  {
    id: 'camera_roll',
    number: 9,
    category: 'photo_dumps',
    visualArchetype: 'camera_roll_scroll',
    name: 'Camera Roll',
    tagline: 'Simule le défilement rapide de la pellicule de votre téléphone.',
    biasLabel: 'Curiosité par Micro-aperçus',
    biasExplanation: 'La vitesse d’apparition donne envie de voir chaque cliché s’arrêter.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 0.9,
    transitionPattern: ['push', 'slide', 'push'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Défilement pellicule rapide',
    defaultMusicId: 'mus_6',
    accentColor: '#3b82f6',
    secondaryColor: '#22d3ee',
    autoPromptTemplate: 'Monte mes images en mode Camera Roll avec défilement rapide façon pellicule téléphone',
  },
  {
    id: 'quick_slides',
    number: 10,
    category: 'photo_dumps',
    visualArchetype: 'quick_flash_slides',
    name: 'Quick Slides',
    tagline: 'Diaporama ultra-rapide qui enchaîne les clichés en quelques secondes.',
    biasLabel: 'Densité Visuelle Haute',
    biasExplanation: 'Stimule l’attention par une succession rapide et nette sous 1 seconde.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 0.75,
    transitionPattern: ['white_flash', 'slide', 'zoom_in'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Diaporama ultra-rapide',
    defaultMusicId: 'mus_2',
    accentColor: '#f59e0b',
    secondaryColor: '#3b82f6',
    autoPromptTemplate: 'Enchaîne mes photos très vite avec le modèle Quick Slides en quelques secondes',
  },

  // 2. Style Rétro, Vintage et Pellicule (11-20)
  {
    id: 'retro',
    number: 11,
    category: 'retro_vintage',
    visualArchetype: 'retro_grain',
    name: 'Retro',
    tagline: 'Ajoute un grain d’image nostalgique et des bordures des années passées.',
    biasLabel: 'Familiarité Analogique',
    biasExplanation: 'Le grain texturé déclenche une chaleur visuelle rassurante.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.2,
    transitionPattern: ['fade', 'zoom_out', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Grain rétro + bordures arrondies',
    defaultMusicId: 'mus_5',
    accentColor: '#d97706',
    secondaryColor: '#fbbf24',
    autoPromptTemplate: 'Applique le modèle Retro avec grain d’image nostalgique et bordures vintage',
  },
  {
    id: 'vintage_slides',
    number: 12,
    category: 'retro_vintage',
    visualArchetype: 'vintage_slide_proj',
    name: 'Vintage Slides',
    tagline: 'Reproduit l’effet de diapositives anciennes projetées à l’écran.',
    biasLabel: 'Effet Projecteur Cinéma',
    biasExplanation: 'Le claquement visuel entre chaque diapo crée une attente rythmée.',
    aspectRatio: '16:9',
    defaultDurationPerClip: 2.5,
    transitionPattern: ['slide', 'white_flash', 'slide'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Diapositives projetées',
    defaultMusicId: 'mus_5',
    accentColor: '#eab308',
    secondaryColor: '#78350f',
    autoPromptTemplate: 'Monte mes images avec le modèle Vintage Slides façon projection de diapositives anciennes',
  },
  {
    id: 'film_roll',
    number: 13,
    category: 'retro_vintage',
    visualArchetype: 'film_roll_sprocket',
    name: 'Film Roll',
    tagline: 'Encadre vos photos dans une pellicule photo défilante avec numéros.',
    biasLabel: 'Narration Séquentielle 35mm',
    biasExplanation: 'Les repères numérotés guident l’œil d’une prise à la suivante.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.0,
    transitionPattern: ['push', 'fade', 'push'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Pellicule 35mm défilante numérotée',
    defaultMusicId: 'mus_3',
    accentColor: '#f59e0b',
    secondaryColor: '#1e293b',
    autoPromptTemplate: 'Encadre mes photos dans une pellicule défilante numérotée avec le modèle Film Roll',
  },
  {
    id: 'polaroid_frame',
    number: 14,
    category: 'retro_vintage',
    visualArchetype: 'polaroid_stack',
    name: 'Polaroid Frame',
    tagline: 'Présente chaque photo ou vidéo dans un cadre instantané blanc progressif.',
    biasLabel: 'Révélation Progressive',
    biasExplanation: 'L’apparition progressive simule le tirage instantané et capte le regard.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.4,
    transitionPattern: ['fade', 'zoom_out', 'slide'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Cadre blanc instantané incliné',
    defaultMusicId: 'mus_1',
    accentColor: '#f8fafc',
    secondaryColor: '#3b82f6',
    autoPromptTemplate: 'Affiche chaque média dans un cadre instantané blanc progressif avec Polaroid Frame',
  },
  {
    id: 'disposable_cam',
    number: 15,
    category: 'retro_vintage',
    visualArchetype: 'disposable_cam',
    name: 'Disposable Cam',
    tagline: 'Filtre appareil jetable avec légère fuite de lumière et dateur orange.',
    biasLabel: 'Brut & Spontané',
    biasExplanation: 'Les fuites de lumière chaleureuses rendent la scène vivante et intime.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.9,
    transitionPattern: ['white_flash', 'fade', 'zoom_in'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Flash jetable + dateur orange',
    defaultMusicId: 'mus_5',
    accentColor: '#fb923c',
    secondaryColor: '#facc15',
    autoPromptTemplate: 'Applique le rendu Disposable Cam avec fuite de lumière et dateur orange',
  },
  {
    id: 'camcorder_90s',
    number: 16,
    category: 'retro_vintage',
    visualArchetype: 'camcorder_90s',
    name: '90s Camcorder',
    tagline: 'Recrée le rendu caméscope années 90 avec l’heure et le voyant REC.',
    biasLabel: 'Immersion Documentaire',
    biasExplanation: 'Le viseur REC donne immédiatement l’impression de vivre la scène en direct.',
    aspectRatio: '4:5',
    defaultDurationPerClip: 2.3,
    transitionPattern: ['fade', 'zoom_in', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Viseur REC 90s + horodatage',
    defaultMusicId: 'mus_3',
    accentColor: '#ef4444',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Donne à mes vidéos le style 90s Camcorder avec horodatage et indicateur REC à l’écran',
  },
  {
    id: 'vhs_montage',
    number: 17,
    category: 'retro_vintage',
    visualArchetype: 'vhs_analog',
    name: 'VHS Montage',
    tagline: 'Effet cassette analogique, couleurs saturées et légères interférences.',
    biasLabel: 'Rupture Texturée',
    biasExplanation: 'Les micro-interférences analogiques captent l’attention entre chaque coupe.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.8,
    transitionPattern: ['whip_pan', 'white_flash', 'fade'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Scanlines VHS + aberration RVB',
    defaultMusicId: 'mus_4',
    accentColor: '#60A5FA',
    secondaryColor: '#22d3ee',
    autoPromptTemplate: 'Crée un VHS Montage avec look cassette analogique, couleurs saturées et scanlines',
  },
  {
    id: 'old_film',
    number: 18,
    category: 'retro_vintage',
    visualArchetype: 'old_film_sepia',
    name: 'Old Film',
    tagline: 'Effet vieux film noir et blanc ou sépia avec rayures et scintillement.',
    biasLabel: 'Contraste Dramatique',
    biasExplanation: 'Le monochrome sépia concentre toute l’attention sur les expressions et formes.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.5,
    transitionPattern: ['fade', 'fade', 'zoom_in'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Sépia / N&B + rayures cinétiques',
    defaultMusicId: 'mus_4',
    accentColor: '#a8a29e',
    secondaryColor: '#d6d3d1',
    autoPromptTemplate: 'Monte mes plans avec le style Old Film en sépia/noir et blanc et grain ancien',
  },
  {
    id: 'kodak_vibes',
    number: 19,
    category: 'retro_vintage',
    visualArchetype: 'kodak_warm',
    name: 'Kodak Vibes',
    tagline: 'Tons chauds, contrastes doux et esthétique de pellicule argentique.',
    biasLabel: 'Chaleur Argentique',
    biasExplanation: 'Les jaunes dorés et noirs adoucis valorisent les peaux et les paysages.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.1,
    transitionPattern: ['fade', 'slide', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Étalonnage argentique doré',
    defaultMusicId: 'mus_5',
    accentColor: '#eab308',
    secondaryColor: '#ea580c',
    autoPromptTemplate: 'Applique l’esthétique argentique chaude et douce du modèle Kodak Vibes',
  },
  {
    id: 'nostalgia',
    number: 20,
    category: 'retro_vintage',
    visualArchetype: 'nostalgia_gold',
    name: 'Nostalgia',
    tagline: 'Rythme lent, fondus enchaînés doux et teintes dorées émotionnelles.',
    biasLabel: 'Ancrage Émotionnel Lent',
    biasExplanation: 'Ralentit le tempo visuel pour laisser l’émotion s’installer durablement.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 3.0,
    transitionPattern: ['fade', 'zoom_out', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Fondus dorés émotionnels',
    defaultMusicId: 'mus_1',
    accentColor: '#fbbf24',
    secondaryColor: '#f59e0b',
    autoPromptTemplate: 'Assemble un film doux et doré avec le modèle Nostalgia et fondus enchaînés lents',
  },

  // 3. Transitions Dynamiques et Rythmées - Beat Sync (21-30)
  {
    id: 'beat_sync',
    number: 21,
    category: 'beat_sync',
    visualArchetype: 'beat_waveform',
    name: 'Beat Sync',
    tagline: 'Cale automatiquement chaque coupe sur les temps forts de la musique.',
    biasLabel: 'Entraînement Rythmique',
    biasExplanation: 'La synchronisation image-tempo maintient l’attention sans décrochage.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.35,
    transitionPattern: ['push', 'whip_pan', 'zoom_in'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Coupes calées sur les beats',
    defaultMusicId: 'mus_6',
    accentColor: '#2563EB',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Cale mes images et clips sur la musique avec le modèle Beat Sync',
  },
  {
    id: 'shot_hot',
    number: 22,
    category: 'beat_sync',
    visualArchetype: 'shot_hot_zoom',
    name: 'Shot Hot',
    tagline: 'Transitions très rapides avec effets de flash et zooms dynamiques.',
    biasLabel: 'Pic d’Impact Visuel',
    biasExplanation: 'Flashs brefs + zooms déclenchent une réorientation immédiate du regard.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.0,
    transitionPattern: ['white_flash', 'zoom_in', 'whip_pan'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Flashs rapides + zooms d’attaque',
    defaultMusicId: 'mus_2',
    accentColor: '#f43f5e',
    secondaryColor: '#facc15',
    autoPromptTemplate: 'Crée un montage percutant Shot Hot avec flashs et zooms dynamiques rapides',
  },
  {
    id: 'velocity_edit',
    number: 23,
    category: 'beat_sync',
    visualArchetype: 'velocity_curve',
    name: 'Velocity Edit',
    tagline: 'Fait varier la vitesse : ralentis fluides puis accélérations brusques.',
    biasLabel: 'Contraste de Vitesse',
    biasExplanation: 'Les variations de vélocité sur le tempo brisent la monotonie visuelle.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.4,
    transitionPattern: ['zoom_in', 'whip_pan', 'zoom_out'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Speed ramps sur le rythme',
    defaultMusicId: 'mus_6',
    accentColor: '#06b6d4',
    secondaryColor: '#3b82f6',
    autoPromptTemplate: 'Applique un montage Velocity Edit avec ralentis suivis d’accélérations sur le rythme',
  },
  {
    id: 'zoom_transition',
    number: 24,
    category: 'beat_sync',
    visualArchetype: 'zoom_tunnel',
    name: 'Zoom Transition',
    tagline: 'Enchaîne les plans par des zooms avant ou arrière très fluides.',
    biasLabel: 'Attraction Focale',
    biasExplanation: 'Le tunnel de zoom attire continuellement l’œil vers le centre de l’image.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.5,
    transitionPattern: ['zoom_in', 'zoom_out', 'zoom_in'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Enchaînements Zoom In / Out fluides',
    defaultMusicId: 'mus_2',
    accentColor: '#3b82f6',
    secondaryColor: '#818cf8',
    autoPromptTemplate: 'Relie mes séquences par des zooms avant et arrière fluides avec Zoom Transition',
  },
  {
    id: 'flash_cut',
    number: 25,
    category: 'beat_sync',
    visualArchetype: 'flash_white_cut',
    name: 'Flash Cut',
    tagline: 'Insère de courts flashs blancs entre chaque changement d’image.',
    biasLabel: 'Micro-choc Lumineux',
    biasExplanation: 'Chaque flash marque une coupe nette qui relance l’alerte visuelle.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.25,
    transitionPattern: ['white_flash', 'white_flash', 'zoom_in'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Flash blanc punchy sur chaque coupe',
    defaultMusicId: 'mus_2',
    accentColor: '#ffffff',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Insère des flashs blancs courts entre chaque plan avec le modèle Flash Cut',
  },
  {
    id: 'shake_edit',
    number: 26,
    category: 'beat_sync',
    visualArchetype: 'shake_impact',
    name: 'Shake Edit',
    tagline: 'Fait vibrer l’écran à chaque impact sonore ou transition.',
    biasLabel: 'Énergie Cinétique',
    biasExplanation: 'La micro-secousse donne un poids physique aux basses et impacts.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.3,
    transitionPattern: ['whip_pan', 'zoom_in', 'push'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Vibration d’impact sur transition',
    defaultMusicId: 'mus_6',
    accentColor: '#ef4444',
    secondaryColor: '#f59e0b',
    autoPromptTemplate: 'Monte avec Shake Edit pour ajouter des impacts vibrants à chaque transition sonore',
  },
  {
    id: 'dynamic_flip',
    number: 27,
    category: 'beat_sync',
    visualArchetype: 'dynamic_flip_card',
    name: 'Dynamic Flip',
    tagline: 'Fait pivoter ou retourner l’écran pour passer d’un média à l’autre.',
    biasLabel: 'Effet Révélation Recto/Verso',
    biasExplanation: 'Le basculement géométrique suggère un dévoilement immédiat.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.6,
    transitionPattern: ['masking', 'slide', 'push'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Pivots et retournements fluides',
    defaultMusicId: 'mus_3',
    accentColor: '#6366f1',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Passe d’un média à l’autre avec des rotations fluides grâce à Dynamic Flip',
  },
  {
    id: 'glitch_cut',
    number: 28,
    category: 'beat_sync',
    visualArchetype: 'glitch_slice',
    name: 'Glitch Cut',
    tagline: 'Utilise des distorsions numériques rapides en guise de transitions.',
    biasLabel: 'Rupture Numérique',
    biasExplanation: 'L’accroc visuel numérique attire instantanément l’attention des natifs du digital.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.2,
    transitionPattern: ['whip_pan', 'white_flash', 'zoom_in'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Distorsions RGB rapides',
    defaultMusicId: 'mus_6',
    accentColor: '#22d3ee',
    secondaryColor: '#ec4899',
    autoPromptTemplate: 'Enchaîne mes plans avec des distorsions rapides du modèle Glitch Cut',
  },
  {
    id: 'fast_montage',
    number: 29,
    category: 'beat_sync',
    visualArchetype: 'fast_cut_bars',
    name: 'Fast Montage',
    tagline: 'Montage nerveux avec des clips d’une demi-seconde à une seconde max.',
    biasLabel: 'Haute Rétention 0.6s',
    biasExplanation: 'Enchaînement ultra-serré qui empêche l’ennui dès la 1ère seconde.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 0.75,
    transitionPattern: ['push', 'zoom_in', 'white_flash'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Coupes nerveuses < 1 seconde',
    defaultMusicId: 'mus_2',
    accentColor: '#2563eb',
    secondaryColor: '#facc15',
    autoPromptTemplate: 'Crée un Fast Montage très nerveux avec coupes rapides de moins d’une seconde',
  },
  {
    id: 'spin_transition',
    number: 30,
    category: 'beat_sync',
    visualArchetype: 'spin_vortex',
    name: 'Spin Transition',
    tagline: 'Crée un effet de rotation tourbillon rapide entre deux vidéos.',
    biasLabel: 'Mouvement Circulaire',
    biasExplanation: 'Le tourbillon entraîne fluidement le regard dans le plan suivant.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.5,
    transitionPattern: ['whip_pan', 'zoom_out', 'zoom_in'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Tourbillon rapide entre plans',
    defaultMusicId: 'mus_6',
    accentColor: '#a855f7',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Enchaîne mes vidéos par rotation tourbillon avec le modèle Spin Transition',
  },

  // 4. Collages et Multi-écrans - Split Screen (31-40)
  {
    id: 'photo_collage',
    number: 31,
    category: 'collages_split',
    visualArchetype: 'photo_grid_collage',
    name: 'Photo Collage',
    tagline: 'Rassemble plusieurs photos sur un même écran selon une grille dynamique.',
    biasLabel: 'Vue d’Ensemble Immédiate',
    biasExplanation: 'Multiplie la richesse visuelle dans un seul regard.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.2,
    transitionPattern: ['slide', 'masking', 'fade'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Grille photo multi-cases',
    defaultMusicId: 'mus_1',
    accentColor: '#3b82f6',
    secondaryColor: '#60a5fa',
    autoPromptTemplate: 'Rassemble mes clichés en grille dynamique avec le modèle Photo Collage',
  },
  {
    id: 'grid_template',
    number: 32,
    category: 'collages_split',
    visualArchetype: 'animated_grid_3x3',
    name: 'Grid Template',
    tagline: 'Grille carrée ou rectangulaire où chaque case s’anime à tour de rôle.',
    biasLabel: 'Effet Domino Visuel',
    biasExplanation: 'L’animation séquentielle des cases garde le spectateur attentif à chaque cellule.',
    aspectRatio: '1:1',
    defaultDurationPerClip: 1.8,
    transitionPattern: ['push', 'slide', 'zoom_in'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Cases animées séquentiellement',
    defaultMusicId: 'mus_3',
    accentColor: '#0ea5e9',
    secondaryColor: '#818cf8',
    autoPromptTemplate: 'Anime mes médias case par case dans une grille avec Grid Template',
  },
  {
    id: 'split_screen',
    number: 33,
    category: 'collages_split',
    visualArchetype: 'split_screen_3',
    name: 'Split Screen',
    tagline: 'Divise l’écran en 2 ou 3 parties pour montrer plusieurs actions ensemble.',
    biasLabel: 'Parallélisme Cognitif',
    biasExplanation: 'Maintient l’intérêt en confrontant deux ou trois actions simultanées.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.5,
    transitionPattern: ['masking', 'slide', 'push'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Écran scindé en 2 ou 3 bandes',
    defaultMusicId: 'mus_2',
    accentColor: '#2563eb',
    secondaryColor: '#22d3ee',
    autoPromptTemplate: 'Divise l’écran pour montrer mes scènes simultanément avec Split Screen',
  },
  {
    id: 'scrapbook',
    number: 34,
    category: 'collages_split',
    visualArchetype: 'scrapbook_tape',
    name: 'Scrapbook',
    tagline: 'Album collé avec rubans adhésifs graphiques, ombres portées et découpes.',
    biasLabel: 'Esthétique Fait-Main',
    biasExplanation: 'Les textures papier/ruban créent un lien affectif fort et artisanal.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.2,
    transitionPattern: ['slide', 'fade', 'zoom_out'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Ruban adhésif + découpes papier',
    defaultMusicId: 'mus_5',
    accentColor: '#fbbf24',
    secondaryColor: '#f472b6',
    autoPromptTemplate: 'Compose un album créatif avec rubans et ombres portées grâce au modèle Scrapbook',
  },
  {
    id: 'torn_paper',
    number: 35,
    category: 'collages_split',
    visualArchetype: 'torn_paper_edge',
    name: 'Torn Paper',
    tagline: 'Les photos apparaissent révélées derrière du papier déchiré.',
    biasLabel: 'Effet Couche Révélée',
    biasExplanation: 'La bordure déchirée attire l’œil vers la photo dissimulée dessous.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.0,
    transitionPattern: ['masking', 'white_flash', 'slide'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Révélation derrière papier déchiré',
    defaultMusicId: 'mus_3',
    accentColor: '#e2e8f0',
    secondaryColor: '#2563eb',
    autoPromptTemplate: 'Révèle mes photos derrière des découpes de papier déchiré avec Torn Paper',
  },
  {
    id: 'magazine_cover',
    number: 36,
    category: 'collages_split',
    visualArchetype: 'magazine_cover',
    name: 'Magazine Cover',
    tagline: 'Met en scène vos photos avec titres éditoriaux façon une de magazine.',
    biasLabel: 'Prestige Éditorial',
    biasExplanation: 'La typographie éditoriale confère immédiatement une stature iconique au sujet.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.4,
    transitionPattern: ['zoom_in', 'fade', 'slide'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Titres éditoriaux grand format',
    defaultMusicId: 'mus_4',
    accentColor: '#f43f5e',
    secondaryColor: '#f8fafc',
    autoPromptTemplate: 'Mets en une mes photos avec titres éditoriaux grâce au modèle Magazine Cover',
  },
  {
    id: '3d_tween',
    number: 37,
    category: 'collages_split',
    visualArchetype: 'tween_3d_depth',
    name: '3D Tween',
    tagline: 'Profondeur, inclinaison et rotation 3D fluide entre les images.',
    biasLabel: 'Illusion de Profondeur',
    biasExplanation: 'La perspective Z en mouvement crée une sensation premium immersive.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.8,
    transitionPattern: ['zoom_in', 'whip_pan', 'zoom_out'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Plans inclinés en rotation 3D',
    defaultMusicId: 'mus_6',
    accentColor: '#6366f1',
    secondaryColor: '#22d3ee',
    autoPromptTemplate: 'Enchaîne mes images avec inclinaisons et profondeur 3D grâce au modèle 3D Tween',
  },
  {
    id: 'moodboard',
    number: 38,
    category: 'collages_split',
    visualArchetype: 'moodboard_free',
    name: 'Moodboard',
    tagline: 'Assemble vos visuels dans une mise en page libre façon tableau d’inspiration.',
    biasLabel: 'Association Visuelle Libre',
    biasExplanation: 'Valorise une direction artistique cohérente en un seul coup d’œil.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.3,
    transitionPattern: ['fade', 'slide', 'zoom_out'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Tableau d’inspiration modulable',
    defaultMusicId: 'mus_1',
    accentColor: '#93c5fd',
    secondaryColor: '#c4b5fd',
    autoPromptTemplate: 'Dispose mes visuels en tableau d’inspiration créatif avec le modèle Moodboard',
  },
  {
    id: 'frame_collage',
    number: 39,
    category: 'collages_split',
    visualArchetype: 'stacked_frames',
    name: 'Frame Collage',
    tagline: 'Superpose plusieurs cadres photo qui s’empilent progressivement.',
    biasLabel: 'Accumulation Progressive',
    biasExplanation: 'Chaque nouveau cadre qui se pose maintient la curiosité jusqu’au dernier.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.7,
    transitionPattern: ['push', 'fade', 'zoom_out'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Cadres superposés en cascade',
    defaultMusicId: 'mus_5',
    accentColor: '#38bdf8',
    secondaryColor: '#f8fafc',
    autoPromptTemplate: 'Empile progressivement mes photos en cadres superposés avec Frame Collage',
  },
  {
    id: 'dual_view',
    number: 40,
    category: 'collages_split',
    visualArchetype: 'dual_comparison',
    name: 'Dual View',
    tagline: 'Affiche deux médias côte à côte ou superposés pour comparer facilement.',
    biasLabel: 'Contraste Avant / Après',
    biasExplanation: 'La comparaison directe en miroir rend l’écart évident dès la 1ère seconde.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.6,
    transitionPattern: ['masking', 'fade', 'slide'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Double écran comparatif',
    defaultMusicId: 'mus_3',
    accentColor: '#0ea5e9',
    secondaryColor: '#10b981',
    autoPromptTemplate: 'Compare deux médias côte à côte ou haut/bas avec le modèle Dual View',
  },

  // 5. Thématiques (41-50)
  {
    id: 'love_template',
    number: 41,
    category: 'thematiques',
    visualArchetype: 'love_glow',
    name: 'Love Template',
    tagline: 'Transitions douces, halos lumineux et cadence romantique.',
    biasLabel: 'Chaleur Affective',
    biasExplanation: 'Lumière douce et cadence apaisée pour amplifier les souvenirs tendres.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.5,
    transitionPattern: ['fade', 'zoom_in', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Halos doux romantiques',
    defaultMusicId: 'mus_5',
    accentColor: '#fb7185',
    secondaryColor: '#fda4af',
    autoPromptTemplate: 'Crée un montage romantique tout en douceur avec le modèle Love Template',
  },
  {
    id: 'couple_recap',
    number: 42,
    category: 'thematiques',
    visualArchetype: 'couple_duo',
    name: 'Couple Recap',
    tagline: 'Rétrospective de vos moments complices avec focus central et fluidité.',
    biasLabel: 'Récit à Deux',
    biasExplanation: 'Met en scène une trajectoire commune mémorable du premier au dernier plan.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.3,
    transitionPattern: ['fade', 'slide', 'zoom_out'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Diaporama duo complice',
    defaultMusicId: 'mus_5',
    accentColor: '#f472b6',
    secondaryColor: '#fb7185',
    autoPromptTemplate: 'Assemble nos meilleurs souvenirs à deux avec le modèle Couple Recap',
  },
  {
    id: 'besties',
    number: 43,
    category: 'thematiques',
    visualArchetype: 'besties_fun',
    name: 'Besties',
    tagline: 'Rythme pétillant, cadrages complices et enchaînements dynamiques entre amis.',
    biasLabel: 'Complicité & Énergie',
    biasExplanation: 'Tempo enjoué pensé pour partager des moments spontanés entre proches.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.4,
    transitionPattern: ['push', 'white_flash', 'slide'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Enchaînements festifs pétillants',
    defaultMusicId: 'mus_2',
    accentColor: '#f59e0b',
    secondaryColor: '#ec4899',
    autoPromptTemplate: 'Crée un montage complice et pétillant entre amis avec le modèle Besties',
  },
  {
    id: 'travel_diary',
    number: 44,
    category: 'thematiques',
    visualArchetype: 'travel_postcard',
    name: 'Travel Diary',
    tagline: 'Journal de voyage avec repères d’étape, panoramiques et lumière d’évasion.',
    biasLabel: 'Exploration Séquentielle',
    biasExplanation: 'Les repères géographiques transforment des photos en carnet d’aventure.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.1,
    transitionPattern: ['whip_pan', 'slide', 'fade'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Carnet de voyage panoramique',
    defaultMusicId: 'mus_3',
    accentColor: '#0ea5e9',
    secondaryColor: '#10b981',
    autoPromptTemplate: 'Raconte mon périple étape par étape comme un carnet avec Travel Diary',
  },
  {
    id: 'summer_vibes',
    number: 45,
    category: 'thematiques',
    visualArchetype: 'summer_sun',
    name: 'Summer Vibes',
    tagline: 'Teintes solaires chaudes, transitions légères et rythme estival.',
    biasLabel: 'Lumière Solaire Positive',
    biasExplanation: 'Les éclats chauds renforcent immédiatement la sensation de liberté.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.7,
    transitionPattern: ['white_flash', 'slide', 'zoom_out'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Éclats solaires estivaux',
    defaultMusicId: 'mus_5',
    accentColor: '#facc15',
    secondaryColor: '#fb923c',
    autoPromptTemplate: 'Donne une touche solaire et estivale à mes médias avec Summer Vibes',
  },
  {
    id: 'birthday_recap',
    number: 46,
    category: 'thematiques',
    visualArchetype: 'birthday_confetti',
    name: 'Birthday Recap',
    tagline: 'Cadence festive avec éclats lumineux pour résumer un anniversaire.',
    biasLabel: 'Célébration Rythmée',
    biasExplanation: 'Ouvre sur un instant festif fort puis déroule les sourires marquants.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.6,
    transitionPattern: ['white_flash', 'zoom_in', 'push'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Célébration festive lumineuse',
    defaultMusicId: 'mus_2',
    accentColor: '#a855f7',
    secondaryColor: '#facc15',
    autoPromptTemplate: 'Monte un souvenir festif d’anniversaire avec le modèle Birthday Recap',
  },
  {
    id: 'night_out',
    number: 47,
    category: 'thematiques',
    visualArchetype: 'night_neon',
    name: 'Night Out',
    tagline: 'Ambiance nocturne néon contrastée, flashs rapides et rythme club.',
    biasLabel: 'Contraste Néon Nocturne',
    biasExplanation: 'Valorise les lumières nocturnes et les coupes rapides au tempo.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.2,
    transitionPattern: ['white_flash', 'whip_pan', 'zoom_in'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Flashs nocturnes + halo néon',
    defaultMusicId: 'mus_6',
    accentColor: '#6366f1',
    secondaryColor: '#22d3ee',
    autoPromptTemplate: 'Monte ma soirée avec flashs rapides et lumières néon grâce à Night Out',
  },
  {
    id: 'glow_up',
    number: 48,
    category: 'thematiques',
    visualArchetype: 'glow_up_reveal',
    name: 'Glow Up',
    tagline: 'Montée progressive en tension avec révélation transformation valorisante.',
    biasLabel: 'Révélation Avant / Après',
    biasExplanation: 'Crée un suspense court suivi d’un flash d’impact sur le résultat final.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.9,
    transitionPattern: ['masking', 'white_flash', 'zoom_in'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Montée suspense + flash révélation',
    defaultMusicId: 'mus_2',
    accentColor: '#38bdf8',
    secondaryColor: '#facc15',
    autoPromptTemplate: 'Mets en scène une transformation marquante avec montée en puissance grâce à Glow Up',
  },
  {
    id: 'good_vibes',
    number: 49,
    category: 'thematiques',
    visualArchetype: 'good_vibes_bright',
    name: 'Good Vibes',
    tagline: 'Montage lumineux, positif et énergisant pour vos moments de bonne humeur.',
    biasLabel: 'Contagion Émotionnelle Positive',
    biasExplanation: 'Palette claire et transitions joyeuses qui donnent le sourire dès le début.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.8,
    transitionPattern: ['slide', 'fade', 'zoom_out'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Transitions lumineuses positives',
    defaultMusicId: 'mus_1',
    accentColor: '#34d399',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Crée un montage plein d’énergie positive avec le modèle Good Vibes',
  },
  {
    id: 'day_in_my_life',
    number: 50,
    category: 'thematiques',
    visualArchetype: 'day_in_life_clock',
    name: 'Day In My Life',
    tagline: 'Découpe narrative heure par heure de votre journée avec repères visuels.',
    biasLabel: 'Fil Chronologique Immersif',
    biasExplanation: 'Les repères horaires créent un fil conducteur intuitif du matin au soir.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.0,
    transitionPattern: ['push', 'fade', 'slide'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Chronologie heure par heure',
    defaultMusicId: 'mus_1',
    accentColor: '#60a5fa',
    secondaryColor: '#818cf8',
    autoPromptTemplate: 'Structure ma journée du matin au soir avec repères horaires grâce à Day In My Life',
  },

  // 6. Nouveaux Modèles Pro inspirés du design et montage moderne (51-56)
  {
    id: 'kinetic_typography',
    number: 51,
    planTier: 'pro',
    category: 'beat_sync',
    visualArchetype: 'kinetic_type_pro',
    name: 'Kinetic Typography',
    tagline: 'Gros mots-clés animés mot par mot synchronisés sur la voix et les impacts.',
    biasLabel: 'Saillance Typographique',
    biasExplanation: 'Des mots géants rythmés ancrent le message clé même sans activer le son.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.5,
    transitionPattern: ['push', 'white_flash', 'zoom_in'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Typo cinétique mot à mot + flashs',
    defaultMusicId: 'mus_2',
    accentColor: '#facc15',
    secondaryColor: '#2563eb',
    autoPromptTemplate: 'Crée un montage Kinetic Typography avec mots-clés géants synchronisés sur le rythme',
  },
  {
    id: 'avant_apres_slider',
    number: 52,
    planTier: 'pro',
    category: 'collages_split',
    visualArchetype: 'before_after_slider',
    name: 'Avant / Après Slider',
    tagline: 'Ligne de balayage centrale glissante qui révèle la transformation en direct.',
    biasLabel: 'Effet Preuve Visuelle',
    biasExplanation: 'Le curseur glissant prouve l’écart avant/après sans discours superflu.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.4,
    transitionPattern: ['masking', 'slide', 'fade'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Curseur comparatif glissant',
    defaultMusicId: 'mus_3',
    accentColor: '#10b981',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Monte mes deux médias avec un curseur glissant Avant / Après Slider',
  },
  {
    id: 'mini_vlog_chapitre',
    number: 53,
    planTier: 'pro',
    category: 'thematiques',
    visualArchetype: 'mini_vlog_chapter',
    name: 'Mini-Vlog Chapitré',
    tagline: 'Cartes de chapitres numérotées et barre de progression en haut d’écran.',
    biasLabel: 'Effet Zeigarnik Séquentiel',
    biasExplanation: 'La barre de progression incite le spectateur à rester jusqu’au dernier chapitre.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.0,
    transitionPattern: ['slide', 'fade', 'push'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Chapitres 01-02-03 + barre d’avancement',
    defaultMusicId: 'mus_1',
    accentColor: '#38bdf8',
    secondaryColor: '#818cf8',
    autoPromptTemplate: 'Découpe mon récit en Mini-Vlog Chapitré avec repères de progression',
  },
  {
    id: 'paper_cutout_reveal',
    number: 54,
    planTier: 'pro',
    category: 'collages_split',
    visualArchetype: 'paper_cutout_pro',
    name: 'Paper Cutout Reveal',
    tagline: 'Détourage papier superposé avec ombres réalistes et textures éditoriales.',
    biasLabel: 'Contraste Tactile',
    biasExplanation: 'Les découpes détachées donnent du relief immédiat à un sujet fixe.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.1,
    transitionPattern: ['masking', 'zoom_out', 'slide'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Détourage papier animé image par image',
    defaultMusicId: 'mus_5',
    accentColor: '#fb923c',
    secondaryColor: '#f8fafc',
    autoPromptTemplate: 'Anime mes visuels façon découpe papier superposée avec Paper Cutout Reveal',
  },
  {
    id: 'podcast_clip_vertical',
    number: 55,
    planTier: 'pro',
    category: 'thematiques',
    visualArchetype: 'podcast_clip_pro',
    name: 'Podcast Clip Vertical',
    tagline: 'Cadrage orateur + spectre audio animé et sous-titres haute lisibilité.',
    biasLabel: 'Autorité Conversationnelle',
    biasExplanation: 'L’onde vocale + sous-titres soulignent les phrases fortes dès la 1ère seconde.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.5,
    transitionPattern: ['cut', 'zoom_in', 'fade'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Orateur centré + waveform vocale',
    defaultMusicId: 'mus_4',
    accentColor: '#2563eb',
    secondaryColor: '#34d399',
    autoPromptTemplate: 'Formate mon extrait en Podcast Clip Vertical avec waveform et sous-titres lisibles',
  },
  {
    id: 'carrousel_educatif',
    number: 56,
    planTier: 'pro',
    category: 'photo_dumps',
    visualArchetype: 'edu_carousel_pro',
    name: 'Carrousel Éducatif',
    tagline: 'Fiches claires numérotées étape par étape avec flèches visuelles animées.',
    biasLabel: 'Fluidité Pédagogique',
    biasExplanation: 'Structure 1 idée par plan pour maximiser la mémorisation et l’enregistrement.',
    aspectRatio: '4:5',
    defaultDurationPerClip: 2.3,
    transitionPattern: ['slide', 'push', 'fade'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Fiches glissantes étape par étape',
    defaultMusicId: 'mus_1',
    accentColor: '#60a5fa',
    secondaryColor: '#a78bfa',
    autoPromptTemplate: 'Présente mes étapes en fiches claires avec le modèle Carrousel Éducatif',
  },

  // 7. Modèles Exclusifs Ultra (57-66) — davantage de modèles avancés dans l'offre Ultra
  {
    id: 'parallax_3d_camera',
    number: 57,
    planTier: 'ultra',
    category: 'collages_split',
    visualArchetype: 'parallax_3d_ultra',
    name: '3D Parallax Camera',
    tagline: 'Sépare sujet et arrière-plan avec mouvement de caméra 3D et flou optique.',
    biasLabel: 'Immersion Spatiale 3D',
    biasExplanation: 'La parallaxe entre premier plan et décor crée un relief spectaculaire immédiat.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.0,
    transitionPattern: ['zoom_in', 'whip_pan', 'zoom_out'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Caméra 3D multi-plans + bokeh',
    defaultMusicId: 'mus_3',
    accentColor: '#38bdf8',
    secondaryColor: '#6366f1',
    autoPromptTemplate: 'Applique une caméra 3D multi-plans avec effet de profondeur grâce à 3D Parallax Camera',
  },
  {
    id: 'seamless_match_cut',
    number: 58,
    planTier: 'ultra',
    category: 'beat_sync',
    visualArchetype: 'seamless_match_ultra',
    name: 'Seamless Match Cut',
    tagline: 'Enchaîne deux scènes différentes autour d’un point géométrique commun.',
    biasLabel: 'Continuité Hypnotique',
    biasExplanation: 'L’alignement exact entre deux objets trompe l’œil et double la rétention.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.4,
    transitionPattern: ['whip_pan', 'zoom_in', 'masking'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Raccords géométriques invisibles',
    defaultMusicId: 'mus_6',
    accentColor: '#22d3ee',
    secondaryColor: '#2563eb',
    autoPromptTemplate: 'Enchaîne mes plans par raccords visuels invisibles avec Seamless Match Cut',
  },
  {
    id: 'documentaire_editorial',
    number: 59,
    planTier: 'ultra',
    category: 'collages_split',
    visualArchetype: 'editorial_doc_ultra',
    name: 'Documentaire Éditorial',
    tagline: 'Surlignage animé de preuves, gros plans de texte et transitions papier presse.',
    biasLabel: 'Crédibilité d’Enquête',
    biasExplanation: 'Le surligneur fluo + zoom documentaire rendent chaque fait irréfutable.',
    aspectRatio: '16:9',
    defaultDurationPerClip: 2.5,
    transitionPattern: ['zoom_in', 'masking', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Surlignage fluo + dossiers presse',
    defaultMusicId: 'mus_4',
    accentColor: '#facc15',
    secondaryColor: '#94a3b8',
    autoPromptTemplate: 'Monte mes éléments façon enquête journalistique avec Documentaire Éditorial',
  },
  {
    id: 'bento_grid_motion',
    number: 60,
    planTier: 'ultra',
    category: 'collages_split',
    visualArchetype: 'bento_motion_ultra',
    name: 'Bento Grid Motion',
    tagline: 'Tuiles modulaires façon tableau de bord qui s’ouvrent et zooment en cascade.',
    biasLabel: 'Clarté Systémique',
    biasExplanation: 'Organise chiffres, visuels et bénéfices dans une architecture moderne ultra lisible.',
    aspectRatio: '16:9',
    defaultDurationPerClip: 2.1,
    transitionPattern: ['push', 'slide', 'zoom_in'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Grille modulaire animée 4 tuiles',
    defaultMusicId: 'mus_3',
    accentColor: '#2563eb',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Organise mes visuels et textes en tuiles animées avec Bento Grid Motion',
  },
  {
    id: 'hyperlapse_ville',
    number: 61,
    planTier: 'ultra',
    category: 'thematiques',
    visualArchetype: 'hyperlapse_city_ultra',
    name: 'Hyperlapse Ville',
    tagline: 'Accélération fluide avec traînées lumineuses nocturnes et stabilisation dynamique.',
    biasLabel: 'Vitesse & Élan Urbain',
    biasExplanation: 'Les traînées de lumière guident le spectateur au cœur de l’action.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.1,
    transitionPattern: ['whip_pan', 'zoom_in', 'push'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Motion trails + vitesse fluide',
    defaultMusicId: 'mus_6',
    accentColor: '#0ea5e9',
    secondaryColor: '#f59e0b',
    autoPromptTemplate: 'Donne une sensation de vitesse urbaine fluide avec Hyperlapse Ville',
  },
  {
    id: 'neon_beat_drop',
    number: 62,
    planTier: 'ultra',
    category: 'beat_sync',
    visualArchetype: 'neon_beat_drop_ultra',
    name: 'Neon Beat Drop',
    tagline: 'Montée progressive avant impact suivie d’une onde néon synchronisée sur le drop.',
    biasLabel: 'Tension → Libération',
    biasExplanation: 'Prépare le cerveau à un pic visuel exact au moment de l’explosion musicale.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.2,
    transitionPattern: ['white_flash', 'zoom_in', 'whip_pan'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Build-up + onde néon sur drop',
    defaultMusicId: 'mus_6',
    accentColor: '#ec4899',
    secondaryColor: '#22d3ee',
    autoPromptTemplate: 'Synchronise une montée progressive puis un impact néon sur le drop avec Neon Beat Drop',
  },
  {
    id: 'cinematic_letterbox_239',
    number: 63,
    planTier: 'ultra',
    category: 'retro_vintage',
    visualArchetype: 'cinema_scope_ultra',
    name: 'Cinematic Letterbox 2.39',
    tagline: 'Bandes cinéma anamorphiques, halos optiques et étalonnage film grand écran.',
    biasLabel: 'Aura Cinématographique',
    biasExplanation: 'Le ratio 2.39:1 élève instantanément la valeur perçue de chaque séquence.',
    aspectRatio: '16:9',
    defaultDurationPerClip: 2.8,
    transitionPattern: ['fade', 'zoom_out', 'fade'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Scope 2.39:1 + lens flare discret',
    defaultMusicId: 'mus_4',
    accentColor: '#f59e0b',
    secondaryColor: '#0ea5e9',
    autoPromptTemplate: 'Transforme mes séquences en film grand écran avec Cinematic Letterbox 2.39',
  },
  {
    id: 'morphing_liquide',
    number: 64,
    planTier: 'ultra',
    category: 'beat_sync',
    visualArchetype: 'liquid_morph_ultra',
    name: 'Morphing Liquide',
    tagline: 'Transitions fluides par ondulation organique et distorsion soyeuse entre clips.',
    biasLabel: 'Fluidité Organique',
    biasExplanation: 'Élimine toute coupure sèche grâce à une vague visuelle continue.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.6,
    transitionPattern: ['masking', 'fade', 'zoom_in'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Ondulation fluide inter-plans',
    defaultMusicId: 'mus_5',
    accentColor: '#818cf8',
    secondaryColor: '#34d399',
    autoPromptTemplate: 'Relie mes médias par ondes fluides avec le modèle Morphing Liquide',
  },
  {
    id: 'product_hero_360',
    number: 65,
    planTier: 'ultra',
    category: 'thematiques',
    visualArchetype: 'product_hero_360_ultra',
    name: 'Product Hero 360',
    tagline: 'Mise en scène studio avec socle lumineux, étiquettes bénéfices et zoom macro.',
    biasLabel: 'Désirabilité Produit',
    biasExplanation: 'Associe éclairage studio et micro-détails pour déclencher l’envie d’achat.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.9,
    transitionPattern: ['zoom_in', 'slide', 'white_flash'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Studio produit + callouts animés',
    defaultMusicId: 'mus_3',
    accentColor: '#38bdf8',
    secondaryColor: '#facc15',
    autoPromptTemplate: 'Sublime mon produit façon publicité studio avec Product Hero 360',
  },
  {
    id: 'hook_viral_3s',
    number: 66,
    planTier: 'ultra',
    category: 'beat_sync',
    visualArchetype: 'hook_3sec_viral_ultra',
    name: 'Hook Viral 3 Secondes',
    tagline: 'Ouverture choc 0–3s multi-angles avec alerte visuelle et rupture rythmique.',
    biasLabel: 'Rétention Critique 0–3s',
    biasExplanation: 'Maximise le taux d’arrêt du scroll dès les 3 premières secondes de lecture.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.15,
    transitionPattern: ['white_flash', 'whip_pan', 'zoom_in'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Accroche 3s + triple coupe dynamique',
    defaultMusicId: 'mus_2',
    accentColor: '#f43f5e',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Construis une accroche irrésistible dès 0–3s avec Hook Viral 3 Secondes',
  },

  // 8. Styles d'animation illustrés (67-78)
  {
    id: 'anim_pixel_art',
    number: 67,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_pixel_art',
    name: 'Pixel art rétro',
    tagline: 'Rendu 16 bits chaleureux aux pixels nets, inspiré des jeux classiques.',
    biasLabel: 'Nostalgie ludique',
    biasExplanation: 'Le grain pixelisé attire immédiatement le regard et donne un ton mémorable.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.0,
    transitionPattern: ['cut', 'push', 'white_flash'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Animation 16 bits image par image',
    defaultMusicId: 'mus_2',
    accentColor: '#d97706',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: 'Transforme ma vidéo dans le style d’animation Pixel art rétro 16 bits',
  },
  {
    id: 'anim_gravure_bois',
    number: 68,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_gravure_bois',
    name: 'Gravure sur bois',
    tagline: 'Traits noirs sculptés et hachures artisanales sur papier parchemin.',
    biasLabel: 'Signature éditoriale',
    biasExplanation: 'Le contraste encré crée une forte identité visuelle qui se démarque dans un fil.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.2,
    transitionPattern: ['fade', 'masking', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Hachures vivantes façon estampe',
    defaultMusicId: 'mus_4',
    accentColor: '#92400e',
    secondaryColor: '#d6d3d1',
    autoPromptTemplate: 'Applique le style d’animation Gravure sur bois avec traits encrés et parchemin',
  },
  {
    id: 'anim_vitrail',
    number: 69,
    planTier: 'ultra',
    category: 'styles_animation',
    visualArchetype: 'anim_vitrail',
    name: 'Vitrail lumineux',
    tagline: 'Panneaux de verre coloré sertis de plomb et traversés de lumière chaude.',
    biasLabel: 'Éclat lumineux',
    biasExplanation: 'La transparence des couleurs saturées capte l’attention dès la première image.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.4,
    transitionPattern: ['fade', 'zoom_in', 'fade'],
    lumetriPresetId: 'cinema_teal_orange',
    motionStyle: 'Éclats de lumière à travers le vitrail',
    defaultMusicId: 'mus_4',
    accentColor: '#0284c7',
    secondaryColor: '#f59e0b',
    autoPromptTemplate: 'Recrée ma scène dans le style d’animation Vitrail lumineux rétroéclairé',
  },
  {
    id: 'anim_origami',
    number: 70,
    planTier: 'ultra',
    category: 'styles_animation',
    visualArchetype: 'anim_origami',
    name: 'Origami plié',
    tagline: 'Décors et personnages en papier cartonné plié avec ombres naturelles.',
    biasLabel: 'Relief tactile',
    biasExplanation: 'Les plis géométriques donnent une sensation de maquette réelle très attachante.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.1,
    transitionPattern: ['masking', 'slide', 'zoom_out'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Pliages et dépliages stop-motion',
    defaultMusicId: 'mus_5',
    accentColor: '#94a3b8',
    secondaryColor: '#ef4444',
    autoPromptTemplate: 'Anime ma vidéo dans le style Origami plié en maquette papier',
  },
  {
    id: 'anim_ligne_claire',
    number: 71,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_ligne_claire',
    name: 'BD ligne claire',
    tagline: 'Contour noir net et aplats de couleurs propres façon bande dessinée.',
    biasLabel: 'Lisibilité immédiate',
    biasExplanation: 'Chaque scène reste ultra claire et expressive même regardée sans le son.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.0,
    transitionPattern: ['slide', 'push', 'cut'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Cases de BD animées en douceur',
    defaultMusicId: 'mus_1',
    accentColor: '#3b82f6',
    secondaryColor: '#f59e0b',
    autoPromptTemplate: 'Adapte ma vidéo en animation BD ligne claire aux couleurs nettes',
  },
  {
    id: 'anim_craie_tableau',
    number: 72,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_craie_tableau',
    name: 'Craie tableau noir',
    tagline: 'Dessin pastel tracé à la main sur ardoise mate avec légère poussière.',
    biasLabel: 'Pédagogie chaleureuse',
    biasExplanation: 'Le format tableau aide à retenir une explication étape par étape.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.2,
    transitionPattern: ['fade', 'masking', 'slide'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Tracé craie progressif animé',
    defaultMusicId: 'mus_5',
    accentColor: '#f472b6',
    secondaryColor: '#7dd3fc',
    autoPromptTemplate: 'Illustre ma vidéo dans le style Craie sur tableau noir dessiné à la main',
  },
  {
    id: 'anim_mosaique_romaine',
    number: 73,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_mosaique_romaine',
    name: 'Mosaïque romaine',
    tagline: 'Scène composée de petites tesselles de pierre ocre, cobalt et dorées.',
    biasLabel: 'Texture artisanale',
    biasExplanation: 'Le découpage en carreaux transforme un récit simple en fresque mémorable.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.3,
    transitionPattern: ['fade', 'zoom_out', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Assemblage progressif de tesselles',
    defaultMusicId: 'mus_4',
    accentColor: '#b45309',
    secondaryColor: '#2563eb',
    autoPromptTemplate: 'Rends ma vidéo dans le style d’animation Mosaïque romaine en tesselles',
  },
  {
    id: 'anim_film_noir',
    number: 74,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_film_noir',
    name: 'Film noir',
    tagline: 'Noir et blanc très contrasté avec rayons lumineux de stores vénitiens.',
    biasLabel: 'Tension dramatique',
    biasExplanation: 'Le jeu d’ombres concentré sur le sujet installe un suspense immédiat.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.4,
    transitionPattern: ['fade', 'white_flash', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Clair-obscur cinématographique',
    defaultMusicId: 'mus_4',
    accentColor: '#e5e7eb',
    secondaryColor: '#52525b',
    autoPromptTemplate: 'Donne à ma vidéo le style d’animation Film noir en clair-obscur',
  },
  {
    id: 'anim_encre_sumie',
    number: 75,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_encre_sumie',
    name: 'Encre sumi-e',
    tagline: 'Lavis minimaliste à l’encre noire sur papier de riz et sceau rouge.',
    biasLabel: 'Calme expressif',
    biasExplanation: 'L’espace vide autour du geste renforce l’attention sur l’idée essentielle.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.5,
    transitionPattern: ['fade', 'masking', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Coup de pinceau fluide à l’encre',
    defaultMusicId: 'mus_1',
    accentColor: '#b91c1c',
    secondaryColor: '#78716c',
    autoPromptTemplate: 'Anime ma scène dans le style Encre de Chine sumi-e sur papier de riz',
  },
  {
    id: 'anim_retrowave',
    number: 76,
    planTier: 'ultra',
    category: 'styles_animation',
    visualArchetype: 'anim_retrowave',
    name: 'Rétrowave 80s',
    tagline: 'Soleil couchant rayé, grille cyan en perspective et contours magenta.',
    biasLabel: 'Énergie synthé',
    biasExplanation: 'Les néons chauds et froids rythment fortement les vidéos musicales ou tech.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.5,
    transitionPattern: ['whip_pan', 'zoom_in', 'white_flash'],
    lumetriPresetId: 'neon_mmv',
    motionStyle: 'Glisse sur grille néon années 80',
    defaultMusicId: 'mus_6',
    accentColor: '#ec4899',
    secondaryColor: '#22d3ee',
    autoPromptTemplate: 'Passe ma vidéo en style d’animation Rétrowave années 80 avec grille néon',
  },
  {
    id: 'anim_blocs_jouet',
    number: 77,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_blocs_jouet',
    name: 'Blocs jouet',
    tagline: 'Univers lumineux de briques imbriquées façon stop-motion enfantin.',
    biasLabel: 'Capital sympathie',
    biasExplanation: 'Le rendu jouet rend n’importe quel sujet sérieux simple et plaisant à suivre.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 1.8,
    transitionPattern: ['push', 'cut', 'slide'],
    lumetriPresetId: 'studio_propre',
    motionStyle: 'Animation en briques clippées',
    defaultMusicId: 'mus_2',
    accentColor: '#eab308',
    secondaryColor: '#2563eb',
    autoPromptTemplate: 'Reconstruis ma vidéo dans le style d’animation Blocs jouet en briques',
  },
  {
    id: 'anim_feutrine_brodee',
    number: 78,
    planTier: 'pro',
    category: 'styles_animation',
    visualArchetype: 'anim_feutrine_brodee',
    name: 'Feutrine brodée',
    tagline: 'Couches de tissu doux assemblées au point de couture apparent.',
    biasLabel: 'Chaleur artisanale',
    biasExplanation: 'La texture cousue main rassure et invite à regarder la vidéo jusqu’au bout.',
    aspectRatio: '9:16',
    defaultDurationPerClip: 2.3,
    transitionPattern: ['fade', 'slide', 'fade'],
    lumetriPresetId: 'vintage_pellicule',
    motionStyle: 'Stop-motion textile tout en douceur',
    defaultMusicId: 'mus_5',
    accentColor: '#d45f4c',
    secondaryColor: '#6c9a75',
    autoPromptTemplate: 'Crée une animation dans le style Feutrine brodée aux coutures apparentes',
  },
];

export function findMatchingTemplates(
  query: string,
  category: MontageTemplateCategory | 'all' | 'ultra_exclusif' = 'all'
): ChatMontageTemplate[] {
  const q = query.trim().toLowerCase();
  return CHAT_MONTAGE_TEMPLATES.filter((tpl) => {
    if (category === 'ultra_exclusif') {
      if (tpl.planTier !== 'ultra') return false;
    } else if (category !== 'all' && tpl.category !== category) {
      return false;
    }
    if (!q) return true;
    const haystack = `${tpl.name} ${tpl.tagline} ${tpl.motionStyle} ${tpl.biasLabel} ${tpl.category} ${tpl.planTier || 'pro'}`.toLowerCase();
    return haystack.includes(q);
  });
}

export async function createDynamicTemplateWithAndrea(
  userRequest: string
): Promise<ChatMontageTemplate> {
  const clean = userRequest.trim() || 'Modèle sur mesure';
  const lower = clean.toLowerCase();

  const isFast = /(rapide|nerveu|punchy|sport|dynamique|flash|beat|rythme)/.test(lower);
  const isRetro = /(retro|rétro|vintage|ancien|90|80|film|pellicule|vhs|nostalg)/.test(lower);
  const isCollage = /(collage|grille|split|plusieurs|compar|dual|magazine|scrap)/.test(lower);
  const isWide = /(16:9|paysage|youtube|horizont)/.test(lower);

  const category: MontageTemplateCategory = isRetro
    ? 'retro_vintage'
    : isFast
    ? 'beat_sync'
    : isCollage
    ? 'collages_split'
    : /(voyage|amour|couple|soirée|fête|été|anniversaire|journée)/.test(lower)
    ? 'thematiques'
    : 'photo_dumps';

  const generatedName =
    (await generateHookWithOpenRouter(
      `Donne uniquement un nom court de 2 à 4 mots pour un modèle de montage vidéo correspondant à : "${clean}". Pas de guillemets.`
    ).catch(() => null)) ||
    clean
      .split(/\s+/)
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  const shortTitle = generatedName.replace(/["'«»]/g, '').trim().slice(0, 32) || 'Modèle Andrea';

  return {
    id: `custom_tpl_${Date.now()}`,
    category,
    visualArchetype: isRetro
      ? 'vintage_slide_proj'
      : isFast
      ? 'beat_waveform'
      : isCollage
      ? 'split_screen_3'
      : 'custom_ai_visual',
    name: shortTitle,
    tagline: `Créé sur mesure par Andrea pour : « ${clean.slice(0, 72)} ».`,
    biasLabel: isFast ? 'Accroche Cinétique' : 'Attention Personnalisée',
    biasExplanation: 'Modèle généré dynamiquement selon votre demande créative et l’architecture psychologique adaptée.',
    aspectRatio: isWide ? '16:9' : '9:16',
    defaultDurationPerClip: isFast ? 1.25 : 2.1,
    transitionPattern: isFast
      ? ['white_flash', 'zoom_in', 'whip_pan']
      : isCollage
      ? ['masking', 'slide', 'fade']
      : ['fade', 'zoom_in', 'slide'],
    lumetriPresetId: isRetro ? 'vintage_pellicule' : isFast ? 'neon_mmv' : 'cinema_teal_orange',
    motionStyle: isFast ? 'Coupes rythmées + impact' : 'Sur mesure Andrea',
    defaultMusicId: isFast ? 'mus_6' : isRetro ? 'mus_5' : 'mus_3',
    accentColor: '#3b82f6',
    secondaryColor: '#38bdf8',
    autoPromptTemplate: `Crée un montage avec mon modèle sur mesure « ${shortTitle} » : ${clean}`,
    isCustomGenerated: true,
  };
}

export interface BehavioralBiasOption {
  id: string;
  label: string;
  mechanism: string;
}

export const BEHAVIORAL_BIAS_OPTIONS: BehavioralBiasOption[] = [
  {
    id: 'curiosite',
    label: 'Biais de Curiosité',
    mechanism: 'Ouvre une boucle d’information dès 0–2s pour retenir jusqu’à la réponse.',
  },
  {
    id: 'zeigarnik',
    label: 'Effet Zeigarnik',
    mechanism: 'Progression par étapes inachevées qui pousse l’œil à découvrir la suite.',
  },
  {
    id: 'contraste',
    label: 'Contraste Perceptif',
    mechanism: 'Opposition nette avant/après ou problème/solution pour marquer la mémoire.',
  },
  {
    id: 'preuve_sociale',
    label: 'Preuve Sociale',
    mechanism: 'Met en avant des résultats observables et repères chiffrés crédibles.',
  },
  {
    id: 'ancrage',
    label: 'Ancrage Visuel',
    mechanism: 'Fixe un point focal fort au centre puis déploie le message autour.',
  },
  {
    id: 'rarete',
    label: 'Urgence Douce',
    mechanism: 'Valorise le caractère unique ou limité de l’opportunité sans agressivité.',
  },
];

export interface TimedEffectPreset {
  id: string;
  label: string;
  shortDesc: string;
  transitionType?: ClipTransitionType;
  actionKind: 'transition' | 'speed_zoom' | 'freeze' | 'hd' | 'rmbg' | 'subtitles';
}

export const TIMED_EFFECT_PRESETS: TimedEffectPreset[] = [
  { id: 'white_flash', label: 'Flash Blanc Choc', shortDesc: 'Éclat lumineux bref', transitionType: 'white_flash', actionKind: 'transition' },
  { id: 'zoom_in', label: 'Zoom Avant Impact', shortDesc: 'Rapprochement brutal', transitionType: 'zoom_in', actionKind: 'speed_zoom' },
  { id: 'whip_pan', label: 'Whip Pan Cinéma', shortDesc: 'Balayage fouetté', transitionType: 'whip_pan', actionKind: 'transition' },
  { id: 'masking', label: 'Masquage Rideau', shortDesc: 'Révélation progressive', transitionType: 'masking', actionKind: 'transition' },
  { id: 'slide', label: 'Glissement Latéral', shortDesc: 'Entrée fluide de côté', transitionType: 'slide', actionKind: 'transition' },
  { id: 'freeze', label: 'Arrêt sur Image', shortDesc: 'Fige l’action au moment clé', actionKind: 'freeze' },
  { id: 'hd', label: 'Netteté & Contraste HD', shortDesc: 'Pique l’image', actionKind: 'hd' },
  { id: 'subtitles', label: 'Sous-titres Dynamiques', shortDesc: 'Texte pop synchronisé', actionKind: 'subtitles' },
];

export interface OrderedChatMediaItem {
  id: string;
  orderIndex: number; // 1-based exact drop order
  name: string;
  kind: 'image' | 'video';
  mediaUrl: string;
  duration: number;
  transitionToNext: ClipTransitionType;
  effectLabel?: string;
}

export interface StagedAudioCue {
  id: string;
  track: OnlineMusicTrack;
  startTime: number;
  endTime: number;
  isSfx: boolean;
}

export interface StagedTimedEffect {
  id: string;
  effectId: string;
  label: string;
  atSecond: number;
}

export interface ChatMontageExecutionInput {
  prompt: string;
  orderedFiles: OrderedChatMediaItem[];
  template?: ChatMontageTemplate | null;
  biasId?: string;
  audioCues: StagedAudioCue[];
  timedEffects: StagedTimedEffect[];
  aspectRatio?: AspectRatio;
  aiParams?: Partial<AIParameters>;
}

export interface ParsedNaturalCues {
  detectedEffects: StagedTimedEffect[];
  detectedAudioRange?: { start: number; end: number };
  detectedBiasLabel?: string;
  detectedRatio?: AspectRatio;
}

export function parseTimedInstructionsFromPrompt(prompt: string): ParsedNaturalCues {
  const lower = prompt.toLowerCase();
  const detectedEffects: StagedTimedEffect[] = [];

  const atMatch = lower.match(/(?:à|a|vers)\s*(\d+(?:[.,]\d+)?)\s*(?:s|sec|secondes?)/);
  const parsedAt = atMatch ? Math.max(0, parseFloat(atMatch[1].replace(',', '.'))) : 2.0;

  if (lower.includes('flash')) {
    detectedEffects.push({ id: `nat_flash_${Date.now()}`, effectId: 'white_flash', label: 'Flash Blanc Choc', atSecond: parsedAt });
  }
  if (lower.includes('zoom')) {
    detectedEffects.push({ id: `nat_zoom_${Date.now()}`, effectId: 'zoom_in', label: 'Zoom Avant Impact', atSecond: parsedAt });
  }
  if (lower.includes('whip') || lower.includes('fouet')) {
    detectedEffects.push({ id: `nat_whip_${Date.now()}`, effectId: 'whip_pan', label: 'Whip Pan Cinéma', atSecond: parsedAt });
  }
  if (lower.includes('masqu') || lower.includes('rideau') || lower.includes('avant/après') || lower.includes('avant apres')) {
    detectedEffects.push({ id: `nat_mask_${Date.now()}`, effectId: 'masking', label: 'Masquage Rideau', atSecond: parsedAt });
  }
  if (lower.includes('fige') || lower.includes('freeze') || lower.includes('arrêt sur image')) {
    detectedEffects.push({ id: `nat_frz_${Date.now()}`, effectId: 'freeze', label: 'Arrêt sur Image', atSecond: parsedAt });
  }

  const rangeMatch = lower.match(/de\s*(\d+(?:[.,]\d+)?)\s*(?:s|sec|secondes?)?\s*(?:à|a|-|jusqu'?a|jusqu'?à)\s*(\d+(?:[.,]\d+)?)\s*(?:s|sec|secondes?)/);
  const detectedAudioRange = rangeMatch
    ? {
        start: Math.max(0, parseFloat(rangeMatch[1].replace(',', '.'))),
        end: Math.max(1, parseFloat(rangeMatch[2].replace(',', '.'))),
      }
    : undefined;

  let detectedBiasLabel: string | undefined;
  for (const b of BEHAVIORAL_BIAS_OPTIONS) {
    if (lower.includes(b.label.toLowerCase()) || lower.includes(b.id)) {
      detectedBiasLabel = b.label;
      break;
    }
  }

  let detectedRatio: AspectRatio | undefined;
  if (lower.includes('16:9') || lower.includes('paysage') || lower.includes('horizontal')) detectedRatio = '16:9';
  else if (lower.includes('1:1') || lower.includes('carré') || lower.includes('carre')) detectedRatio = '1:1';
  else if (lower.includes('4:5')) detectedRatio = '4:5';
  else if (lower.includes('9:16') || lower.includes('vertical')) detectedRatio = '9:16';

  return { detectedEffects, detectedAudioRange, detectedBiasLabel, detectedRatio };
}

function buildTimedAudioTrackClips(
  audioCues: StagedAudioCue[],
  totalDuration: number,
  template?: ChatMontageTemplate | null,
  naturalRange?: { start: number; end: number }
): AudioTrackClip[] {
  const palette = ['#3b82f6', '#2563EB', '#06b6d4', '#10b981', '#f59e0b'];
  if (audioCues.length > 0) {
    return audioCues.map((cue, idx) => {
      const url =
        cue.track.previewUrl ||
        createSynthesizedSfxUrl(
          cue.track.sfxKind || (cue.isSfx ? 'whoosh' : 'bell'),
          cue.track.freq || 280,
          Math.min(2.8, Math.max(0.8, cue.endTime - cue.startTime))
        );
      return {
        id: `chat_aud_${cue.id}_${idx}`,
        title: cue.track.title,
        artist: cue.track.artist,
        category: cue.isSfx ? 'sfx' : 'music',
        audioUrl: url,
        startTime: naturalRange && idx === 0 && cue.startTime === 0 ? naturalRange.start : cue.startTime,
        endTime: naturalRange && idx === 0 && cue.startTime === 0 ? Math.max(naturalRange.start + 1, naturalRange.end) : cue.endTime,
        duration: cue.track.duration || Math.max(1, cue.endTime - cue.startTime),
        volume: cue.isSfx ? 85 : 68,
        muted: false,
        solo: false,
        color: palette[idx % palette.length],
      };
    });
  }

  if (template) {
    const defaultTrack =
      BUILTIN_MUSIC_TRACKS.find((m) => m.id === template.defaultMusicId) || BUILTIN_MUSIC_TRACKS[0];
    const start = naturalRange?.start ?? 0;
    const end = naturalRange?.end ?? totalDuration;
    return [
      {
        id: `tpl_aud_${defaultTrack.id}`,
        title: defaultTrack.title,
        artist: defaultTrack.artist,
        category: 'music',
        audioUrl:
          defaultTrack.previewUrl ||
          createSynthesizedSfxUrl('bell', defaultTrack.freq, Math.min(2.5, totalDuration)),
        startTime: start,
        endTime: Math.max(start + 1.5, end),
        duration: totalDuration,
        volume: 62,
        muted: false,
        solo: false,
        color: template.accentColor,
      },
    ];
  }

  return [];
}

function resolveBehavioralHook(prompt: string, biasLabel: string, fallbackTopic: string): string {
  const clean = prompt.trim();
  if (biasLabel.includes('Curiosité')) {
    return `Ce détail change tout sur ${fallbackTopic.slice(0, 32)}…`;
  }
  if (biasLabel.includes('Zeigarnik')) {
    return `3 étapes décisives avant de conclure sur ${fallbackTopic.slice(0, 26)}`;
  }
  if (biasLabel.includes('Contraste')) {
    return `Avant / Après : la différence se joue ici`;
  }
  if (biasLabel.includes('Preuve')) {
    return `Chiffres & preuves concrètes : ${clean.slice(0, 34)}`;
  }
  return `L'essentiel en images : ${clean.slice(0, 38)}`;
}

/**
 * Assemble les fichiers glissés dans leur ordre exact (#1, #2, #3...)
 * avec les transitions du modèle, les effets datés à la seconde et les musiques/sons choisis.
 */
export async function assembleDraggedFilesVideo(
  input: ChatMontageExecutionInput,
  onProgress?: (status: string) => void
): Promise<{
  video: VideoGenerationResult;
  summaryText: string;
  timedEffectsLabels: string[];
  musicLabels: string[];
  biasUsed: string;
}> {
  const parsed = parseTimedInstructionsFromPrompt(input.prompt);
  const allTimedEffects = [...input.timedEffects, ...parsed.detectedEffects];
  const biasObj =
    BEHAVIORAL_BIAS_OPTIONS.find((b) => b.id === input.biasId) || BEHAVIORAL_BIAS_OPTIONS[0];
  const biasUsed = parsed.detectedBiasLabel || input.template?.biasLabel || biasObj.label;
  const aspectRatio: AspectRatio =
    parsed.detectedRatio || input.aspectRatio || input.template?.aspectRatio || '9:16';

  const foundLumetri =
    LUMETRI_PRESETS.find((l) => l.id === input.template?.lumetriPresetId)?.lumetri ||
    LUMETRI_PRESETS[1].lumetri;
  const lumetriPreset: LumetriConfig = { ...DEFAULT_LUMETRI, ...foundLumetri };

  onProgress?.(`Assemblage ordonné de ${input.orderedFiles.length} fichier(s) avec ${biasUsed}...`);

  let cursor = 0;
  const scenes: VideoScene[] = input.orderedFiles.map((item, idx) => {
    const dur = Math.max(1.2, item.duration || input.template?.defaultDurationPerClip || 2.4);
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + dur).toFixed(2));
    cursor = end;

    // Trouver si un effet daté tombe dans la fenêtre temporelle [start..end] de ce clip
    const matchingEffect = allTimedEffects.find(
      (ef) => ef.atSecond >= start && ef.atSecond <= end + 0.35
    );
    const templateTransition =
      input.template?.transitionPattern[idx % input.template.transitionPattern.length] || 'fade';

    let finalTransition: ClipTransitionType = item.transitionToNext || templateTransition;
    let isFrozen = false;
    let speed = 1;
    const clipLumetri: LumetriConfig = lumetriPreset;

    if (matchingEffect) {
      const preset = TIMED_EFFECT_PRESETS.find((p) => p.id === matchingEffect.effectId);
      if (preset?.transitionType) finalTransition = preset.transitionType;
      if (preset?.actionKind === 'freeze') isFrozen = true;
      if (preset?.actionKind === 'speed_zoom') speed = 1.25;
    }

    return {
      id: `chat_sc_${idx + 1}_${Date.now()}`,
      sceneNumber: idx + 1,
      startTime: start,
      endTime: end,
      duration: dur,
      thumbnailUrl: item.kind === 'image' ? item.mediaUrl : '',
      mediaUrl: item.mediaUrl,
      mediaType: item.kind,
      description: item.name.replace(/\.\w+$/, ''),
      cameraMovement: input.template?.motionStyle || 'Travelling fluide',
      colorGrade: biasUsed,
      transitionToNext: finalTransition,
      transitionDuration: 0.65,
      speed,
      isFrozen,
      lumetri: clipLumetri,
      transform:
        matchingEffect?.effectId === 'zoom_in'
          ? { x: 0, y: 0, scale: 118, rotation: 0, opacity: 100, anchorX: 50, anchorY: 50 }
          : { x: 0, y: 0, scale: 103, rotation: 0, opacity: 100, anchorX: 50, anchorY: 50 },
    };
  });

  const totalDuration = Math.max(2, Number(cursor.toFixed(1)));
  onProgress?.("Rédaction de l'accroche comportementale et synchronisation...");

  const llmHook = await generateHookWithOpenRouter(
    `${input.prompt || 'Montage vidéo'} (levier : ${biasUsed})`
  ).catch(() => null);
  const hookText =
    llmHook || resolveBehavioralHook(input.prompt, biasUsed, scenes[0]?.description || 'votre séquence');

  const { cues, srtContent } = await generateWhisperSubtitles(hookText, totalDuration);
  const voiceResult = await generateVoice({ text: hookText }).catch(() => ({ audioUrl: undefined }));

  const timedAudioTracks = buildTimedAudioTrackClips(
    input.audioCues,
    totalDuration,
    input.template,
    parsed.detectedAudioRange
  );

  onProgress?.('Rendu vidéo haute définition avec transitions & effets...');
  const compositedUrl = await exportCompositedMontageVideo({
    scenes,
    aspectRatio,
    texts: [
      {
        text: hookText.slice(0, 48),
        x: 50,
        y: 18,
        fontSize: 21,
        color: '#60A5FA',
        isBold: true,
        highlightColor: 'rgba(15, 23, 42, 0.78)',
        startTime: 0,
        duration: Math.min(totalDuration, 3.2),
      },
      ...allTimedEffects.map((ef) => ({
        text: ef.label.toUpperCase(),
        x: 50,
        y: 82,
        fontSize: 15,
        color: '#38bdf8',
        isBold: true,
        highlightColor: 'rgba(10, 14, 36, 0.72)',
        startTime: Math.max(0, ef.atSecond - 0.3),
        duration: 1.5,
      })),
    ],
    onProgress: (_pct, st) => onProgress?.(st),
  });

  const video: VideoGenerationResult = {
    id: `vid_ord_${Date.now()}`,
    videoUrl: compositedUrl || scenes[0]?.mediaUrl || '',
    thumbnailUrl: scenes[0]?.thumbnailUrl || compositedUrl,
    prompt: input.prompt || `Montage ordonné (${scenes.length} clips)`,
    aspectRatio,
    duration: totalDuration,
    providerUsed: 'Studio Vidéo Andrea',
    hookText,
    subtitles: cues,
    srtContent,
    audioUrl: voiceResult.audioUrl,
    timedAudioTracks,
    isCached: false,
    createdAt: Date.now(),
  };

  const timedEffectsLabels = allTimedEffects.map((e) => `${e.label} (${e.atSecond}s)`);
  const musicLabels = timedAudioTracks.map((t) => `${t.title} (${t.startTime}s→${t.endTime}s)`);
  const summaryText = `Montage assemblé dans l’ordre exact de vos **${scenes.length} fichier(s)** (${totalDuration}s · ${aspectRatio})${
    input.template ? ` avec le modèle **${input.template.name}**` : ''
  } et le levier **${biasUsed}**.\n• Ordre : ${scenes.map((s) => `#${s.sceneNumber} ${s.description}`).join(' → ')}${
    timedEffectsLabels.length ? `\n• Effets datés : ${timedEffectsLabels.join(', ')}` : ''
  }${musicLabels.length ? `\n• Audio synchronisé : ${musicLabels.join(', ')}` : ''}`;

  return { video, summaryText, timedEffectsLabels, musicLabels, biasUsed };
}

/**
 * Crée une vidéo complète DE ZÉRO en générant 3 visuels HD distincts
 * selon la requête et le biais comportemental choisi, puis compose transitions + effets + audio.
 */
export async function createVideoFromScratchWithZImage(
  input: Omit<ChatMontageExecutionInput, 'orderedFiles'>,
  onProgress?: (status: string) => void
): Promise<{
  video: VideoGenerationResult;
  summaryText: string;
  timedEffectsLabels: string[];
  musicLabels: string[];
  biasUsed: string;
}> {
  const parsed = parseTimedInstructionsFromPrompt(input.prompt);
  const allTimedEffects = [...input.timedEffects, ...parsed.detectedEffects];
  const biasObj =
    BEHAVIORAL_BIAS_OPTIONS.find((b) => b.id === input.biasId) || BEHAVIORAL_BIAS_OPTIONS[0];
  const biasUsed = parsed.detectedBiasLabel || input.template?.biasLabel || biasObj.label;
  const aspectRatio: AspectRatio =
    parsed.detectedRatio || input.aspectRatio || input.template?.aspectRatio || '9:16';

  const topic = input.prompt.trim() || 'Création visuelle haute rétention';

  const beatPrompts = [
    `High-impact opening scene for: ${topic}. Dramatic editorial lighting, bold focal point triggering curiosity, cinematic 8k composition`,
    `Dynamic middle development illustrating: ${topic}. Rich visual storytelling, vivid contrast, engaging motion composition`,
    `Memorable finale reveal for: ${topic}. Inspiring futuristic atmosphere, sharp focus, studio color grading`,
  ];

  onProgress?.('Andrea génère les 3 scènes visuelles sur mesure...');
  const generatedFrames = await Promise.all(
    beatPrompts.map((bp, idx) =>
      generateImageZImageTurbo(bp, undefined, input.aiParams).catch(() => ({
        imageUrl: null,
        modelUsed: `Scene ${idx + 1}`,
      }))
    )
  );

  const foundZImgLumetri =
    LUMETRI_PRESETS.find((l) => l.id === input.template?.lumetriPresetId)?.lumetri ||
    LUMETRI_PRESETS[1].lumetri;
  const lumetriPreset: LumetriConfig = { ...DEFAULT_LUMETRI, ...foundZImgLumetri };

  const perSceneDur = input.template?.defaultDurationPerClip || 2.5;
  const transitions = input.template?.transitionPattern || ['white_flash', 'zoom_in', 'fade'];

  let cursor = 0;
  const scenes: VideoScene[] = generatedFrames.map((res, idx) => {
    const start = Number(cursor.toFixed(1));
    const end = Number((cursor + perSceneDur).toFixed(1));
    cursor = end;
    const matchEffect = allTimedEffects.find((ef) => ef.atSecond >= start && ef.atSecond <= end + 0.35);
    const transPreset = matchEffect
      ? TIMED_EFFECT_PRESETS.find((t) => t.id === matchEffect.effectId)?.transitionType
      : undefined;

    return {
      id: `zimg_sc_${idx + 1}_${Date.now()}`,
      sceneNumber: idx + 1,
      startTime: start,
      endTime: end,
      duration: perSceneDur,
      thumbnailUrl: res.imageUrl || '',
      mediaUrl: res.imageUrl || undefined,
      mediaType: 'image',
      description: idx === 0 ? 'Accroche visuelle' : idx === 1 ? 'Développement visuel' : 'Révélation finale',
      cameraMovement: input.template?.motionStyle || 'Travelling Avant Fluide',
      colorGrade: biasUsed,
      transitionToNext: transPreset || transitions[idx % transitions.length],
      transitionDuration: 0.7,
      speed: 1,
      lumetri: lumetriPreset,
      transform: {
        x: 0,
        y: 0,
        scale: idx === 1 ? 112 : 104,
        rotation: 0,
        opacity: 100,
        anchorX: 50,
        anchorY: 50,
      },
    };
  });

  const totalDuration = Number(cursor.toFixed(1));
  onProgress?.("Création de l'accroche psychologique, voix off et sous-titres...");

  const llmHook = await generateHookWithOpenRouter(`${topic} (${biasUsed})`).catch(() => null);
  const hookText = llmHook || resolveBehavioralHook(topic, biasUsed, topic);

  const [voiceRes, subRes] = await Promise.all([
    generateVoice({ text: hookText }).catch(() => ({ audioUrl: undefined })),
    generateWhisperSubtitles(hookText, totalDuration),
  ]);

  const timedAudioTracks = buildTimedAudioTrackClips(
    input.audioCues,
    totalDuration,
    input.template || CHAT_MONTAGE_TEMPLATES[5],
    parsed.detectedAudioRange
  );

  onProgress?.('Assemblage cinématique + effets & transitions...');
  const videoUrl = await exportCompositedMontageVideo({
    scenes,
    aspectRatio,
    texts: [
      {
        text: hookText.slice(0, 46),
        x: 50,
        y: 17,
        fontSize: 22,
        color: '#60A5FA',
        isBold: true,
        highlightColor: 'rgba(11, 18, 43, 0.82)',
        startTime: 0,
        duration: 3.0,
      },
      ...allTimedEffects.map((ef) => ({
        text: ef.label,
        x: 50,
        y: 84,
        fontSize: 16,
        color: '#7dd3fc',
        isBold: true,
        highlightColor: 'rgba(11, 18, 43, 0.76)',
        startTime: Math.max(0, ef.atSecond - 0.3),
        duration: 1.5,
      })),
    ],
    onProgress: (_pct, st) => onProgress?.(st),
  });

  const timedEffectsLabels = allTimedEffects.map((e) => `${e.label} (${e.atSecond}s)`);
  const musicLabels = timedAudioTracks.map((t) => `${t.title} (${t.startTime}s→${t.endTime}s)`);

  const video: VideoGenerationResult = {
    id: `vid_zimg_${Date.now()}`,
    videoUrl: videoUrl || scenes[0]?.thumbnailUrl || '',
    thumbnailUrl: scenes[0]?.thumbnailUrl || '',
    prompt: topic,
    aspectRatio,
    duration: totalDuration,
    providerUsed: 'Moteur Vidéo Andrea',
    hookText,
    subtitles: subRes.cues,
    srtContent: subRes.srtContent,
    audioUrl: voiceRes.audioUrl,
    timedAudioTracks,
    isCached: false,
    createdAt: Date.now(),
  };

  const summaryText = `Vidéo créée **de zéro par Andrea** (${totalDuration}s · ${aspectRatio}) sur le thème « ${topic.slice(
    0,
    70
  )} » avec le levier **${biasUsed}**${
    timedEffectsLabels.length ? `\n• Effets appliqués : ${timedEffectsLabels.join(', ')}` : ''
  }${musicLabels.length ? `\n• Musique & sons : ${musicLabels.join(', ')}` : ''}.`;

  return { video, summaryText, timedEffectsLabels, musicLabels, biasUsed };
}

/**
 * Crée un Visuel Animé Interactif (cartes cliquables à révélation cognitive,
 * animations cinétiques et déclencheurs visuels attirant l'attention).
 */
export async function buildInteractiveAnimatedVisual(
  prompt: string,
  options?: {
    biasId?: string;
    aspectRatio?: AspectRatio;
    customImageUrl?: string;
    aiParams?: Partial<AIParameters>;
  },
  onProgress?: (status: string) => void
): Promise<AnimatedVisualProject> {
  const biasObj =
    BEHAVIORAL_BIAS_OPTIONS.find((b) => b.id === options?.biasId) || BEHAVIORAL_BIAS_OPTIONS[1];
  const topic = prompt.trim() || 'Présentation visuelle interactive';

  onProgress?.('Andrea compose le visuel HD et ses points d’attention animés...');
  let backdropUrl = options?.customImageUrl || '';
  if (!backdropUrl) {
    const imgRes = await generateImageZImageTurbo(
      `Ultra crisp editorial visual background for interactive presentation: ${topic}, balanced composition, rich dark sapphire depth and glowing focus highlights, zero embedded text`,
      undefined,
      options?.aiParams
    ).catch(() => ({ imageUrl: '' }));
    backdropUrl = imgRes.imageUrl || '';
  }

  const hook =
    (await generateHookWithOpenRouter(
      `Rédige un titre court d'accroche visuelle (max 10 mots) utilisant le ${biasObj.label} pour : ${topic}`
    ).catch(() => null)) || `Découvrez le mécanisme clé : ${topic.slice(0, 44)}`;

  const cleanTopic = topic
    .replace(/^(crée|génère|fais|réalise)\s+(un|une)?\s*(visuel|infographie|présentation)\s*(animé|animée|interactive|interactif)?\s*(sur|de|pour)?\s*/i, '')
    .trim() || topic;

  const hotspots: AnimatedVisualHotspot[] = [
    {
      id: 'hs_1',
      label: '01 · Point d’accroche',
      detail: `Capte le regard dans les 800 premières millisecondes via le ${biasObj.label} appliqué à « ${cleanTopic.slice(0, 45)} ».`,
      x: 24,
      y: 30,
      biasTag: 'Attention 0.8s',
      animationStyle: 'pulse',
    },
    {
      id: 'hs_2',
      label: '02 · Contraste clé',
      detail: `Met en évidence l’écart décisif avant/après pour ancrer la compréhension sans surcharge cognitive.`,
      x: 72,
      y: 44,
      biasTag: 'Contraste',
      animationStyle: 'zoom-reveal',
    },
    {
      id: 'hs_3',
      label: '03 · Preuve & Action',
      detail: `Transforme la curiosité visuelle en passage à l’action concret grâce à un repère mémorisable.`,
      x: 38,
      y: 72,
      biasTag: 'Conversion',
      animationStyle: 'slide-up',
    },
  ];

  // Synthétiser un petit bip sonore discret prêt au clic si l'utilisateur active le son
  void BUILTIN_SFX_TRACKS;

  return {
    id: `avis_${Date.now()}`,
    title: cleanTopic.slice(0, 56),
    hook,
    biasUsed: biasObj.label,
    backdropUrl,
    paletteAccent: '#3b82f6',
    aspectRatio: options?.aspectRatio || '16:9',
    motionPreset: 'kinetic_reveal',
    hotspots,
    ctaLabel: 'Explorer chaque zone animée',
    createdAt: Date.now(),
  };
}
