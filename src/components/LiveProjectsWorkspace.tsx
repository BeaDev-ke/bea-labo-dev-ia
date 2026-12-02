import React, { useMemo, useState } from 'react';
import {
  Code2,
  Copy,
  Film,
  FolderOpen,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import { LiveProjectRecord, LiveProjectType } from '../services/projectStorageService';

interface LiveProjectsWorkspaceProps {
  projects: LiveProjectRecord[];
  displayName: string;
  onOpenProject: (project: LiveProjectRecord) => void;
  onDeleteProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onCreateMontage: () => void;
  onCreateDiscussion: () => void;
  onCreateSite: () => void;
}

export const LiveProjectsWorkspace: React.FC<LiveProjectsWorkspaceProps> = ({
  projects,
  displayName,
  onOpenProject,
  onDeleteProject,
  onDuplicateProject,
  onCreateMontage,
  onCreateDiscussion,
  onCreateSite,
}) => {
  const [filterType, setFilterType] = useState<'all' | LiveProjectType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => {
    const c = { all: projects.length, montage: 0, code: 0, discussion: 0 };
    projects.forEach((p) => {
      c[p.type]++;
    });
    return c;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (filterType !== 'all' && p.type !== filterType) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.previewText.toLowerCase().includes(q)
      );
    });
  }, [projects, filterType, searchQuery]);

  const formatTimestamp = (ts: number) => {
    try {
      return new Date(ts).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const getTypeMeta = (type: LiveProjectType) => {
    switch (type) {
      case 'montage':
        return { label: 'Montage & Visuel', icon: Film, accent: 'text-sky-300' };
      case 'code':
        return { label: 'Site & Code', icon: Code2, accent: 'text-emerald-300' };
      case 'discussion':
      default:
        return { label: 'Discussion', icon: MessageSquare, accent: 'text-[#c4b5fd]' };
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col max-w-6xl mx-auto w-full rounded-2xl border border-[#1e2754] bg-[#090d1f] overflow-hidden">
      {/* Header */}
      <header className="shrink-0 px-4 sm:px-6 py-4 border-b border-[#1e2754] bg-[#0d122c] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-sky-400 shrink-0" />
            <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
              Mes Projets enregistrés en direct · {displayName}
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Chaque montage, page visuelle, site web ou discussion démarré est sauvegardé automatiquement en temps réel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCreateMontage}
            className="px-3 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouveau Montage</span>
          </button>
          <button
            type="button"
            onClick={onCreateSite}
            className="px-3 py-1.5 rounded-lg bg-[#141b3d] hover:bg-[#1b2766] border border-[#273473] text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Nouveau Site Web</span>
          </button>
          <button
            type="button"
            onClick={onCreateDiscussion}
            className="px-3 py-1.5 rounded-lg bg-[#141b3d] hover:bg-[#1b2766] border border-[#273473] text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#c4b5fd]" />
            <span>Nouvelle Discussion</span>
          </button>
        </div>
      </header>

      {/* Filter & Search Bar */}
      <div className="shrink-0 px-4 sm:px-6 py-3 border-b border-[#182047] bg-[#0b1024] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Tous (${counts.all})` },
              { id: 'montage', label: `Montages (${counts.montage})` },
              { id: 'code', label: `Web & Code (${counts.code})` },
              { id: 'discussion', label: `Discussions (${counts.discussion})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filterType === tab.id
                  ? 'bg-[#2563eb] text-white'
                  : 'bg-[#11173b] border border-[#232f6b] text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un projet..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#11173b] border border-[#273473] text-xs text-white focus:outline-none focus:border-[#38bdf8]"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-4 sm:p-6">
        {filteredProjects.length === 0 ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center max-w-md mx-auto gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#11173b] border border-[#232f6b] flex items-center justify-center text-sky-400">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-white">
                {projects.length === 0
                  ? 'Aucun projet démarré pour le moment'
                  : 'Aucun projet ne correspond à votre recherche'}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Dès que vous démarrez un montage visuel, une discussion ou une application web, votre projet apparaît ici et reste synchronisé en direct.
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateMontage}
              className="px-4 py-2 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Démarrer un premier montage</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredProjects.map((proj) => {
              const meta = getTypeMeta(proj.type);
              const Icon = meta.icon;
              return (
                <article
                  key={proj.id}
                  className="rounded-xl border border-[#232f6b] bg-[#11173b] hover:border-[#3b82f6] transition-colors p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-semibold flex items-center gap-1.5 ${meta.accent}`}>
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{meta.label}</span>
                      </span>
                      <span className="text-slate-400 font-mono tabular-nums">
                        {formatTimestamp(proj.updatedAt)}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-white line-clamp-1">
                      {proj.title}
                    </h3>

                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed min-h-[2.25rem]">
                      {proj.previewText || 'Enregistré automatiquement en direct'}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#1e2754] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="px-3 py-1.5 rounded-lg bg-[#172152] hover:bg-[#2563eb] border border-[#2b3c8a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>Ouvrir</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDuplicateProject(proj.id)}
                        title="Dupliquer ce projet"
                        aria-label="Dupliquer ce projet"
                        className="p-1.5 rounded-lg bg-[#0d122c] hover:bg-[#172152] border border-[#232f6b] text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Supprimer ce projet"
                        aria-label="Supprimer ce projet"
                        className="p-1.5 rounded-lg bg-[#0d122c] hover:bg-rose-950 border border-[#232f6b] text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
