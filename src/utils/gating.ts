import type { Hotspot, Progress, Slide, UserInfo } from '../types/slides';

export interface GatingContext {
  slide: Slide;
  progress: Progress;
}

export type GatingReason =
  | 'fillFields'
  | 'visitAllStates'
  | 'clickAllHotspots'
  | 'answerQuiz'
  | 'solveGame';

export interface GatingResult {
  passed: boolean;
  reasons: GatingReason[];
}

const GAME_TYPES: Slide['type'][] = [
  'puzzle',
  'puzzleGame',
  'selectGame',
  'mazeGame',
  'yesNoGame',
];

function collectHotspots(slide: Slide): Hotspot[] {
  if (slide.type === 'standalone') return slide.hotspots ?? [];
  if (slide.type === 'composite') {
    return [
      ...(slide.hotspots ?? []),
      ...slide.states.flatMap((st) => st.hotspots ?? []),
    ];
  }
  return [];
}

function isFieldFilled(field: string, progress: Progress): boolean {
  const userVal = readUserField(progress.user, field);
  if (userVal !== undefined) return userVal !== null && userVal !== '';
  const v = progress.filledFields[field];
  return v !== undefined && v !== null && v !== '';
}

export function evaluateGating({ slide, progress }: GatingContext): GatingResult {
  const reasons: GatingReason[] = [];

  // 1) Игровые слайды — требуем «решено»
  if (GAME_TYPES.includes(slide.type)) {
    const solved = Boolean(progress.puzzleStates[slide.id]?.solved);
    if (!solved) reasons.push('solveGame');
  }

  // 2) Композитные слайды с несколькими состояниями — все должны быть посещены
  if (slide.type === 'composite' && slide.states.length > 1) {
    const visited = progress.visitedStates[slide.id] ?? [];
    const allVisited = slide.states.every((s) => visited.includes(s.id));
    if (!allVisited) reasons.push('visitAllStates');
  }

  // 3) Поля (input / radio) — все должны быть заполнены
  if (slide.type === 'standalone' || slide.type === 'composite') {
    const hotspots = collectHotspots(slide);
    const fields = new Set<string>();
    for (const h of hotspots) {
      if (h.type === 'input' || h.type === 'radio') fields.add(h.field);
    }
    for (const f of fields) {
      if (!isFieldFilled(f, progress)) {
        reasons.push('fillFields');
        break;
      }
    }

    // 4) Кликабельные точки с явным флагом requiredForGating === true
    const required = hotspots.filter(
      (h) => h.type === 'click' && h.requiredForGating === true,
    );
    if (required.length > 0) {
      const clicked = progress.clickedHotspots[slide.id] ?? [];
      const allClicked = required.every((h) => clicked.includes(h.id));
      if (!allClicked) reasons.push('clickAllHotspots');
    }
  }

  // 5) Явный gating в JSON — учитываем как дополнительное условие
  const explicit = slide.gating;
  if (explicit && explicit.type !== 'none') {
    switch (explicit.type) {
      case 'allStatesVisited': {
        if (slide.type === 'composite') {
          const visited = progress.visitedStates[slide.id] ?? [];
          if (!slide.states.every((s) => visited.includes(s.id))) {
            if (!reasons.includes('visitAllStates')) reasons.push('visitAllStates');
          }
        }
        break;
      }
      case 'fieldsFilled': {
        for (const f of explicit.fields) {
          if (!isFieldFilled(f, progress)) {
            if (!reasons.includes('fillFields')) reasons.push('fillFields');
            break;
          }
        }
        break;
      }
      case 'quizAnswered': {
        if (!progress.quizAnswers[explicit.quizId]) reasons.push('answerQuiz');
        break;
      }
      case 'allHotspotsClicked': {
        if (slide.type === 'standalone' || slide.type === 'composite') {
          const hotspots = collectHotspots(slide);
          const required = hotspots.filter(
            (h) => h.type === 'click' && h.requiredForGating !== false,
          );
          const clicked = progress.clickedHotspots[slide.id] ?? [];
          if (!required.every((h) => clicked.includes(h.id))) {
            if (!reasons.includes('clickAllHotspots')) reasons.push('clickAllHotspots');
          }
        }
        break;
      }
      case 'puzzleSolved': {
        if (!progress.puzzleStates[slide.id]?.solved) {
          if (!reasons.includes('solveGame')) reasons.push('solveGame');
        }
        break;
      }
    }
  }

  return { passed: reasons.length === 0, reasons };
}

export function isGatingPassed(ctx: GatingContext): boolean {
  return evaluateGating(ctx).passed;
}

export function describeGatingReasons(reasons: GatingReason[]): string {
  const parts = reasons.map((r) => {
    switch (r) {
      case 'fillFields':
        return 'заполни все поля';
      case 'visitAllStates':
        return 'посмотри все карточки';
      case 'clickAllHotspots':
        return 'нажми все нужные кнопки';
      case 'answerQuiz':
        return 'ответь на вопрос';
      case 'solveGame':
        return 'пройди задание до конца';
    }
  });
  return parts.join(' · ');
}

function readUserField(user: UserInfo, field: string): string | undefined {
  if (field === 'firstName') return user.firstName;
  if (field === 'lastName') return user.lastName;
  if (field === 'gender') return user.gender;
  return undefined;
}
