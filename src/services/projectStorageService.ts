import { AspectRatio, AudioTrackClip, ChatMessage, SubtitleCue, VideoScene } from '../types';
import { StudioSlidePage } from './andreaMontageAgent';
import { OnlineMusicTrack } from './musicSearchService';

export interface ActiveCodeProject {
  id: string;
  title: string;
  htmlCode: string;
  summary?: string;
}

export type LiveProjectType = 'montage' | 'code' | 'discussion';

export interface MontageProjectSnapshot {
  scenes: VideoScene[];
  slides: StudioSlidePage[];
  activeSlideId: string;
  aspectRatio: AspectRatio;
  subtitles: SubtitleCue[];
  activeMusicTrack: OnlineMusicTrack | null;
  audioTracks?: AudioTrackClip[];
  hasInsertedMultimedia: boolean;
  customBgHex: string;
  andreaMessages?: Array<{
    id: string;
    sender: 'user' | 'andrea';
    text: string;
    timestamp: number;
  }>;
}

export interface LiveProjectRecord {
  id: string;
  type: LiveProjectType;
  title: string;
  createdAt: number;
  updatedAt: number;
  previewText: string;
  montageSnapshot?: MontageProjectSnapshot;
  codeProject?: ActiveCodeProject;
  discussionMessages?: ChatMessage[];
}

function getStorageKey(userEmail: string): string {
  const clean = (userEmail || 'member').trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '_');
  return `andrea_projects_v1_${clean}`;
}

function sanitizeForQuota(projects: LiveProjectRecord[]): LiveProjectRecord[] {
  return projects.map((proj) => {
    const next = { ...proj };
    if (next.montageSnapshot) {
      next.montageSnapshot = {
        ...next.montageSnapshot,
        scenes: next.montageSnapshot.scenes.map((sc) => ({
          ...sc,
          // Éviter les blob: URLs éphémères ou captures lourdes en cas de quota
          sceneFrames: sc.sceneFrames?.slice(0, 2),
          mediaUrl: sc.mediaUrl?.startsWith('blob:') ? undefined : sc.mediaUrl,
          thumbnailUrl: sc.thumbnailUrl?.startsWith('blob:') ? '' : sc.thumbnailUrl,
        })),
        slides: next.montageSnapshot.slides.map((sl) => ({
          ...sl,
          elements: sl.elements.map((el) => ({
            ...el,
            src: el.src.startsWith('data:') && el.src.length > 220_000 ? '' : el.src,
          })),
        })),
        audioTracks: (next.montageSnapshot.audioTracks || []).map((tk) => ({
          ...tk,
          audioUrl: tk.audioUrl?.startsWith('blob:') ? undefined : tk.audioUrl,
        })),
      };
    }
    if (next.discussionMessages) {
      next.discussionMessages = next.discussionMessages.slice(-40).map((msg) => ({
        ...msg,
        imageUrl: msg.imageUrl && msg.imageUrl.length > 250_000 ? undefined : msg.imageUrl,
        video: msg.video
          ? {
              ...msg.video,
              videoUrl: msg.video.videoUrl?.startsWith('blob:') ? '' : msg.video.videoUrl,
            }
          : undefined,
      }));
    }
    return next;
  });
}

function safeSaveProjects(userEmail: string, projects: LiveProjectRecord[]): LiveProjectRecord[] {
  const ordered = [...projects].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 45);
  if (typeof window === 'undefined') return ordered;

  const key = getStorageKey(userEmail);
  try {
    localStorage.setItem(key, JSON.stringify(ordered));
  } catch {
    try {
      const compact = sanitizeForQuota(ordered).slice(0, 25);
      localStorage.setItem(key, JSON.stringify(compact));
      return compact;
    } catch {
      // Dernier recours : garder uniquement les 8 plus récents allégés
      try {
        const minimal = sanitizeForQuota(ordered).slice(0, 8);
        localStorage.setItem(key, JSON.stringify(minimal));
        return minimal;
      } catch {}
    }
  }
  return ordered;
}

export function loadUserProjects(userEmail: string): LiveProjectRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getStorageKey(userEmail));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertLiveProject(
  userEmail: string,
  record: Omit<LiveProjectRecord, 'createdAt' | 'updatedAt'> & {
    createdAt?: number;
    updatedAt?: number;
  }
): LiveProjectRecord[] {
  const existing = loadUserProjects(userEmail);
  const idx = existing.findIndex((p) => p.id === record.id);
  const now = Date.now();

  const nextRecord: LiveProjectRecord = {
    ...record,
    createdAt: idx >= 0 ? existing[idx].createdAt : record.createdAt || now,
    updatedAt: record.updatedAt || now,
  };

  const nextList =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? nextRecord : p))
      : [nextRecord, ...existing];

  return safeSaveProjects(userEmail, nextList);
}

export function deleteUserProject(userEmail: string, projectId: string): LiveProjectRecord[] {
  const existing = loadUserProjects(userEmail);
  return safeSaveProjects(
    userEmail,
    existing.filter((p) => p.id !== projectId)
  );
}

export function duplicateUserProject(userEmail: string, projectId: string): LiveProjectRecord[] {
  const existing = loadUserProjects(userEmail);
  const target = existing.find((p) => p.id === projectId);
  if (!target) return existing;

  const now = Date.now();
  const copyId = `${target.type}_copy_${now}`;
  const duplicated: LiveProjectRecord = {
    ...target,
    id: copyId,
    title: `${target.title} (copie)`,
    createdAt: now,
    updatedAt: now,
    codeProject: target.codeProject
      ? { ...target.codeProject, id: copyId, title: `${target.codeProject.title} (copie)` }
      : undefined,
  };

  return safeSaveProjects(userEmail, [duplicated, ...existing]);
}
