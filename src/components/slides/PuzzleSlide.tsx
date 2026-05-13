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
import { SlideStage } from '../player/SlideStage';
import { Hotspot } from '../player/Hotspot';
import { useCourseStore } from '../../store/useCourseStore';
import type { PuzzleSlide as PuzzleSlideType } from '../../types/slides';

interface Props {
  slide: PuzzleSlideType;
  imagesBase: string;
  debug: boolean;
}

export function PuzzleSlide({ slide, imagesBase, debug }: Props) {
  const puzzleState = useCourseStore((s) => s.puzzleStates[slide.id]);
  const setPlacement = useCourseStore((s) => s.setPuzzlePlacement);
  const removePlacement = useCourseStore((s) => s.removePuzzlePlacement);
  const setPuzzleSolved = useCourseStore((s) => s.setPuzzleSolved);
  const resetPuzzle = useCourseStore((s) => s.resetPuzzle);

  const placements = puzzleState?.placements ?? {};
  const solved = puzzleState?.solved ?? false;

  const [activeId, setActiveId] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [highlightSlotId, setHighlightSlotId] = useState<string | null>(null);

  useEffect(() => {
    setWrongIds([]);
  }, [slide.id]);

  const pieceBySlot = placements;
  const slotByPiece = useMemo(() => {
    const m: Record<string, string> = {};
    for (const [sId, pId] of Object.entries(pieceBySlot)) m[pId] = sId;
    return m;
  }, [pieceBySlot]);

  const allSlotsFilled = slide.slots.every((sl) => pieceBySlot[sl.id]);
  const checkEnabled = allSlotsFilled && !solved;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 3 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 5 } }),
  );

  const handleDragStart = (e: DragStartEvent) => {
    setActiveId(String(e.active.id));
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    setHighlightSlotId(null);
    const pieceId = String(e.active.id);
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) {
      const currentSlot = slotByPiece[pieceId];
      if (currentSlot) removePlacement(slide.id, currentSlot);
      return;
    }
    if (overId === '__start__') {
      const currentSlot = slotByPiece[pieceId];
      if (currentSlot) removePlacement(slide.id, currentSlot);
      return;
    }
    if (pieceBySlot[overId] && pieceBySlot[overId] !== pieceId) {
      return;
    }
    setPlacement(slide.id, overId, pieceId);
    setWrongIds((w) => w.filter((id) => id !== pieceId));
  };

  const handleCheck = () => {
    if (!checkEnabled) return;
    const wrong: string[] = [];
    for (const slot of slide.slots) {
      const placedPiece = pieceBySlot[slot.id];
      if (placedPiece !== slot.correctPieceId) {
        if (placedPiece) wrong.push(placedPiece);
      }
    }
    if (wrong.length === 0) {
      setPuzzleSolved(slide.id, true);
      setWrongIds([]);
      return;
    }
    const mode = slide.onIncorrect ?? 'returnWrongToStart';
    if (mode === 'returnAllToStart') {
      resetPuzzle(slide.id);
    } else if (mode === 'returnWrongToStart') {
      for (const slot of slide.slots) {
        const placedPiece = pieceBySlot[slot.id];
        if (placedPiece && placedPiece !== slot.correctPieceId) {
          removePlacement(slide.id, slot.id);
        }
      }
    } else {
      setWrongIds(wrong);
    }
  };

  const activePiece = slide.pieces.find((p) => p.id === activeId) ?? null;
  const inactiveOpacity = slide.checkButton.inactiveOpacity ?? 0.4;

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={(e) => setHighlightSlotId(e.over?.id ? String(e.over.id) : null)}
    >
      <SlideStage imageSrc={imagesBase + slide.background} debug={debug}>
        {slide.slots.map((slot) => (
          <PuzzleSlotZone
            key={slot.id}
            slot={slot}
            debug={debug}
            highlighted={highlightSlotId === slot.id}
            hasPiece={Boolean(pieceBySlot[slot.id])}
            solved={solved}
          />
        ))}

        <StartAreaDroppable />

        {slide.pieces.map((piece) => {
          const placedSlotId = slotByPiece[piece.id];
          const placedSlot = placedSlotId ? slide.slots.find((s) => s.id === placedSlotId) : null;
          const zone = placedSlot?.zone ?? piece.startPosition;
          const isWrong = wrongIds.includes(piece.id);
          const isCorrectPlaced =
            solved || (placedSlot && placedSlot.correctPieceId === piece.id && placedSlot);
          return (
            <DraggablePiece
              key={piece.id}
              pieceId={piece.id}
              image={imagesBase + piece.image}
              zone={zone}
              wrong={isWrong}
              locked={Boolean(solved && isCorrectPlaced)}
              dragging={activeId === piece.id}
            />
          );
        })}

        <Hotspot
          zone={slide.checkButton.zone}
          debug={debug}
          debugLabel="check"
          debugColor="rgba(100,255,100,0.35)"
          style={{
            cursor: checkEnabled ? 'pointer' : 'not-allowed',
            background: 'transparent',
            opacity: checkEnabled || solved ? 1 : inactiveOpacity,
            pointerEvents: checkEnabled ? 'auto' : 'none',
          }}
          onClick={handleCheck}
        />

        {solved && (
          <div
            className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-emerald-500 px-4 py-1 text-sm font-semibold text-white shadow-lg"
            style={{ zIndex: 10 }}
          >
            Отлично! Пазл собран!
          </div>
        )}
      </SlideStage>

      <DragOverlay>
        {activePiece && (
          <img
            src={imagesBase + activePiece.image}
            alt=""
            draggable={false}
            style={{
              width: '100%',
              height: '100%',
              filter: 'drop-shadow(0 10px 16px rgba(0,0,0,0.45))',
              transform: 'scale(1.1)',
              pointerEvents: 'none',
            }}
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}

function PuzzleSlotZone({
  slot,
  debug,
  highlighted,
  hasPiece,
  solved,
}: {
  slot: { id: string; number?: number; zone: { x: number; y: number; w: number; h: number } };
  debug: boolean;
  highlighted: boolean;
  hasPiece: boolean;
  solved: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: slot.id });
  return (
    <div
      ref={setNodeRef}
      className="absolute"
      style={{
        left: `${slot.zone.x}%`,
        top: `${slot.zone.y}%`,
        width: `${slot.zone.w}%`,
        height: `${slot.zone.h}%`,
        outline: debug
          ? '1px dashed rgba(80,160,255,0.9)'
          : isOver || highlighted
            ? '2px solid rgba(255,200,80,0.9)'
            : 'none',
        background:
          debug
            ? 'rgba(80,160,255,0.15)'
            : hasPiece || solved
              ? 'transparent'
              : isOver
                ? 'rgba(255,200,80,0.15)'
                : 'transparent',
      }}
    >
      {debug && slot.number && (
        <span className="text-[10px] font-mono text-white/90">{slot.number}</span>
      )}
    </div>
  );
}

