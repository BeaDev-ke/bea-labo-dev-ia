import React, { useMemo, useState } from 'react';
import {
  Compass,
  Copy,
  Film,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import { LiveProjectRecord } from '../services/projectStorageService';

interface LiveProjectsWorkspaceProps {
  projects: LiveProjectRecord[];
  displayName: string;
  onOpenProject: (project: LiveProjectRecord) => void;
  onDeleteProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onCreateMontage: () => void;
  onCreateAccompagnement: () => void;
}

export const LiveProjectsWorkspace: React.FC<LiveProjectsWorkspaceProps> = ({
  projects,
  displayName,
  onOpenProject,
  onDeleteProject,
  onDuplicateProject,
  onCreateMontage,
  onCreateAccompagnement,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'montage' | 'accompagnement'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const allowedProjects = useMemo(
    () => projects.filter((p) => p.type === 'montage' || p.type === 'accompagnement'),
    [projects]
  );

  const counts = useMemo(() => {
    const c = { all: allowedProjects.length, montage: 0, accompagnement: 0 };
    allowedProjects.forEach((p) => {
      if (p.type === 'montage') c.montage++;
      else if (p.type === 'accompagnement') c.accompagnement++;
    });
    return c;
  }, [allowedProjects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allowedProjects.filter((p) => {
      if (filterType !== 'all' && p.type !== filterType) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.previewText.toLowerCase().includes(q)
      );
    });
  }, [allowedProjects, filterType, searchQuery]);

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

  const getTypeMeta = (type: LiveProjectRecord['type']) => {
    if (type === 'accompagnement') {
      return { label: 'Accompagnement', icon: Compass, accent: 'text-[var(--andrea-accent)]' };
    }
    return { label: 'Montage', icon: Film, accent: 'text-[var(--andrea-accent)]' };
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col max-w-6xl mx-auto w-full rounded-2xl border border-[var(--andrea-border)] bg-[var(--andrea-bg)] overflow-hidden">
      {/* Header */}
      <header className="shrink-0 px-4 sm:px-6 py-4 border-b border-[var(--andrea-border)] bg-[var(--andrea-surface)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-[var(--andrea-accent)] shrink-0" />
            <h1 className="text-base sm:text-lg font-extrabold text-[var(--andrea-text)] tracking-tight truncate">
              Mes Projets · {displayName}
            </h1>
          </div>
          <p className="text-xs text-[var(--andrea-text-sec)] mt-0.5">
            Retrouvez ici uniquement vos accompagnements et vos montages sauvegardés automatiquement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCreateMontage}
            className="andrea-cta px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouveau Montage</span>
          </button>
          <button
            type="button"
            onClick={onCreateAccompagnement}
            className="px-3 py-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5 text-[var(--andrea-accent)]" />
            <span>Nouvel Accompagnement</span>
          </button>
        </div>
      </header>

      {/* Filter & Search Bar */}
      <div className="shrink-0 px-4 sm:px-6 py-3 border-b border-[var(--andrea-border)] bg-[var(--andrea-surface-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Tous (${counts.all})` },
              { id: 'montage', label: `Montages (${counts.montage})` },
              { id: 'accompagnement', label: `Accompagnements (${counts.accompagnement})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filterType === tab.id
                  ? 'andrea-cta'
                  : 'bg-[var(--andrea-surface)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--andrea-text-sec)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un projet..."
            className="andrea-input w-full pl-8 pr-3 py-1.5 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-4 sm:p-6">
        {filteredProjects.length === 0 ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center max-w-md mx-auto gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--andrea-surface)] border border-[var(--andrea-border)] flex items-center justify-center text-[var(--andrea-accent)]">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[var(--andrea-text)]">
                {allowedProjects.length === 0
                  ? 'Aucun projet enregistré pour le moment'
                  : 'Aucun projet ne correspond à votre recherche'}
              </h2>
              <p className="text-xs text-[var(--andrea-text-sec)] leading-relaxed">
                Vos espaces d’accompagnement et vos montages apparaissent ici automatiquement. Les simples discussions restent dans votre fil d’échange.
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateMontage}
              className="andrea-cta px-4 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Démarrer un montage</span>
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
                  className="rounded-xl border border-[var(--andrea-border)] bg-[var(--andrea-surface)] hover:border-[var(--andrea-accent)] transition-colors p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-semibold flex items-center gap-1.5 ${meta.accent}`}>
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{meta.label}</span>
                      </span>
                      <span className="text-[var(--andrea-text-sec)] font-mono tabular-nums">
                        {formatTimestamp(proj.updatedAt)}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[var(--andrea-text)] line-clamp-1">
                      {proj.title}
                    </h3>

                    <p className="text-xs text-[var(--andrea-text-sec)] line-clamp-2 leading-relaxed min-h-[2.25rem]">
                      {proj.previewText || 'Enregistré automatiquement en direct'}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--andrea-border)] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="andrea-cta px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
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
                        className="p-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Supprimer ce projet"
                        aria-label="Supprimer ce projet"
                        className="p-1.5 rounded-lg bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-soft)] dark:hover:bg-[var(--andrea-surface-soft)] border border-[var(--andrea-border)] text-[var(--andrea-text-sec)] hover:text-[var(--andrea-text)] dark:hover:text-[var(--andrea-text)] cursor-pointer"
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
