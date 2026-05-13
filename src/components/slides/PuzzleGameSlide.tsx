import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCourseStore } from '../../store/useCourseStore';
import type { PuzzleGameSlide as PuzzleGameSlideType } from '../../types/slides';
import { renderMinesWarningPieces, renderBplaWarningPieces } from '../../utils/puzzlePresets';

interface Props {
  slide: PuzzleGameSlideType;
  imagesBase: string;
}

const THEMES = {
  purple: {
    bg: '#2d1b4e',
    arch: '#6c5ce7',
    gridBg: '#c8daf0',
    cellBorder: '#8fa8c8',
    cellText: '#a0bcd4',
    cellHoverBg: 'rgba(108,92,231,0.15)',
    cellHoverBorder: '#6c5ce7',
    subtitle: '#e0d4ff',
    checkActive: '#e74c3c',
    checkHover: '#c0392b',
    checkGlow: 'rgba(231,76,60,0.5)',
    instructionsBg: '#c8daf0',
    instructionsText: '#2d1b4e',
  },
  green: {
    bg: '#143627',
    arch: '#1f8a5a',
    gridBg: '#d9f3e1',
    cellBorder: '#86b99b',
    cellText: '#7fa794',
    cellHoverBg: 'rgba(31,138,90,0.15)',
    cellHoverBorder: '#1f8a5a',
    subtitle: '#d0f0d8',
    checkActive: '#e74c3c',
    checkHover: '#c0392b',
    checkGlow: 'rgba(231,76,60,0.5)',
    instructionsBg: '#d9f3e1',
    instructionsText: '#143627',
  },
  blue: {
    bg: '#172554',
    arch: '#3b82f6',
    gridBg: '#dbeafe',
    cellBorder: '#93c5fd',
    cellText: '#9db8dc',
    cellHoverBg: 'rgba(59,130,246,0.15)',
    cellHoverBorder: '#3b82f6',
    subtitle: '#d4dcff',
    checkActive: '#e74c3c',
    checkHover: '#c0392b',
    checkGlow: 'rgba(231,76,60,0.5)',
    instructionsBg: '#dbeafe',
    instructionsText: '#172554',
  },
  amber: {
    bg: '#78350f',
    arch: '#d97706',
    gridBg: '#fef3c7',
    cellBorder: '#d4b16a',
    cellText: '#b89d6a',
    cellHoverBg: 'rgba(217,119,6,0.15)',
    cellHoverBorder: '#d97706',
    subtitle: '#fed7aa',
    checkActive: '#e74c3c',
    checkHover: '#c0392b',
    checkGlow: 'rgba(231,76,60,0.5)',
    instructionsBg: '#fef3c7',
    instructionsText: '#78350f',
  },
};

const PIECE_SIZE = 140; // px

interface PieceData {
  id: string;
  correctIndex: number; // 0-based slot index
  imgSrc: string; // dataURL или URL для рендера
  /** если нарезаем из одной картинки CSS-ом: позиция в общей картинке */
  bgSlice?: { cols: number; rows: number; col: number; row: number; src: string };
}