function StartAreaDroppable() {
  const { setNodeRef } = useDroppable({ id: '__start__' });
  return (
    <div
      ref={setNodeRef}
      className="pointer-events-none absolute inset-0"
      style={{ zIndex: 0 }}
    />
  );
}

function DraggablePiece({
  pieceId,
  image,
  zone,
  wrong,
  locked,
  dragging,
}: {
  pieceId: string;
  image: string;
  zone: { x: number; y: number; w: number; h: number };
  wrong: boolean;
  locked: boolean;
  dragging: boolean;
}) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: pieceId,
    disabled: locked,
  });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className="absolute"
      style={{
        left: `${zone.x}%`,
        top: `${zone.y}%`,
        width: `${zone.w}%`,
        height: `${zone.h}%`,
        cursor: locked ? 'default' : isDragging || dragging ? 'grabbing' : 'grab',
        opacity: isDragging ? 0 : 1,
        transition: isDragging ? 'none' : 'left 200ms ease, top 200ms ease',
        outline: wrong ? '3px solid rgba(255,80,80,0.9)' : 'none',
        outlineOffset: 2,
        borderRadius: 4,
        touchAction: 'none',
        zIndex: dragging ? 5 : 2,
      }}
    >
      <img
        src={image}
        alt=""
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />
    </div>
  );
}
