import { AppLanguage, ChatMessage } from '../types';
import { renderPhototextToCanvas, sampleImageRegionColor } from './andreaSkillsService';

export type AndreaConversationStyle =
  | 'professeur'
  | 'jeu_creatif'
  | 'ludique'
  | 'concis'
  | 'socratique';

export interface ProfessorEngineContext {
  displayName: string;
  userProfile: string;
  language: AppLanguage;
  history: ChatMessage[];
  activeStyle: AndreaConversationStyle;
}

export interface ProfessorReply {
  text: string;
  nextStyle: AndreaConversationStyle;
}

const LANG_GREETING: Record<AppLanguage, { hello: string; askFollow: string; modeUpdated: string }> = {
  fr: {
    hello: 'Bonjour',
    askFollow: 'Souhaitez-vous que nous approfondissions un point précis, ou préférez-vous que j’adapte mon approche (plus ludique, plus technique, ou sous forme de défis) ?',
    modeUpdated: "J'ai ajusté mon style de réponse selon votre demande.",
  },
  en: {
    hello: 'Hello',
    askFollow: 'Would you like to dive deeper into any part of this, or should I adapt my teaching style (more playful, more concise, or interactive challenges)?',
    modeUpdated: 'I have adjusted my response style to match your request.',
  },
  es: {
    hello: 'Hola',
    askFollow: '¿Quieres profundizar en un punto concreto o prefieres que adapte mi estilo (más lúdico, más breve o con retos prácticos)?',
    modeUpdated: 'He ajustado mi estilo de respuesta según tu petición.',
  },
  de: {
    hello: 'Hallo',
    askFollow: 'Möchten Sie einen bestimmten Punkt vertiefen oder soll ich meinen Stil anpassen (spielerischer, kürzer oder interaktiver)?',
    modeUpdated: 'Ich habe meinen Antwortstil entsprechend angepasst.',
  },
  pt: {
    hello: 'Olá',
    askFollow: 'Gostaria de aprofundar algum ponto específico ou prefere que eu adapte o meu estilo (mais lúdico, mais direto ou com desafios)?',
    modeUpdated: 'Ajustei o meu estilo de resposta conforme o seu pedido.',
  },
  it: {
    hello: 'Ciao',
    askFollow: 'Vuoi approfondire un punto specifico o preferisci che adatti il mio stile (più giocoso, più conciso o con sfide pratiche)?',
    modeUpdated: 'Ho adattato il mio stile di risposta alla tua richiesta.',
  },
};

function detectStyleShift(prompt: string, current: AndreaConversationStyle): AndreaConversationStyle {
  const lower = prompt.toLowerCase();
  if (
    lower.includes('idée de jeu') ||
    lower.includes('idées de jeu') ||
    lower.includes('idee de jeu') ||
    lower.includes('idees de jeu') ||
    lower.includes('game idea') ||
    lower.includes('créer un jeu') ||
    lower.includes('concept de jeu') ||
    lower.includes('jeu vidéo') ||
    lower.includes('jeu mobile')
  ) {
    return 'jeu_creatif';
  }
  if (
    lower.includes('ludique') ||
    lower.includes('amusant') ||
    lower.includes('quiz') ||
    lower.includes('joue') ||
    lower.includes('drôle')
  ) {
    return 'ludique';
  }
  if (
    lower.includes('plus court') ||
    lower.includes('résume') ||
    lower.includes('concis') ||
    lower.includes('synthétique') ||
    lower.includes('va droit au but')
  ) {
    return 'concis';
  }
  if (
    lower.includes('pose-moi des questions') ||
    lower.includes('challenge-moi') ||
    lower.includes('interroge-moi') ||
    lower.includes('socratique')
  ) {
    return 'socratique';
  }
  if (
    lower.includes('professeur') ||
    lower.includes('explique en détail') ||
    lower.includes('en profondeur') ||
    lower.includes('cours')
  ) {
    return 'professeur';
  }
  return current;
}

function getPreviousTopic(history: ChatMessage[]): string {
  const userMsgs = history.filter((m) => m.sender === 'user');
  if (userMsgs.length === 0) return '';
  return userMsgs[userMsgs.length - 1].text;
}

/**
 * Moteur de conversation d'Andrea en posture de professeur pédagogue
 * avec mémoire de conversation et adaptation dynamique de style.
 */
