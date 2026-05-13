export interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type HotspotAction =
  | { type: 'setState'; state: string }
  | { type: 'nextSlide' }
  | { type: 'prevSlide' }
  | { type: 'openPopup'; popupId: string }
  | { type: 'playAudio'; src: string }
  | { type: 'openLink'; url: string; target?: '_blank' | '_self' };

export interface HotspotStyle {
  fontSize?: string;
  fontWeight?: string;
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  fontFamily?: string;
  background?: string;
  border?: string;
  borderRadius?: string;
  placeholderColor?: string;
}

export interface ClickHotspot {
  id: string;
  type: 'click';
  zone: Zone;
  action: HotspotAction;
  requiredForGating?: boolean;
}

export interface InputHotspot {
  id: string;
  type: 'input';
  zone: Zone;
  field: string;
  maxLength?: number;
  placeholder?: string;
  style?: HotspotStyle;
}

export type RadioMarker =
  | { type: 'dot'; color: string }
  | { type: 'check'; color: string }
  | { type: 'image'; src: string };

export interface RadioHotspot {
  id: string;
  type: 'radio';
  zone: Zone;
  field: string;
  value: string;
  selectedMarker?: RadioMarker;
  /** Видимая подпись внутри кнопки (например, "М" или "Ж") */
  label?: string;
  /** Оформление самой кнопки (видимая рамка/фон) */
  style?: HotspotStyle;
  /** Фон, когда кнопка выбрана */
  selectedBackground?: string;
  /** Цвет текста, когда кнопка выбрана */
  selectedColor?: string;
}

export interface QuizFeedback {
  correct: { nextState?: string; message?: string };
  incorrect: { nextState?: string; message?: string };
}

export interface QuizAnswerHotspot {
  id: string;
  type: 'quizAnswer';
  zone: Zone;
  quizId: string;
  answerIndex: number;
  correct: boolean;
  feedback?: QuizFeedback;
}

export interface LabelHotspot {
  id: string;
  type: 'label';
  zone: Zone;
  text: string;
  style?: HotspotStyle;
}

export type Hotspot =
  | ClickHotspot
  | InputHotspot
  | RadioHotspot
  | QuizAnswerHotspot
  | LabelHotspot;

export type Gating =
  | { type: 'none' }
  | { type: 'allStatesVisited' }
  | { type: 'fieldsFilled'; fields: string[] }
  | { type: 'quizAnswered'; quizId: string }
  | { type: 'allHotspotsClicked' }
  | { type: 'puzzleSolved' };

export interface SlideCommon {
  id: string;
  order: number;
  title?: string;
  next?: string;
  prev?: string;
  gating?: Gating;
}

export interface StandaloneSlide extends SlideCommon {
  type: 'standalone';
  image: string;
  hotspots?: Hotspot[];
}

export interface CompositeState {
  id: string;
  image: string;
  hotspots?: Hotspot[];
  audio?: { src: string; volume?: number };
}

export interface CompositeSlide extends SlideCommon {
  type: 'composite';
  states: CompositeState[];
  initialState: string;
  hotspots?: Hotspot[];
}

export type PuzzleOnIncorrect =
  | 'returnWrongToStart'
  | 'returnAllToStart'
  | 'highlightOnly';

export interface PuzzlePiece {
  id: string;
  image: string;
  startPosition: Zone;
}

export interface PuzzleSlot {
  id: string;
  number?: number;
  zone: Zone;
  correctPieceId: string;
}

export interface PuzzleCheckButton {
  zone: Zone;
  inactiveOpacity?: number;
}

export interface PuzzleSlide extends SlideCommon {
  type: 'puzzle';
  background: string;
  pieces: PuzzlePiece[];
  slots: PuzzleSlot[];
  checkButton: PuzzleCheckButton;
  onIncorrect?: PuzzleOnIncorrect;
}

export interface CertificateSlide extends SlideCommon {
  type: 'certificate';
  /** имя файла-фона в /public/images/, например "Сертификат.png" */
  image?: string;
  /** зона, в которую вписывается имя ученика (в % от размеров картинки) */
  nameZone?: Zone;
  /** цвет имени, по умолчанию #3c1e0a */
  nameColor?: string;
}

export interface SelectGameOption {
  id: string;
  zone: Zone;
  correct: boolean;
  label?: string;
}

export interface SelectGameSlide extends SlideCommon {
  type: 'selectGame';
  image: string;
  title?: string;
  instruction?: string;
  options: SelectGameOption[];
  checkButton: { zone: Zone; inactiveOpacity?: number };
  onIncorrect?: 'clearAll' | 'clearWrong' | 'keep';
}

export type YesNoAnswer = 'yes' | 'no';

export interface YesNoRow {
  id: string;
  label?: string;
  yesZone: Zone;
  noZone: Zone;
  correct: YesNoAnswer;
}

export interface YesNoGameSlide extends SlideCommon {
  type: 'yesNoGame';
  image: string;
  rows: YesNoRow[];
  checkButton: { zone: Zone; inactiveOpacity?: number };
  onIncorrect?: 'clearAll' | 'clearWrong' | 'keep';
}

export interface MazeGameStep {
  id: string;
  zone: Zone;
  label?: string;
}

export interface MazeGameSlide extends SlideCommon {
  type: 'mazeGame';
  image: string;
  title?: string;
  instruction?: string;
  /** правильный путь, стрелки в правильном порядке */
  steps: MazeGameStep[];
  /** «ложные» стрелки — клик по ним сбрасывает прогресс */
  wrongArrows?: MazeGameStep[];
}

export interface PuzzleGamePiece {
  id: string;
  image: string;
  /** номер правильного слота, 1-based */
  correctSlot: number;
}

export type PuzzleGamePreset = 'mines-warning' | 'bpla-warning';

export interface PuzzleGameSlide extends SlideCommon {
  type: 'puzzleGame';
  title?: string;
  instruction?: string;
  footer?: string;
  grid: { cols: number; rows: number };
  /** режим нарезки: один целый источник-картинка, режется по сетке на равные части */
  source?: string;
  /** или программный пресет (рисует знак canvas'ом и режет) */
  preset?: PuzzleGamePreset;
  /** или явный список готовых кусочков (старый путь, не рекомендуется — размеры могут не совпадать) */
  pieces?: PuzzleGamePiece[];
  onIncorrect?: PuzzleOnIncorrect;
  theme?: 'purple' | 'green' | 'blue' | 'amber';
}

export type Slide =
  | StandaloneSlide
  | CompositeSlide
  | PuzzleSlide
  | PuzzleGameSlide
  | SelectGameSlide
  | MazeGameSlide
  | YesNoGameSlide
  | CertificateSlide;

export interface SlidesMeta {
  title: string;
  totalSlides: number;
  version: number;
}

export interface SlidesDocument {
  meta: SlidesMeta;
  slides: Slide[];
}

export type Gender = 'M' | 'F';

export interface UserInfo {
  firstName: string;
  lastName: string;
  gender: Gender | '';
}

export interface Progress {
  currentSlideId: string;
  user: UserInfo;
  visitedStates: Record<string, string[]>;
  filledFields: Record<string, unknown>;
  quizAnswers: Record<string, { answerIndex: number; correct: boolean }>;
  puzzleStates: Record<
    string,
    { solved: boolean; placements: Record<string, string> }
  >;
  completedSlides: string[];
  clickedHotspots: Record<string, string[]>;
}
