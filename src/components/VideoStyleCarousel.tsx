import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CHAT_MONTAGE_TEMPLATES, ChatMontageTemplate } from '../services/chatMontageDirector';
import { TemplateIllustration } from './TemplateIllustration';

interface VideoStyleCarouselProps {
  selectedTemplateId?: string;
  disabled?: boolean;
  onSelectTemplate: (template: ChatMontageTemplate) => void;
}

export const VideoStyleCarousel: React.FC<VideoStyleCarouselProps> = ({
  selectedTemplateId,
  disabled = false,
  onSelectTemplate,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const animationStyles = CHAT_MONTAGE_TEMPLATES.filter(
    (tpl) => tpl.category === 'styles_animation'
  );
  const classicStyles = CHAT_MONTAGE_TEMPLATES.filter(
    (tpl) => tpl.category !== 'styles_animation'
  ).slice(0, 8);
  const templates = [...animationStyles, ...classicStyles];

  const updateScrollButtons = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  const slide = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  return (
    <div className="pt-2.5 mt-1 border-t border-[var(--andrea-border)] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--andrea-text-sec)]">
          Styles d’animation disponibles : cliquez pour appliquer ce rendu
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => slide(-1)}
              aria-label="Voir les modèles précédents"
              className="w-7 h-7 rounded-full bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border)] flex items-center justify-center text-[var(--andrea-text)] cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => slide(1)}
            disabled={!canScrollRight}
            aria-label="Faire défiler vers les autres modèles d’animation"
            className="w-7 h-7 rounded-full bg-[var(--andrea-surface-soft)] hover:bg-[var(--andrea-surface-hover)] border border-[var(--andrea-border-strong)] flex items-center justify-center text-[var(--andrea-accent)] cursor-pointer transition-colors disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative">
        <div
          ref={scrollRef}
          onScroll={updateScrollButtons}
          className="flex gap-2.5 overflow-x-auto scroll-smooth pb-1.5"
          style={{ scrollbarWidth: 'thin' }}
        >
          {templates.map((tpl) => {
            const isSelected = tpl.id === selectedTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectTemplate(tpl)}
                className={`w-[152px] shrink-0 text-left rounded-2xl p-2 border transition-all cursor-pointer disabled:opacity-50 ${
                  isSelected
                    ? 'bg-[var(--andrea-surface-hover)] border-[var(--andrea-accent)] shadow-md'
                    : 'bg-[var(--andrea-surface-soft)] border-[var(--andrea-border)] hover:border-[var(--andrea-accent)]'
                }`}
              >
                <TemplateIllustration template={tpl} tall />
                <div className="mt-2 px-0.5 space-y-0.5">
                  <div className="text-[11px] font-bold text-[var(--andrea-text)] truncate">
                    {tpl.name}
                  </div>
                  <div className="text-[10px] text-[var(--andrea-text-sec)] line-clamp-1">
                    {tpl.tagline}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