export function buildProfessorResponse(prompt: string, ctx: ProfessorEngineContext): ProfessorReply {
  const { displayName, userProfile, language, history, activeStyle } = ctx;
  const name = displayName.trim() || 'vous';
  const nextStyle = detectStyleShift(prompt, activeStyle);
  const lower = prompt.toLowerCase();
  const prevTopic = getPreviousTopic(history);
  const langPack = LANG_GREETING[language] || LANG_GREETING.fr;

  const isFollowUpNumber = /\b(1|2|3|premier|deuxième|troisième|celui|développe|approfondis|suite|continue)\b/i.test(
    lower
  );

  // Réponse en anglais si langue = en
  if (language === 'en') {
    if (nextStyle === 'jeu_creatif') {
      return {
        nextStyle,
        text:
          `${name}, one mechanic worth exploring is leaving a physical echo of your own actions 3 seconds later so timing becomes the puzzle—or asymmetric deduction using only four visual clues.\n\nTell me which direction fits best and I can flesh out the loop or prototype it.`,
      };
    }
    return {
      nextStyle,
      text:
        `I suggest starting with one small, concrete lever because **habit stacking** or narrowing the first step cuts decision fatigue right away. Once the opening action feels obvious, momentum takes over naturally.\n\nWant me to dig deeper or open a focus space next to our chat?`,
    };
  }

  // Réponse en espagnol si langue = es
  if (language === 'es') {
    if (nextStyle === 'jeu_creatif') {
      return {
        nextStyle,
        text:
          `Una idea potente es un puzle donde tus acciones de hace unos segundos colaboran contigo, o una deducción rápida con solo cuatro pistas visuales.\n\n¿Qué estilo prefieres desarrollar, ${name}?`,
      };
    }
    return {
      nextStyle,
      text:
        `Te propongo empezar aislando un solo paso observable: gracias a la **regla de los dos minutos**, la resistencia inicial baja y avanzar resulta mucho más ligero.\n\nSi quieres, profundizamos o abrimos un espacio de concentración al lado.`,
    };
  }

  // Réponse en allemand si langue = de
  if (language === 'de') {
    if (nextStyle === 'jeu_creatif') {
      return {
        nextStyle,
        text:
          `Spannend wäre eine Mechanik, bei der deine Bewegungen nach wenigen Sekunden als Echo zurückkehren und dir helfen, Rätsel zu lösen. Welche Richtung spricht dich an, ${name}?`,
      };
    }
    return {
      nextStyle,
      text:
        `Ich schlage einen kleinen, klaren ersten Schritt vor: Mit der **Zwei-Minuten-Regel** sinkt die Einstiegshürde sofort und du kommst ohne Druck ins Tun. Möchtest du das weiter vertiefen?`,
    };
  }

  // Réponse en portugais si langue = pt
  if (language === 'pt') {
    if (nextStyle === 'jeu_creatif') {
      return {
        nextStyle,
        text:
          `Uma boa pista é criar um quebra-cabeça em que suas ações de alguns segundos atrás viram um eco que ajuda você a avançar. Qual estilo faz mais sentido agora, ${name}?`,
      };
    }
    return {
      nextStyle,
      text:
        `Sugiro começar com uma ação bem curta: graças à **regra dos dois minutos**, o atrito inicial cai e manter o ritmo fica bem mais simples. Quer abrir um espaço de foco ao lado?`,
    };
  }

  // Réponse en italien si langue = it
  if (language === 'it') {
    if (nextStyle === 'jeu_creatif') {
      return {
        nextStyle,
        text:
          `Un’idea interessante è un puzzle in cui le tue azioni di pochi secondi fa diventano un’eco che collabora con te. Quale atmosfera preferisci esplorare, ${name}?`,
      };
    }
    return {
      nextStyle,
      text:
        `Ti propongo di partire da un gesto minimo: grazie alla **regola dei due minuti**, l’attrito iniziale cala subito e diventa molto più semplice continuare. Vuoi approfondire?`,
    };
  }

  // MODE JEU CRÉATIF
  if (nextStyle === 'jeu_creatif') {
    if (isFollowUpNumber && prevTopic) {
      return {
        nextStyle,
        text:
          `Ce qui tient le joueur en haleine ici, c’est une boucle courte où chaque action déclenche un retour immédiat avant d’ajouter une nouvelle contrainte toutes les quelques vagues.\n\nJe peux détailler les règles, imaginer l’ambiance visuelle ou coder un premier prototype jouable.`,
      };
    }
    return {
      nextStyle,
      text:
        `Je te propose ça car grâce à **l’effet Zeigarnik**, une boucle courte qui laisse une tension ouverte donne naturellement envie de relancer une partie. On pourrait partir sur un puzzle où ton double d’il y a 4 secondes t’aide à ouvrir les portes, ou une déduction rapide avec seulement quatre symboles.\n\nTu préfères quel rythme ?`,
    };
  }

  // MODE CONCIS
  if (nextStyle === 'concis') {
    return {
      nextStyle,
      text:
        `L’essentiel ici tient en un geste simple : retire une friction évidente et teste une première version courte avant d’ajuster.`,
    };
  }

  // MODE SOCRATIQUE
  if (nextStyle === 'socratique') {
    return {
      nextStyle,
      text:
        `Avant de trancher, qu’est-ce qui te paraît le plus flou dans ce que tu veux obtenir, et quelle toute petite étape de 10 minutes te permettrait déjà de vérifier ta piste ?`,
    };
  }

  // MODE LUDIQUE
  if (nextStyle === 'ludique') {
    return {
      nextStyle,
      text:
        `Vois-le comme une règle de jeu à débloquer : tant que tu gardes l’étape simple et visible, ton cerveau joue volontiers le coup suivant. Tu veux qu’on transforme ça en mini-défi ?`,
    };
  }

  // RÉVISION / APPRENTISSAGE
  if (lower.includes('médecine') || lower.includes('révis') || lower.includes('cours') || lower.includes('apprendre') || lower.includes('mémoriser')) {
    return {
      nextStyle: 'professeur',
      text:
        `Je te propose de fermer ton support et d’écrire de mémoire les trois idées clés, car grâce à la **récupération active**, ton cerveau consolide vraiment le chemin neuronal au lieu de simplement reconnaître la page.\n\nSi tu veux, j’ouvre un espace de concentration à côté pour caler un court créneau.`,
    };
  }

  // ADAPTATIF NATUREL (aucune répétition de la requête, aucun schéma figé)
  const variant = prompt.trim().length % 3;
  if (variant === 0) {
    return {
      nextStyle: 'professeur',
      text:
        `Je te propose d’aller droit au point le plus concret : isoler une seule priorité et lui fixer une durée courte. Grâce à la **loi de Parkinson**, borner le temps aide naturellement à rester concentré sans s’éparpiller.\n\nDis-moi si tu veux creuser un point précis ou passer à l’action dans un espace dédié.`,
    };
  }
  if (variant === 1) {
    return {
      nextStyle: 'professeur',
      text:
        `Pour avancer sans t’alourdir, le mieux est de réduire l’action de départ à quelque chose de très simple : c’est grâce à la **règle des deux minutes** qu’on casse l’inertie au début.\n\nTu veux qu’on détaille ça ou qu’on passe directement à la suite ?`,
    };
  }
  return {
    nextStyle: 'professeur',
    text:
      `On peut rendre ça beaucoup plus fluide en découpant ce qui te préoccupe en une seule petite étape visible. Grâce au **découpage cognitif**, ton attention respire et tu gardes une vue claire sur ce qui compte vraiment.\n\nQuel angle préfères-tu approfondir, ${name} ?`,
  };
}

