// ============================================================================
// ANDREA — Composants animés & interactifs pour le menu Accompagnement
// Emplacement dans le dépôt GitHub : cerveau/composants-accompagnement.js
//
// Assemble dynamiquement des programmes comportementaux avec biais cognitifs
// expliqués, phrases Si… alors… à remplir, cases du jour et grille hebdomadaire.
// 100 % XSS-safe (createElement / textContent uniquement).
// ============================================================================

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function rendreInterfaceAccompagnement({
  container,
  schema,
  actionsValidees = [],
  serieJours = 0,
  valeursChamps = {},
  joursCoches = [],
  onValiderAction,
  onEngager,
  onChangeChamp,
  onToggleJour,
}) {
  container.replaceChildren();
  if (!schema || !Array.isArray(schema.blocs)) return;

  const idsValides = new Set(
    (Array.isArray(actionsValidees) ? actionsValidees : [])
      .filter((a) => a && (typeof a === 'string' || a.id))
      .map((a) => (typeof a === 'string' ? a : String(a.id)))
  );

  const joursSet = new Set(Array.isArray(joursCoches) ? joursCoches : []);

  const toutesEtapes = [];
  for (const bloc of schema.blocs) {
    if (bloc?.type === 'etapes' && Array.isArray(bloc.etapes)) {
      toutesEtapes.push(...bloc.etapes);
    }
  }

  let barreProgressionFill = null;
  let progressionLabel = null;
  let serieNombreNode = null;

  const majProgression = () => {
    if (!toutesEtapes.length) return;
    const faites = toutesEtapes.filter((e) => idsValides.has(String(e.id))).length;
    const pct = Math.round((faites / toutesEtapes.length) * 100);
    if (barreProgressionFill) barreProgressionFill.style.width = `${pct}%`;
    if (progressionLabel) progressionLabel.textContent = `${faites} sur ${toutesEtapes.length} cases cochées (${pct}%)`;
  };

  // En-tête du parcours
  const head = el('div', 'acc-head');
  const badge = el(
    'span',
    'acc-badge',
    schema.tonAdaptation === 'simplifie'
      ? 'Version allégée · Reprise en douceur'
      : schema.tonAdaptation === 'progression'
      ? 'Rythme en progression'
      : 'Programme comportemental sur mesure'
  );
  head.appendChild(badge);
  head.appendChild(el('h2', 'acc-title', schema.titre || 'Votre objectif'));
  container.appendChild(head);

  const grid = el('div', 'acc-grid');
  container.appendChild(grid);

  schema.blocs.forEach((bloc, blocIdx) => {
    if (!bloc || !bloc.type) return;
    const card = el('div', `acc-card acc-card-${bloc.type}`);
    card.style.animationDelay = `${blocIdx * 60}ms`;

    // 1. MESSAGE D'ACTION / ENGAGEMENT
    if (bloc.type === 'message_action') {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Engagement du jour'));
      card.appendChild(el('p', 'acc-text', bloc.texte || ''));
      const btn = el('button', 'acc-btn-primary', bloc.actionLabel || 'Je m’engage pour aujourd’hui');
      btn.type = 'button';
      btn.addEventListener('click', () => {
        btn.textContent = 'Engagement pris pour aujourd’hui ✓';
        btn.disabled = true;
        if (typeof onEngager === 'function') onEngager();
      });
      card.appendChild(btn);
    }

    // 2. EXPLICATION DES BIAIS COGNITIFS & MÉTHODES CHOISIES
    else if (bloc.type === 'explication_methodes' && Array.isArray(bloc.methodes)) {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Méthodes comportementales choisies'));
      if (bloc.sousTitre) card.appendChild(el('p', 'acc-text', bloc.sousTitre));
      const list = el('div', 'acc-timeline');
      bloc.methodes.forEach((m) => {
        const box = el('div', 'acc-slot');
        box.appendChild(el('div', 'acc-slot-day', m.nom || ''));
        box.appendChild(el('div', 'acc-slot-action', m.resume || ''));
        if (m.explication) box.appendChild(el('p', 'acc-muted', m.explication));
        list.appendChild(box);
      });
      card.appendChild(list);
    }

    // 3. PHRASE D'IMPLÉMENTATION D'INTENTION (Si… alors…) À REMPLIR
    else if (bloc.type === 'intention_si_alors') {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Plan Si… alors…'));
      if (bloc.note) card.appendChild(el('p', 'acc-muted', bloc.note));

      const fields = [
        { key: 'si', label: 'Si (déclencheur précis)', def: bloc.si || '' },
        { key: 'alors', label: 'Alors je fais (action simple)', def: bloc.alors || '' },
        { key: 'recompense', label: 'Ensuite ma récompense', def: bloc.recompense || '' },
      ];
      fields.forEach((f) => {
        const wrap = el('label', 'acc-field');
        wrap.appendChild(el('span', 'acc-field-label', f.label));
        const input = el('input', 'acc-field-input');
        input.type = 'text';
        input.value = valeursChamps[f.key] !== undefined ? String(valeursChamps[f.key]) : f.def;
        input.addEventListener('input', () => {
          if (typeof onChangeChamp === 'function') onChangeChamp(f.key, input.value);
        });
        wrap.appendChild(input);
        card.appendChild(wrap);
      });
    }

    // 4. SÉRIE DE JOURS CONSÉCUTIFS
    else if (bloc.type === 'serie') {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Chaîne de constance'));
      const row = el('div', 'acc-streak-row');
      serieNombreNode = el('span', 'acc-streak-num', `${serieJours}`);
      row.appendChild(serieNombreNode);
      row.appendChild(el('span', 'acc-streak-unit', serieJours > 1 ? 'jours de suite' : 'jour de suite'));
      card.appendChild(row);

      const dots = el('div', 'acc-streak-dots');
      const cible = Math.max(5, Math.min(14, Number(bloc.objectifJours) || 7));
      for (let i = 0; i < cible; i++) {
        dots.appendChild(el('span', i < serieJours ? 'acc-dot active' : 'acc-dot'));
      }
      card.appendChild(dots);
      if (bloc.message) card.appendChild(el('p', 'acc-muted', bloc.message));
    }

    // 5. BARRE DE PROGRESSION
    else if (bloc.type === 'progression') {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Progression'));
      const track = el('div', 'acc-progress-track');
      barreProgressionFill = el('div', 'acc-progress-fill');
      track.appendChild(barreProgressionFill);
      card.appendChild(track);
      progressionLabel = el('p', 'acc-muted', '');
      card.appendChild(progressionLabel);
      if (bloc.sousTitre) card.appendChild(el('p', 'acc-muted', bloc.sousTitre));
      majProgression();
    }

    // 6. MINUTEUR (Loi de Parkinson)
    else if (bloc.type === 'minuteur') {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Minuteur borné'));
      const totalSec = Math.max(60, Math.round((Number(bloc.minutes) || 15) * 60));
      let restant = totalSec;
      let timerId = null;

      const wrap = el('div', 'acc-timer-wrap');
      const display = el('div', 'acc-timer-display');
      const format = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      display.textContent = format(restant);

      const barTrack = el('div', 'acc-progress-track');
      const barFill = el('div', 'acc-progress-fill');
      barFill.style.width = '0%';
      barTrack.appendChild(barFill);

      const status = el('p', 'acc-muted', 'Démarrez le minuteur pour activer la loi de Parkinson.');
      const controls = el('div', 'acc-timer-controls');
      const playBtn = el('button', 'acc-btn-primary', 'Démarrer');
      playBtn.type = 'button';
      const resetBtn = el('button', 'acc-btn-secondary', 'Réinitialiser');
      resetBtn.type = 'button';

      const arreter = () => {
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
        }
        playBtn.textContent = 'Démarrer';
      };

      playBtn.addEventListener('click', () => {
        if (timerId) {
          arreter();
          status.textContent = 'Session en pause.';
          return;
        }
        playBtn.textContent = 'Pause';
        status.textContent = 'Une seule tâche jusqu’à la fin du chrono.';
        timerId = setInterval(() => {
          restant = Math.max(0, restant - 1);
          display.textContent = format(restant);
          barFill.style.width = `${Math.round(((totalSec - restant) / totalSec) * 100)}%`;
          if (restant === 0) {
            arreter();
            status.textContent = bloc.recompense || 'Session terminée !';
            card.classList.add('acc-celebrate');
            if (typeof onValiderAction === 'function') {
              onValiderAction(`timer_${blocIdx}`, bloc.titre || 'Session chronométrée');
            }
          }
        }, 1000);
      });

      resetBtn.addEventListener('click', () => {
        arreter();
        restant = totalSec;
        display.textContent = format(restant);
        barFill.style.width = '0%';
        status.textContent = 'Prêt à repartir.';
      });

      controls.appendChild(playBtn);
      controls.appendChild(resetBtn);
      wrap.appendChild(display);
      wrap.appendChild(barTrack);
      wrap.appendChild(controls);
      wrap.appendChild(status);
      card.appendChild(wrap);
    }

    // 7. CASES DU JOUR À COCHER
    else if (bloc.type === 'etapes' && Array.isArray(bloc.etapes)) {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Cases du jour à cocher'));
      const list = el('div', 'acc-steps');

      bloc.etapes.forEach((step) => {
        const sid = String(step.id || step.label);
        const cochee = idsValides.has(sid);
        const row = el(
          'button',
          `acc-step${step.prioritaire ? ' acc-step-first' : ''}${cochee ? ' acc-step-done' : ''}`
        );
        row.type = 'button';

        const check = el('span', 'acc-step-check', cochee ? '✓' : '');
        const textWrap = el('span', 'acc-step-text');
        textWrap.appendChild(el('strong', '', step.label || 'Étape'));
        if (step.duree) textWrap.appendChild(el('small', '', step.prioritaire ? `Première action · ${step.duree}` : step.duree));

        row.appendChild(check);
        row.appendChild(textWrap);

        row.addEventListener('click', async () => {
          const deja = idsValides.has(sid);
          if (deja) {
            idsValides.delete(sid);
            row.classList.remove('acc-step-done');
            check.textContent = '';
          } else {
            idsValides.add(sid);
            row.classList.add('acc-step-done', 'acc-celebrate');
            check.textContent = '✓';
          }
          majProgression();
          if (typeof onValiderAction === 'function') {
            const newStreak = await onValiderAction(sid, step.label || 'Étape');
            if (typeof newStreak === 'number' && serieNombreNode) {
              serieNombreNode.textContent = String(newStreak);
            }
          }
        });

        list.appendChild(row);
      });

      card.appendChild(list);
    }

    // 8. GRILLE HEBDOMADAIRE À COCHER
    else if (bloc.type === 'tracker_semaine' && Array.isArray(bloc.jours)) {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Suivi hebdomadaire'));
      const row = el('div', 'acc-week-grid');
      bloc.jours.forEach((jour) => {
        const key = String(jour);
        const active = joursSet.has(key);
        const btn = el('button', `acc-week-cell${active ? ' active' : ''}`);
        btn.type = 'button';
        btn.appendChild(el('span', 'acc-week-day', key));
        btn.appendChild(el('span', 'acc-week-mark', active ? '✓' : ''));
        btn.addEventListener('click', () => {
          const nowActive = !joursSet.has(key);
          if (nowActive) joursSet.add(key);
          else joursSet.delete(key);
          btn.classList.toggle('active', nowActive);
          btn.lastChild.textContent = nowActive ? '✓' : '';
          if (typeof onToggleJour === 'function') onToggleJour(key, nowActive);
        });
        row.appendChild(btn);
      });
      card.appendChild(row);
    }

    // 9. EMPLOI DU TEMPS
    else if (bloc.type === 'emploi_du_temps' && Array.isArray(bloc.creneaux)) {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Rythme conseillé'));
      const timeline = el('div', 'acc-timeline');
      bloc.creneaux.forEach((slot) => {
        const item = el('div', 'acc-slot');
        item.appendChild(el('div', 'acc-slot-day', `${slot.jour || ''} · ${slot.moment || ''}`));
        item.appendChild(el('div', 'acc-slot-action', slot.action || ''));
        timeline.appendChild(item);
      });
      card.appendChild(timeline);
    }

    // 10. JOURNAL RAPIDE À REMPLIR
    else if (bloc.type === 'journal_rapide') {
      card.appendChild(el('h3', 'acc-card-title', bloc.titre || 'Notes & bilan'));
      const area = el('textarea', 'acc-field-input');
      area.rows = 3;
      area.placeholder = bloc.placeholder || 'Écrivez votre ressenti ou votre ajustement…';
      area.value = valeursChamps.journal ? String(valeursChamps.journal) : '';
      area.addEventListener('input', () => {
        if (typeof onChangeChamp === 'function') onChangeChamp('journal', area.value);
      });
      card.appendChild(area);
    }

    grid.appendChild(card);
  });
}
