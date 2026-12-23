import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  Film,
  Upload,
  Music,
  Sparkles,
  Play,
  Pause,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Search,
  Clock,
  Wand2,
  MousePointerClick,
  Layers,
  Loader2,
} from 'lucide-react';
import { AspectRatio, ClipTransitionType, PlanType } from '../types';
import {
  BEHAVIORAL_BIAS_OPTIONS,
  CHAT_MONTAGE_TEMPLATES,
  ChatMontageTemplate,
  MONTAGE_TEMPLATE_CATEGORIES,
  MontageTemplateCategory,
  OrderedChatMediaItem,
  StagedAudioCue,
  StagedTimedEffect,
  TIMED_EFFECT_PRESETS,
  createDynamicTemplateWithAndrea,
} from '../services/chatMontageDirector';
import {
  BUILTIN_MUSIC_TRACKS,
  BUILTIN_SFX_TRACKS,
  OnlineMusicTrack,
  createSynthesizedSfxUrl,
  searchOnlineMusic,
  searchOnlineSoundEffects,
} from '../services/musicSearchService';
import { generateImageZImageTurbo } from '../services/videoService';
import { TemplateIllustration } from './TemplateIllustration';

type DrawerTab = 'modeles' | 'fichiers' | 'musiques' | 'effets';

interface ChatCreativeDrawerProps {
  onClose: () => void;
  orderedFiles: OrderedChatMediaItem[];
  onAddFiles: (files: FileList | File[]) => void;
  onAddGeneratedScene: (item: OrderedChatMediaItem) => void;
  onUpdateOrderedFile: (id: string, patch: Partial<OrderedChatMediaItem>) => void;
  onMoveOrderedFile: (id: string, dir: -1 | 1) => void;
  onRemoveOrderedFile: (id: string) => void;
  selectedTemplate: ChatMontageTemplate | null;
  onSelectTemplate: (tpl: ChatMontageTemplate | null) => void;
  selectedBiasId: string;
  onSelectBiasId: (id: string) => void;
  aspectRatio: AspectRatio;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  audioCues: StagedAudioCue[];
  onAddAudioCue: (cue: StagedAudioCue) => void;
  onRemoveAudioCue: (id: string) => void;
  timedEffects: StagedTimedEffect[];
  onAddTimedEffect: (ef: StagedTimedEffect) => void;
  onRemoveTimedEffect: (id: string) => void;
  onInjectPromptText: (text: string) => void;
  onTriggerExecute: (mode: 'video_or_assemble' | 'animated_visual') => void;
  isGenerating: boolean;
  plan?: PlanType;
}

const TRANSITION_CHOICES: Array<{ id: ClipTransitionType; label: string }> = [
  { id: 'fade', label: 'Fondu' },
  { id: 'white_flash', label: 'Flash blanc' },
  { id: 'zoom_in', label: 'Zoom avant' },
  { id: 'whip_pan', label: 'Whip Pan' },
  { id: 'slide', label: 'Glissement' },
  { id: 'push', label: 'Pousser' },
  { id: 'masking', label: 'Masquage' },
  { id: 'cut', label: 'Cut direct' },
];