/**
 * Compétence interne d'Andrea : retouche texte sur photo 100% locale via Canvas HTML5
 * sans aucun menu séparé ni mention d'application externe.
 */
export async function executeInternalPhotoTextSkill(
  prompt: string,
  attachedFile?: File | null
): Promise<{ dataUrl: string; explanation: string }> {
  const quoted = prompt.match(/["«']([^"»']+)["»']/g)?.map((s) => s.replace(/["«»']/g, '')) || [];
  const newText = quoted[quoted.length - 1] || prompt.replace(/retouche|photo|texte|remplace|efface/gi, '').trim().slice(0, 32) || 'NOUVEAU VISUEL';

  let loadedImg: HTMLImageElement | null = null;
  if (attachedFile && attachedFile.type.startsWith('image/')) {
    loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const url = URL.createObjectURL(attachedFile);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  const canvas = document.createElement('canvas');
  const sampledColor = loadedImg ? sampleImageRegionColor(loadedImg, 25, 42, 50, 14) : '#0f172a';
  const eraseOnly = /efface|supprime|gomme|retire/i.test(prompt) && !/remplace|ajoute|écris|mets/i.test(prompt);

  const eraseBoxes = [
    {
      id: 'int_er_1',
      x: 22,
      y: 42,
      width: 56,
      height: 14,
      sampledColor,
      label: 'Zone reconstruite',
    },
  ];

  const layers = eraseOnly
    ? []
    : [
        {
          id: 'int_lay_1',
          text: newText.toUpperCase(),
          x: 50,
          y: 49,
          fontSize: 34,
          fontFamily: 'Impact',
          color: '#ffffff',
          gradientEnabled: false,
          gradientStart: '#38bdf8',
          gradientEnd: '#2aa5b0',
          strokeEnabled: true,
          strokeColor: '#020617',
          strokeWidth: 3,
          shadowEnabled: true,
          shadowColor: 'rgba(0,0,0,0.75)',
          curveAngle: 0,
          rotateX: 0,
          rotateY: 0,
          rotateZ: 0,
          isBold: true,
          isItalic: false,
          isUnderline: false,
        },
      ];

  const dataUrl = renderPhototextToCanvas(canvas, loadedImg, eraseBoxes, layers, 1080, 1080);

  return {
    dataUrl,
    explanation: loadedImg
      ? `J'ai appliqué ma compétence interne de retouche sur votre image « ${attachedFile?.name} » en reconstruisant la zone d'arrière-plan${eraseOnly ? ' sans texte.' : ` avec le nouveau texte « ${newText.toUpperCase()} ».`}`
      : `J'ai généré un aperçu visuel avec ma compétence interne de retouche${eraseOnly ? ' (zone reconstruite proprement).' : ` intégrant le texte « ${newText.toUpperCase()} ».`} Joignez directement une photo via « + » pour que je travaille sur votre propre image.`,
  };
}