export function PuzzleGameSlide({ slide, imagesBase }: Props) {
  const theme = THEMES[slide.theme ?? 'purple'];
  const { cols, rows } = slide.grid;
  const totalSlots = cols * rows;

  const puzzleState = useCourseStore((s) => s.puzzleStates[slide.id]);
  const setPlacement = useCourseStore((s) => s.setPuzzlePlacement);
  const removePlacement = useCourseStore((s) => s.removePuzzlePlacement);
  const setPuzzleSolved = useCourseStore((s) => s.setPuzzleSolved);
  const resetPuzzle = useCourseStore((s) => s.resetPuzzle);

  const placements = puzzleState?.placements ?? {}; // slotId -> pieceId
  const solved = puzzleState?.solved ?? false;

  const [activeId, setActiveId] = useState<string | null>(null);
  const [resultModal, setResultModal] = useState<null | 'success' | 'fail'>(null);

  // Готовим данные кусочков (dataURL / CSS-slice) в зависимости от режима
  const [piecesData, setPiecesData] = useState<PieceData[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function build() {
      const data = await buildPieces(slide, imagesBase);
      if (!cancelled) setPiecesData(data);
    }
    build();
    return () => {
      cancelled = true;
    };
  }, [slide, imagesBase]);

  const slotIds = useMemo(
    () => Array.from({ length: totalSlots }, (_, i) => `s${i + 1}`),
    [totalSlots],
  );

  // Стабильный перемешанный порядок для банка (зависит от id слайда)
  const shuffledOrder = useMemo(() => {
    if (!piecesData) return [];
    return shuffleSeeded(
      piecesData.map((p) => p.id),
      slide.id,
    );
  }, [piecesData, slide.id]);

  // ВАЖНО: все хуки вызываем ДО любого раннего return
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 3 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 5 } }),
  );

  if (!piecesData) {
    return (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{ background: theme.bg, color: '#fff' }}
      >
        Загрузка пазла…
      </div>
    );
  }

  const placedSet = new Set(Object.values(placements));
  const slotByPiece: Record<string, string> = {};
  for (const [sId, pId] of Object.entries(placements)) slotByPiece[pId] = sId;

  const allPlaced = slotIds.every((sid) => placements[sid]);
  const checkEnabled = allPlaced && !solved;

  function handleDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const pieceId = String(e.active.id);
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId || overId === '__bank__') {
      const current = slotByPiece[pieceId];
      if (current) removePlacement(slide.id, current);
      return;
    }
    if (placements[overId] && placements[overId] !== pieceId) return;
    setPlacement(slide.id, overId, pieceId);
  }

  function handleCheck() {
    if (!checkEnabled) return;
    let allCorrect = true;
    for (let i = 0; i < totalSlots; i++) {
      const slotId = slotIds[i];
      const placedPieceId = placements[slotId];
      const piece = piecesData!.find((p) => p.id === placedPieceId);
      if (!piece || piece.correctIndex !== i) {
        allCorrect = false;
        break;
      }
    }
    if (allCorrect) {
      setPuzzleSolved(slide.id, true);
      setResultModal('success');
    } else {
      setResultModal('fail');
    }
  }

  function closeResult() {
    const wasFail = resultModal === 'fail';
    setResultModal(null);
    if (wasFail) {
      // Возвращаем неправильные в банк
      const mode = slide.onIncorrect ?? 'returnWrongToStart';
      if (mode === 'returnAllToStart') {
        resetPuzzle(slide.id);
      } else if (mode === 'returnWrongToStart') {
        for (let i = 0; i < totalSlots; i++) {
          const slotId = slotIds[i];
          const placedPieceId = placements[slotId];
          const piece = piecesData!.find((p) => p.id === placedPieceId);
          if (placedPieceId && (!piece || piece.correctIndex !== i)) {
            removePlacement(slide.id, slotId);
          }
        }
      }
    }
  }

  const activePiece = activeId ? piecesData.find((p) => p.id === activeId) : null;

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="relative h-full w-full overflow-y-auto" style={{ background: theme.bg }}>
        {/* верхняя арка */}
        <div
          className="pointer-events-none absolute left-0 right-0 top-0"
          style={{
            height: 220,
            background: theme.arch,
            borderRadius: '0 0 50% 50% / 0 0 100% 100%',
            zIndex: 0,
          }}
        />

        <div className="relative mx-auto max-w-5xl px-5 py-8" style={{ zIndex: 1 }}>
          {slide.title && (
            <h1 className="mb-2 text-xl font-bold text-white md:text-2xl">{slide.title}</h1>
          )}
          {slide.instruction && (
            <p className="mb-6 max-w-xl text-sm leading-snug md:text-base" style={{ color: theme.subtitle }}>
              {slide.instruction}
            </p>
          )}

          {/* Игровое поле */}
          <div className="flex flex-wrap items-start justify-center gap-8">
            {/* Слоты */}
            <div
              className="grid rounded-xl p-1.5"
              style={{
                gridTemplateColumns: `repeat(${cols}, ${PIECE_SIZE}px)`,
                gridTemplateRows: `repeat(${rows}, ${PIECE_SIZE}px)`,
                background: theme.gridBg,
              }}
            >
              {slotIds.map((slotId, idx) => {
                const pieceId = placements[slotId];
                const piece = pieceId ? piecesData.find((p) => p.id === pieceId) : null;
                return (
                  <DropCell
                    key={slotId}
                    slotId={slotId}
                    number={idx + 1}
                    theme={theme}
                    piece={piece ?? null}
                    solved={solved}
                  />
                );
              })}
            </div>

            {/* Банк */}
            <BankDroppable>
              <div
                className="grid gap-2"
                style={{
                  gridTemplateColumns: `repeat(${cols}, ${PIECE_SIZE}px)`,
                  gridTemplateRows: `repeat(${rows}, ${PIECE_SIZE}px)`,
                }}
              >
                {shuffledOrder.map((pid) => {
                  const piece = piecesData.find((p) => p.id === pid)!;
                  const inBank = !placedSet.has(pid);
                  return (
                    <div
                      key={pid}
                      style={{
                        width: PIECE_SIZE,
                        height: PIECE_SIZE,
                        visibility: inBank ? 'visible' : 'hidden',
                      }}
                    >
                      {inBank && <PuzzlePiece piece={piece} dragging={activeId === pid} />}
                    </div>
                  );
                })}
              </div>
            </BankDroppable>
          </div>

          {/* Кнопка Проверить */}
          <button
            onClick={handleCheck}
            disabled={!checkEnabled}
            className="mx-auto mt-7 block rounded-full px-12 py-3.5 font-bold uppercase tracking-wider text-white transition-all"
            style={{
              background: checkEnabled ? theme.checkActive : '#b0b0b0',
              cursor: checkEnabled ? 'pointer' : 'not-allowed',
              boxShadow: checkEnabled ? `0 4px 18px ${theme.checkGlow}` : 'none',
              letterSpacing: '1px',
              fontSize: 18,
            }}
            onMouseEnter={(e) => {
              if (checkEnabled) e.currentTarget.style.background = theme.checkHover;
            }}
            onMouseLeave={(e) => {
              if (checkEnabled) e.currentTarget.style.background = theme.checkActive;
            }}
          >
            Проверить
          </button>

          {slide.footer && (
            <div
              className="mx-auto mt-6 max-w-2xl rounded-xl px-5 py-3 text-center text-sm leading-snug"
              style={{ background: theme.instructionsBg, color: theme.instructionsText }}
            >
              {slide.footer}
            </div>
          )}
        </div>

        {resultModal && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.7)' }}
          >
            <div
              className="animate-[popIn_0.35s_ease] rounded-2xl bg-white px-12 py-10 text-center shadow-2xl"
              style={{
                maxWidth: 420,
                borderTop: `6px solid ${resultModal === 'success' ? '#27ae60' : '#e74c3c'}`,
              }}
            >
              <h2 className="mb-2 text-2xl font-bold text-neutral-900">
                {resultModal === 'success' ? 'Молодец!' : 'Попробуй ещё раз!'}
              </h2>
              <p className="mb-5 text-sm text-neutral-600">
                {resultModal === 'success'
                  ? 'Ты правильно собрал предупреждающий знак!'
                  : 'Некоторые части стоят не на своём месте. Попробуй переставить их.'}
              </p>
              <button
                onClick={closeResult}
                className="rounded-full px-8 py-2.5 font-semibold text-white transition-transform hover:scale-105"
                style={{ background: resultModal === 'success' ? '#27ae60' : '#e74c3c' }}
              >
                OK
              </button>
            </div>
          </div>
        )}
      </div>

      <DragOverlay>
        {activePiece && (
          <div
            style={{
              width: PIECE_SIZE,
              height: PIECE_SIZE,
              filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.55))',
              transform: 'scale(1.05)',
              opacity: 0.9,
            }}
          >
            <PieceVisual piece={activePiece} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