export const ChatCreativeDrawer: React.FC<ChatCreativeDrawerProps> = ({
  onClose,
  orderedFiles,
  onAddFiles,
  onAddGeneratedScene,
  onUpdateOrderedFile,
  onMoveOrderedFile,
  onRemoveOrderedFile,
  selectedTemplate,
  onSelectTemplate,
  selectedBiasId,
  onSelectBiasId,
  aspectRatio,
  onChangeAspectRatio,
  audioCues,
  onAddAudioCue,
  onRemoveAudioCue,
  timedEffects,
  onAddTimedEffect,
  onRemoveTimedEffect,
  onInjectPromptText,
  onTriggerExecute,
  isGenerating,
  plan = 'free',
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('modeles');
  const [isDragOver, setIsDragOver] = useState(false);
  const filePickerRef = useRef<HTMLInputElement>(null);

  // Recherche de modèles + création dynamique avec Andrea si aucun modèle existant ne correspond
  const [templateQuery, setTemplateQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MontageTemplateCategory | 'all' | 'ultra_exclusif'>('all');
  const [customTemplates, setCustomTemplates] = useState<ChatMontageTemplate[]>([]);
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);

  // Génération de scène visuelle à la volée dans la file ordonnée
  const [zImageScenePrompt, setZImageScenePrompt] = useState('');
  const [isGeneratingScene, setIsGeneratingScene] = useState(false);

  // Musiques & Sons (catalogue + recherche live + moments début/fin)
  const [audioKindTab, setAudioKindTab] = useState<'musique' | 'sons'>('musique');
  const [audioQuery, setAudioQuery] = useState('');
  const [musicList, setMusicList] = useState<OnlineMusicTrack[]>(BUILTIN_MUSIC_TRACKS);
  const [sfxList, setSfxList] = useState<OnlineMusicTrack[]>(BUILTIN_SFX_TRACKS);
  const [isSearchingAudio, setIsSearchingAudio] = useState(false);
  const [previewPlayingId, setPreviewPlayingId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [cueStartSec, setCueStartSec] = useState<number>(0);
  const [cueEndSec, setCueEndSec] = useState<number>(12);

  // Effets à un moment précis
  const [selectedEffectId, setSelectedEffectId] = useState<string>(TIMED_EFFECT_PRESETS[0].id);
  const [effectAtSecond, setEffectAtSecond] = useState<number>(2);

  const allTemplates = useMemo(
    () => [...customTemplates, ...CHAT_MONTAGE_TEMPLATES],
    [customTemplates]
  );

  const filteredTemplates = useMemo(() => {
    const q = templateQuery.trim().toLowerCase();
    return allTemplates.filter((tpl) => {
      if (selectedCategory === 'ultra_exclusif') {
        if (tpl.planTier !== 'ultra') return false;
      } else if (selectedCategory !== 'all' && tpl.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = `${tpl.name} ${tpl.tagline} ${tpl.motionStyle} ${tpl.biasLabel} ${tpl.category} ${tpl.planTier || 'pro'}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [allTemplates, templateQuery, selectedCategory]);

  const handleAskAndreaCreateTemplate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = templateQuery.trim();
    if (!q || isCreatingTemplate) return;
    setIsCreatingTemplate(true);
    try {
      const created = await createDynamicTemplateWithAndrea(q);
      setCustomTemplates((prev) => [created, ...prev]);
      onSelectTemplate(created);
      onChangeAspectRatio(created.aspectRatio);
      onInjectPromptText(created.autoPromptTemplate);
    } finally {
      setIsCreatingTemplate(false);
    }
  };

  const handleAudioPreview = (track: OnlineMusicTrack) => {
    if (previewPlayingId === track.id) {
      previewAudioRef.current?.pause();
      setPreviewPlayingId(null);
      return;
    }
    const url =
      track.previewUrl ||
      createSynthesizedSfxUrl(track.sfxKind || 'whoosh', track.freq || 260, Math.min(4, track.duration || 2.5));
    if (previewAudioRef.current) previewAudioRef.current.pause();
    const audio = new Audio(url);
    previewAudioRef.current = audio;
    audio.onended = () => setPreviewPlayingId(null);
    audio.play().catch(() => {});
    setPreviewPlayingId(track.id);
  };

  const handleSearchAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearchingAudio(true);
    try {
      if (audioKindTab === 'musique') {
        const res = await searchOnlineMusic(audioQuery);
        setMusicList(res);
      } else {
        const res = await searchOnlineSoundEffects(audioQuery);
        setSfxList(res);
      }
    } finally {
      setIsSearchingAudio(false);
    }
  };

  const handleGenerateZImageScene = async () => {
    const p = zImageScenePrompt.trim();
    if (!p || isGeneratingScene) return;
    setIsGeneratingScene(true);
    try {
      const res = await generateImageZImageTurbo(p);
      if (res.imageUrl) {
        onAddGeneratedScene({
          id: `zscene_${Date.now()}`,
          orderIndex: orderedFiles.length + 1,
          name: `Scène IA : ${p.slice(0, 26)}`,
          kind: 'image',
          mediaUrl: res.imageUrl,
          duration: 2.8,
          transitionToNext: 'zoom_in',
        });
        setZImageScenePrompt('');
        setActiveTab('fichiers');
      }
    } finally {
      setIsGeneratingScene(false);
    }
  };

  const currentAudioCatalog = audioKindTab === 'musique' ? musicList : sfxList;

  return (
    <aside className="w-full lg:w-[460px] xl:w-[500px] shrink-0 h-full min-h-0 flex flex-col rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] overflow-hidden shadow-2xl">
      {/* En-tête Atelier à gauche */}
      <header className="shrink-0 px-3.5 py-2.5 border-b border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="w-4 h-4 text-[var(--andrea-accent)] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs font-extrabold text-[var(--andrea-text)] truncate">
              Modèles &amp; Montage Andrea
            </h2>
            <p className="text-[10px] text-[var(--andrea-accent)] truncate">
              Glissez vos médias, choisissez un modèle visuel ou demandez à Andrea
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer les modèles et l’atelier"
          className="p-1 rounded-lg bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Onglets de la fenêtre Montage */}
      <div className="shrink-0 grid grid-cols-4 gap-1 p-1.5 border-b border-[var(--andrea-border)] bg-[var(--andrea-bg)] text-[11px]">
        {(
          [
            { id: 'modeles', label: `Modèles (${allTemplates.length})` },
            { id: 'fichiers', label: `Fichiers (${orderedFiles.length})` },
            { id: 'musiques', label: `Sons (${audioCues.length})` },
            { id: 'effets', label: `Effets (${timedEffects.length})` },
          ] as Array<{ id: DrawerTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`py-1.5 px-1 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
              activeTab === tab.id
                ? 'andrea-cta'
                : 'bg-[var(--andrea-surface)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] border border-[var(--andrea-border)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Corps scrollable */}
      <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-3 space-y-3">
        {activeTab === 'modeles' && (
          <div className="space-y-3">
            {/* Barre de recherche en haut connectée à Andrea */}
            <form onSubmit={(e) => void handleAskAndreaCreateTemplate(e)} className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-[var(--andrea-accent)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={templateQuery}
                    onChange={(e) => setTemplateQuery(e.target.value)}
                    placeholder="Rechercher un modèle ou décrire un style à Andrea..."
                    className="andrea-input w-full pl-8 pr-7 py-2 rounded-xl text-xs"
                  />
                  {templateQuery && (
                    <button
                      type="button"
                      onClick={() => setTemplateQuery('')}
                      aria-label="Effacer la recherche"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {templateQuery.trim().length > 0 && (
                  <button
                    type="submit"
                    disabled={isCreatingTemplate}
                    title="Demander à Andrea de créer ce modèle sur mesure"
                    className="andrea-cta px-2.5 py-2 rounded-xl disabled:opacity-50 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isCreatingTemplate ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>Créer</span>
                  </button>
                )}
              </div>

              {templateQuery.trim().length > 0 && filteredTemplates.length === 0 && (
                <div className="rounded-xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-surface-soft)] p-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--andrea-text)] leading-snug">
                    Aucun modèle existant ne correspond à « <strong>{templateQuery}</strong> ». Andrea peut le concevoir sur mesure.
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleAskAndreaCreateTemplate()}
                    disabled={isCreatingTemplate}
                    className="andrea-cta px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Créer avec Andrea
                  </button>
                </div>
              )}
            </form>

            {/* Catégories */}
            <div className="flex flex-wrap gap-1">
              {MONTAGE_TEMPLATE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                    selectedCategory === cat.id
                      ? 'andrea-cta'
                      : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Grille 2 colonnes des modèles avec illustration visuelle */}
            {selectedTemplate?.planTier === 'ultra' && plan !== 'abo' && (
              <div className="rounded-xl border border-[var(--andrea-border-strong)] bg-[var(--andrea-accent-soft)] p-2.5 text-[11px] text-[var(--andrea-text)] leading-snug">
                <strong>Modèle Ultra sélectionné en aperçu :</strong> passez à l’offre <strong>Ultra (16 €/mois)</strong> dans <em>Offres &amp; Tarifs</em> pour débloquer l’export illimité de tous les modèles exclusifs Ultra.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredTemplates.map((tpl) => {
                const isSelected = selectedTemplate?.id === tpl.id;
                const tier = tpl.planTier || 'pro';
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      onSelectTemplate(tpl);
                      onChangeAspectRatio(tpl.aspectRatio);
                      onInjectPromptText(tpl.autoPromptTemplate);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)] shadow-md'
                        : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] hover:border-[var(--andrea-accent)]'
                    }`}
                  >
                    <TemplateIllustration template={tpl} />

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-extrabold text-[var(--andrea-text)] truncate">
                          {tpl.number ? `${tpl.number}. ` : ''}
                          {tpl.name}
                        </span>
                        {tpl.isCustomGenerated ? (
                          <span className="text-[9px] font-bold text-[var(--andrea-accent)] shrink-0">
                            Sur mesure
                          </span>
                        ) : tier === 'ultra' ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#60A5FA] border border-[#18181B]/20 text-[9px] font-black text-[#18181B] shrink-0">
                            ULTRA
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] text-[9px] font-bold text-[var(--andrea-accent)] shrink-0">
                            PRO
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-[var(--andrea-text-sec)] leading-snug line-clamp-2">
                        {tpl.tagline}
                      </p>
                      <div className="text-[10px] text-[var(--andrea-accent)] font-semibold truncate">
                        {tpl.biasLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Format + Biais comportemental ciblé */}
            <div className="space-y-2 pt-2 border-t border-[var(--andrea-border)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[var(--andrea-text)]">Format</span>
                <div className="flex items-center gap-1">
                  {(['9:16', '16:9', '1:1'] as AspectRatio[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onChangeAspectRatio(r)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold font-mono cursor-pointer ${
                        aspectRatio === r
                          ? 'andrea-cta'
                          : 'bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[var(--andrea-text)]">
                  Levier psychologique appliqué par Andrea
                </div>
                <select
                  value={selectedBiasId}
                  onChange={(e) => onSelectBiasId(e.target.value)}
                  className="andrea-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                >
                  {BEHAVIORAL_BIAS_OPTIONS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label} — {b.mechanism}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fichiers' && (
          <div className="space-y-3">
            {/* Zone glisser-déposer ordonnée */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (e.dataTransfer.files?.length) {
                  onAddFiles(e.dataTransfer.files);
                }
              }}
              onClick={() => filePickerRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition-colors ${
                isDragOver
                  ? 'border-[var(--andrea-accent)] bg-[var(--andrea-accent-soft)]'
                  : 'border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] hover:border-[var(--andrea-accent)]'
              }`}
            >
              <input
                ref={filePickerRef}
                type="file"
                multiple
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    onAddFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <Upload className="w-5 h-5 text-[var(--andrea-accent)] mx-auto mb-1.5" />
              <div className="text-xs font-bold text-[var(--andrea-text)]">
                Glisser des images ou vidéos ici
              </div>
              <div className="text-[10px] text-[var(--andrea-text-sec)] mt-0.5">
                Andrea les assemble exactement dans l’ordre ci-dessous
              </div>
            </div>

            {/* Générer une scène IA à insérer dans l'ordre */}
            <div className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] p-2.5 space-y-2">
              <div className="text-[11px] font-bold text-[var(--andrea-accent)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Créer une scène par IA et l’ajouter à la suite</span>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={zImageScenePrompt}
                  onChange={(e) => setZImageScenePrompt(e.target.value)}
                  placeholder="Décrire la scène visuelle à créer..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg andrea-input text-xs"
                />
                <button
                  type="button"
                  onClick={() => void handleGenerateZImageScene()}
                  disabled={!zImageScenePrompt.trim() || isGeneratingScene}
                  className="px-2.5 py-1.5 rounded-lg andrea-cta disabled:opacity-50 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {isGeneratingScene ? '...' : '+ Scène'}
                </button>
              </div>
            </div>

            {/* Liste ordonnée */}
            {orderedFiles.length === 0 ? (
              <div className="text-center py-6 text-xs text-[var(--andrea-text-sec)]">
                Aucun média glissé pour l’instant. Vous pouvez aussi demander à Andrea de créer une vidéo entière de zéro par IA.
              </div>
            ) : (
              <div className="space-y-2">
                {orderedFiles.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] p-2 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md andrea-cta text-[10px] font-black flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      {item.kind === 'video' ? (
                        <video
                          src={item.mediaUrl}
                          muted
                          className="w-10 h-10 rounded-lg object-cover bg-black shrink-0"
                        />
                      ) : (
                        <img
                          src={item.mediaUrl}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-[var(--andrea-text)] truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-[var(--andrea-text-sec)] font-mono tabular-nums">
                          {item.duration.toFixed(1)}s · {item.kind === 'video' ? 'Vidéo' : 'Image'}
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onMoveOrderedFile(item.id, -1)}
                          disabled={idx === 0}
                          aria-label="Monter"
                          className="p-1 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveOrderedFile(item.id, 1)}
                          disabled={idx === orderedFiles.length - 1}
                          aria-label="Descendre"
                          className="p-1 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveOrderedFile(item.id)}
                          aria-label="Retirer"
                          className="p-1 text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                      <label className="flex items-center justify-between gap-1 bg-[var(--andrea-bg)] border border-[var(--andrea-border)] rounded-lg px-2 py-1 text-[var(--andrea-text-sec)]">
                        <span>Durée (s)</span>
                        <input
                          type="number"
                          min={0.5}
                          max={15}
                          step={0.5}
                          value={item.duration}
                          onChange={(e) =>
                            onUpdateOrderedFile(item.id, {
                              duration: Math.max(0.5, Math.min(15, Number(e.target.value) || 2)),
                            })
                          }
                          className="w-12 bg-transparent text-right text-[var(--andrea-text)] font-mono tabular-nums outline-none"
                        />
                      </label>
                      <select
                        value={item.transitionToNext}
                        onChange={(e) =>
                          onUpdateOrderedFile(item.id, {
                            transitionToNext: e.target.value as ClipTransitionType,
                          })
                        }
                        className="andrea-input rounded-lg px-2 py-1"
                      >
                        {TRANSITION_CHOICES.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            Trans. : {tr.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'musiques' && (
          <div className="space-y-3">
            {/* Sélecteur Musiques vs Bruitages + plage temporelle */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAudioKindTab('musique')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  audioKindTab === 'musique'
                    ? 'andrea-cta'
                    : 'bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                }`}
              >
                Musiques libres
              </button>
              <button
                type="button"
                onClick={() => setAudioKindTab('sons')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  audioKindTab === 'sons'
                    ? 'andrea-cta'
                    : 'bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                }`}
              >
                Bruitages &amp; Sons
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] rounded-xl p-2">
              <label className="flex items-center justify-between gap-1 text-[var(--andrea-text-sec)]">
                <span>Début (s)</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={cueStartSec}
                  onChange={(e) => setCueStartSec(Math.max(0, Number(e.target.value) || 0))}
                  className="w-12 px-1.5 py-0.5 rounded andrea-input font-mono tabular-nums"
                />
              </label>
              <label className="flex items-center justify-between gap-1 text-[var(--andrea-text-sec)]">
                <span>Fin (s)</span>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={cueEndSec}
                  onChange={(e) => setCueEndSec(Math.max(cueStartSec + 1, Number(e.target.value) || 8))}
                  className="w-12 px-1.5 py-0.5 rounded andrea-input font-mono tabular-nums"
                />
              </label>
            </div>

            <form onSubmit={handleSearchAudio} className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[var(--andrea-text-sec)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={audioQuery}
                  onChange={(e) => setAudioQuery(e.target.value)}
                  placeholder={audioKindTab === 'musique' ? 'Rechercher une musique...' : 'Rechercher un bruitage...'}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg andrea-input text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={isSearchingAudio}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-accent)] text-xs font-bold cursor-pointer"
              >
                {isSearchingAudio ? '...' : 'Chercher'}
              </button>
            </form>

            <div className="space-y-1.5">
              {currentAudioCatalog.map((track) => {
                const isPlaying = previewPlayingId === track.id;
                return (
                  <div
                    key={track.id}
                    className="p-2 rounded-xl bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleAudioPreview(track)}
                      aria-label={`Écouter ${track.title}`}
                      className="w-7 h-7 rounded-lg bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-[var(--andrea-accent)] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-[var(--andrea-text)] truncate">{track.title}</div>
                      <div className="text-[10px] text-[var(--andrea-text-sec)] truncate">
                        {track.artist} · {track.category}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const start = cueStartSec;
                        const end = audioKindTab === 'sons' ? start + Math.max(1, Math.round(track.duration || 2)) : Math.max(start + 2, cueEndSec);
                        onAddAudioCue({
                          id: `cue_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                          track,
                          startTime: start,
                          endTime: end,
                          isSfx: audioKindTab === 'sons',
                        });
                      }}
                      className="px-2 py-1 rounded-lg andrea-cta text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Ajouter</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {audioCues.length > 0 && (
              <div className="pt-2 border-t border-[var(--andrea-border)] space-y-1.5">
                <div className="text-[11px] font-bold text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)]">
                  Pistes prêtes pour le message ({audioCues.length})
                </div>
                {audioCues.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--andrea-accent-soft)] dark:bg-[var(--andrea-accent-soft)] border border-[var(--andrea-border-strong)] text-[11px]"
                  >
                    <div className="min-w-0 truncate text-[var(--andrea-text)]">
                      <Music className="w-3 h-3 inline mr-1.5 text-[var(--andrea-accent)] dark:text-[var(--andrea-accent)]" />
                      {c.track.title} <span className="text-[var(--andrea-text-sec)] font-mono tabular-nums">({c.startTime}s–{c.endTime}s)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveAudioCue(c.id)}
                      className="text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'effets' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] p-3 space-y-2.5">
              <div className="text-xs font-bold text-[var(--andrea-text)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
                <span>Placer un effet à un moment précis</span>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {TIMED_EFFECT_PRESETS.map((ef) => (
                  <button
                    key={ef.id}
                    type="button"
                    onClick={() => setSelectedEffectId(ef.id)}
                    className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                      selectedEffectId === ef.id
                        ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)] text-[var(--andrea-text)]'
                        : 'bg-[var(--andrea-bg)] border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{ef.label}</div>
                    <div className="text-[10px] text-[var(--andrea-text-sec)]">{ef.shortDesc}</div>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--andrea-text)] flex-1">
                  <span>À la seconde :</span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    step={0.5}
                    value={effectAtSecond}
                    onChange={(e) => setEffectAtSecond(Math.max(0, Number(e.target.value) || 0))}
                    className="w-16 px-2 py-1 rounded-lg andrea-input font-mono tabular-nums"
                  />
                  <span>s</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    const preset = TIMED_EFFECT_PRESETS.find((e) => e.id === selectedEffectId) || TIMED_EFFECT_PRESETS[0];
                    onAddTimedEffect({
                      id: `ef_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                      effectId: preset.id,
                      label: preset.label,
                      atSecond: effectAtSecond,
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg andrea-cta text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Programmer</span>
                </button>
              </div>
            </div>

            {timedEffects.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-[var(--andrea-accent)]">
                  Effets programmés ({timedEffects.length})
                </div>
                {timedEffects.map((ef) => (
                  <div
                    key={ef.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border-strong)] text-[11px]"
                  >
                    <span className="text-[var(--andrea-text)]">
                      <Wand2 className="w-3 h-3 inline mr-1.5 text-[var(--andrea-accent)]" />
                      {ef.label} <strong className="text-[var(--andrea-accent)] font-mono tabular-nums">à {ef.atSecond}s</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveTimedEffect(ef.id)}
                      className="text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pied d'action immédiat */}
      <footer className="shrink-0 p-3 border-t border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] space-y-2">
        <button
          type="button"
          onClick={() => onTriggerExecute('video_or_assemble')}
          disabled={isGenerating}
          className="w-full py-2.5 px-3 rounded-xl andrea-cta disabled:opacity-50 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {orderedFiles.length > 0
              ? `Monter mes ${orderedFiles.length} médias avec Andrea`
              : 'Créer la vidéo de zéro par IA'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTriggerExecute('animated_visual')}
          disabled={isGenerating}
          className="w-full py-2 px-3 rounded-xl bg-[var(--andrea-surface)] hover:bg-[var(--andrea-surface-hover)] disabled:opacity-50 border border-[var(--andrea-border-strong)] text-[var(--andrea-text)] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <MousePointerClick className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
          <Layers className="w-3.5 h-3.5 text-[var(--andrea-accent)] shrink-0" />
          <span>Créer un visuel animé interactif</span>
        </button>
      </footer>
    </aside>
  );
};
