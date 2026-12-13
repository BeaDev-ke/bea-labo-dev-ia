import React from 'react';
import { Wrench, X } from 'lucide-react';
import { PluginsState } from '../services/pluginsService';
import { OutilsPluginsPanel } from './OutilsPluginsPanel';

interface PluginsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  pluginsState: PluginsState;
  onChangePlugins: (next: PluginsState) => void;
  userEmail?: string;
  onRunRoutine?: (stepsCommand: string, routineName: string) => void;
  onImportMediaFromUrl?: (url: string, title: string) => void;
}

export const PluginsManagerModal: React.FC<PluginsManagerModalProps> = ({
  isOpen,
  onClose,
  pluginsState,
  onChangePlugins,
  userEmail = '',
  onRunRoutine,
  onImportMediaFromUrl,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#28346e] bg-[#0d122c] shadow-2xl overflow-hidden text-slate-100">
        <header className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-[#232f6b] bg-[#0a0f24] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Wrench className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                Outils &amp; Connecteurs Andrea
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Retrouvez également cet espace dans le menu Personnalisation &rarr; Outils
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les outils"
            className="p-1.5 rounded-lg bg-[#141b3d] hover:bg-[#1c2654] text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto bea-scroll p-4 sm:p-6">
          <OutilsPluginsPanel
            pluginsState={pluginsState}
            onChangePlugins={onChangePlugins}
            userEmail={userEmail}
            onRunRoutine={onRunRoutine}
            onImportMediaFromUrl={onImportMediaFromUrl}
            onAfterDone={onClose}
          />
        </div>
      </div>
    </div>
  );
};