function DropCell({
  slotId,
  number,
  theme,
  piece,
  solved,
}: {
  slotId: string;
  number: number;
  theme: (typeof THEMES)[keyof typeof THEMES];
  piece: PieceData | null;
  solved: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId });
  const empty = !piece;
  return (
    <div
      ref={setNodeRef}
      className="relative flex items-center justify-center"
      style={{
        width: PIECE_SIZE,
        height: PIECE_SIZE,
        outline: empty
          ? `2px dashed ${isOver ? theme.cellHoverBorder : theme.cellBorder}`
          : 'none',
        outlineOffset: -2,
        background: empty ? (isOver ? theme.cellHoverBg : 'transparent') : 'transparent',
        transition: 'background 0.2s, outline-color 0.2s',
      }}
    >
      {empty && (
        <span className="pointer-events-none select-none text-5xl font-bold" style={{ color: theme.cellText }}>
          {number}
        </span>
      )}
      {piece && <PuzzlePiece piece={piece} dragging={false} inSlot={true} solved={solved} />}
    </div>
  );
}

function BankDroppable({ children }: { children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id: '__bank__' });
  return <div ref={setNodeRef}>{children}</div>;
}

function PuzzlePiece({
  piece,
  dragging,
  inSlot,
  solved,
}: {
  piece: PieceData;
  dragging: boolean;
  inSlot?: boolean;
  solved?: boolean;
}) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: piece.id,
    disabled: solved,
  });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={{
        width: inSlot ? '100%' : PIECE_SIZE,
        height: inSlot ? '100%' : PIECE_SIZE,
        cursor: solved ? 'default' : isDragging || dragging ? 'grabbing' : 'grab',
        opacity: isDragging ? 0 : 1,
        borderRadius: inSlot ? 0 : 6,
        overflow: 'hidden',
        userSelect: 'none',
        touchAction: 'none',
        transition: isDragging ? 'none' : 'transform 0.15s, box-shadow 0.15s',
      }}
      onMouseEnter={(e) => {
        if (!inSlot && !solved) {
          e.currentTarget.style.transform = 'scale(1.04)';
          e.currentTarget.style.boxShadow = '0 6px 24px rgba(0,0,0,0.4)';
        }
      }}
      onMouseLeave={(e) => {
        if (!inSlot) {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = 'none';
        }
      }}
    >
      <PieceVisual piece={piece} />
    </div>
  );
}

function PieceVisual({ piece }: { piece: PieceData }) {
  if (piece.bgSlice) {
    const { cols, rows, col, row, src } = piece.bgSlice;
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundImage: `url(${src})`,
          backgroundSize: `${cols * 100}% ${rows * 100}%`,
          backgroundPosition:
            cols > 1 && rows > 1
              ? `${(col / (cols - 1)) * 100}% ${(row / (rows - 1)) * 100}%`
              : cols > 1
                ? `${(col / (cols - 1)) * 100}% 0%`
                : rows > 1
                  ? `0% ${(row / (rows - 1)) * 100}%`
                  : '0% 0%',
          backgroundRepeat: 'no-repeat',
          pointerEvents: 'none',
        }}
      />
    );
  }
  return (
    <img
      src={piece.imgSrc}
      alt=""
      draggable={false}
      style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
    />
  );
}

async function buildPieces(slide: PuzzleGameSlideType, imagesBase: string): Promise<PieceData[]> {
  const { cols, rows } = slide.grid;
  const total = cols * rows;

  if (slide.preset === 'mines-warning' || slide.preset === 'bpla-warning') {
    const renderer =
      slide.preset === 'mines-warning' ? renderMinesWarningPieces : renderBplaWarningPieces;
    const dataUrls = await renderer(cols, rows, PIECE_SIZE);
    return dataUrls.map((src, i) => ({
      id: `p${i + 1}`,
      correctIndex: i,
      imgSrc: src,
    }));
  }

  if (slide.source) {
    const src = imagesBase + slide.source;
    const pieces: PieceData[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        pieces.push({
          id: `p${i + 1}`,
          correctIndex: i,
          imgSrc: src,
          bgSlice: { cols, rows, col: c, row: r, src },
        });
      }
    }
    return pieces;
  }

  if (slide.pieces && slide.pieces.length === total) {
    return slide.pieces.map((p) => ({
      id: p.id,
      correctIndex: p.correctSlot - 1,
      imgSrc: imagesBase + p.image,
    }));
  }

  return [];
}

function shuffleSeeded(ids: string[], seed: string): string[] {
  let s = 0;
  for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
