import { useMemo, useRef, useState } from 'react';
import type { PuzzlePiece, PuzzleSlide, PuzzleSlot, Slide, Zone } from '../../types/slides';
import { ResizableZone } from './ResizableZone';

type DrawKind = 'piece' | 'slot' | 'check';

interface Props {
  slide: Slide;
  onUpdate: (updater: (s: Slide) => Slide) => void;
}

export function PuzzleBuilder({ slide, onUpdate }: Props) {
  const [kind, setKind] = useState<DrawKind>('piece');
  const [drawing, setDrawing] = useState<null | { startX: number; startY: number; x: number; y: number; w: number; h: number }>(null);
  const [source, setSource] = useState<string>(() => guessSource(slide));
  const stageRef = useRef<HTMLDivElement>(null);

  const puzzle = slide.type === 'puzzle' ? slide : null;
  const pieces: PuzzlePiece[] = puzzle?.pieces ?? [];
  const slots: PuzzleSlot[] = puzzle?.slots ?? [];
  const [selectedElement, setSelectedElement] = useState<string | null>(null);

  function updatePieceZone(id: string, zone: Zone) {
    onUpdate((s) => {
      if (s.type !== 'puzzle') return s;
      return {
        ...s,
        pieces: s.pieces.map((p) => (p.id === id ? { ...p, startPosition: zone } : p)),
      };
    });
  }
  function updateSlotZone(id: string, zone: Zone) {
    onUpdate((s) => {
      if (s.type !== 'puzzle') return s;
      return {
        ...s,
        slots: s.slots.map((sl) => (sl.id === id ? { ...sl, zone } : sl)),
      };
    });
  }
  function updateCheckZone(zone: Zone) {
    onUpdate((s) => {
      if (s.type !== 'puzzle') return s;
      return { ...s, checkButton: { ...s.checkButton, zone } };
    });
  }

  const imageSrc = useMemo(() => {
    if (puzzle?.background && fileExistsLikely(puzzle.background)) return 'images/' + puzzle.background;
    if (source) return 'images/' + source;
    if (slide.type === 'standalone') return 'images/' + slide.image;
    if (slide.type === 'composite') return 'images/' + (slide.states[0]?.image ?? '');
    return '';
  }, [puzzle?.background, source, slide]);

  function convertToPuzzle() {
    onUpdate((s) => {
      if (s.type === 'puzzle') return s;
      const next: PuzzleSlide = {
        id: s.id,
        order: s.order,
        type: 'puzzle',
        background: source || (s.type === 'standalone' ? s.image : ''),
        pieces: [],
        slots: [],
        checkButton: { zone: { x: 40, y: 85, w: 20, h: 10 }, inactiveOpacity: 0.4 },
        onIncorrect: 'returnWrongToStart',
        gating: { type: 'puzzleSolved' },
      };
      // сохраним ссылку на исходник для скрипта build-puzzles
      (next as PuzzleSlide & { _source?: string })._source = source || (s.type === 'standalone' ? s.image : '');
      return next;
    });
  }

  function onMouseDown(e: React.MouseEvent) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setDrawing({ startX: x, startY: y, x, y, w: 0, h: 0 });
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!drawing) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setDrawing({
      ...drawing,
      x: Math.min(drawing.startX, x),
      y: Math.min(drawing.startY, y),
      w: Math.abs(x - drawing.startX),
      h: Math.abs(y - drawing.startY),
    });
  }

  function onMouseUp() {
    if (!drawing) return;
    if (drawing.w < 0.5 || drawing.h < 0.5) {
      setDrawing(null);
      return;
    }
    const zone: Zone = { x: r2(drawing.x), y: r2(drawing.y), w: r2(drawing.w), h: r2(drawing.h) };
    if (!puzzle) {
      setDrawing(null);
      return;
    }
    if (kind === 'piece') {
      const id = `p${pieces.length + 1}`;
      onUpdate((s) => {
        if (s.type !== 'puzzle') return s;
        return {
          ...s,
          pieces: [...s.pieces, { id, image: `${s.id}_piece_${s.pieces.length + 1}.png`, startPosition: zone }],
        };
      });
    } else if (kind === 'slot') {
      const id = `s${slots.length + 1}`;
      onUpdate((s) => {
        if (s.type !== 'puzzle') return s;
        return {
          ...s,
          slots: [
            ...s.slots,
            { id, number: s.slots.length + 1, zone, correctPieceId: s.pieces[s.slots.length]?.id ?? '' },
          ],
        };
      });
    } else if (kind === 'check') {
      onUpdate((s) => {
        if (s.type !== 'puzzle') return s;
        return { ...s, checkButton: { ...s.checkButton, zone } };
      });
    }
    setDrawing(null);
  }

  function updateSlot(id: string, changes: Partial<PuzzleSlot>) {
    onUpdate((s) => {
      if (s.type !== 'puzzle') return s;
      return { ...s, slots: s.slots.map((sl) => (sl.id === id ? { ...sl, ...changes } : sl)) };
    });
  }
  function updatePiece(id: string, changes: Partial<PuzzlePiece>) {
    onUpdate((s) => {
      if (s.type !== 'puzzle') return s;
      return { ...s, pieces: s.pieces.map((p) => (p.id === id ? { ...p, ...changes } : p)) };
    });
  }
  function deleteSlot(id: string) {
    onUpdate((s) => {
      if (s.type !== 'puzzle') return s;
      return { ...s, slots: s.slots.filter((sl) => sl.id !== id) };
    });
  }
  function deletePiece(id: string) {
    onUpdate((s) => {
      if (s.type !== 'puzzle') return s;
      return { ...s, pieces: s.pieces.filter((p) => p.id !== id) };
    });
  }

  async function runBuildPuzzles() {
    try {
      const res = await fetch('/__editor/run-build-puzzles', { method: 'POST' });
      if (!res.ok) throw new Error(String(res.status));
      alert('build-puzzles запущен. Проверь public/images/');
    } catch (e) {
      alert('Не удалось запустить автоматически. Запусти вручную: npm run build-puzzles');
      console.error(e);
    }
  }

  return (
    <div className="relative h-full w-full">
      <div className="absolute left-4 top-16 z-10 flex flex-col gap-2">
        {!puzzle && (
          <div className="rounded bg-neutral-800 p-3 text-xs">
            <p className="mb-2">Слайд типа <b>{slide.type}</b>. Превратить в пазл?</p>
            <input
              className="mb-2 w-full rounded bg-neutral-900 px-2 py-1"
              placeholder="имя исходной картинки"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
            <button
              className="w-full rounded bg-amber-500 px-3 py-2 font-semibold text-neutral-900 hover:bg-amber-400"
              onClick={convertToPuzzle}
            >
              Превратить в puzzle
            </button>
          </div>
        )}
        {puzzle && (
          <>
            <div className="flex gap-1 rounded bg-neutral-800 p-1">
              {(['piece', 'slot', 'check'] as DrawKind[]).map((k) => (
                <button
                  key={k}
                  className={`rounded px-2 py-1 text-xs ${kind === k ? 'bg-amber-500 text-neutral-900' : 'text-neutral-200 hover:bg-neutral-700'}`}
                  onClick={() => setKind(k)}
                >
                  {k === 'piece' ? 'Кусочек' : k === 'slot' ? 'Слот' : 'Кнопка «Проверить»'}
                </button>
              ))}
            </div>
            <button
              className="rounded bg-emerald-500 px-3 py-2 text-xs font-semibold text-neutral-900 hover:bg-emerald-400"
              onClick={runBuildPuzzles}
            >
              Собрать пазл (build-puzzles)
            </button>
          </>
        )}
      </div>

      <div
        ref={stageRef}
        className="relative h-full w-full"
        style={{ cursor: puzzle ? 'crosshair' : 'default' }}
        onMouseDown={puzzle ? onMouseDown : undefined}
        onMouseMove={puzzle ? onMouseMove : undefined}
        onMouseUp={puzzle ? onMouseUp : undefined}
        onMouseLeave={() => setDrawing(null)}
      >
        {imageSrc && (
          <img
            src={imageSrc}
            alt=""
            draggable={false}
            className="pointer-events-none absolute left-1/2 top-1/2 max-h-full max-w-full -translate-x-1/2 -translate-y-1/2 select-none"
          />
        )}
        {pieces.map((p) => (
          <ResizableZone
            key={p.id}
            zone={p.startPosition}
            selected={selectedElement === `piece:${p.id}`}
            containerEl={stageRef.current}
            label={`piece ${p.id}`}
            border="rgba(255,120,80,0.9)"
            bg="rgba(255,120,80,0.15)"
            onSelect={() => setSelectedElement(`piece:${p.id}`)}
            onChange={(z) => updatePieceZone(p.id, z)}
          >
            <button
              className="absolute right-0 top-0 bg-black/70 px-1 text-[10px] text-white"
              onClick={(e) => {
                e.stopPropagation();
                deletePiece(p.id);
              }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              ×
            </button>
            <input
              className="absolute bottom-0 left-0 m-1 w-20 bg-black/70 px-1 text-[10px] text-white"
              value={p.id}
              onChange={(e) => updatePiece(p.id, { id: e.target.value })}
              onMouseDown={(e) => e.stopPropagation()}
            />
          </ResizableZone>
        ))}
        {slots.map((sl) => (
          <ResizableZone
            key={sl.id}
            zone={sl.zone}
            selected={selectedElement === `slot:${sl.id}`}
            containerEl={stageRef.current}
            label={`slot ${sl.id} → ${sl.correctPieceId || '?'}`}
            border="rgba(80,160,255,0.9)"
            bg="rgba(80,160,255,0.15)"
            onSelect={() => setSelectedElement(`slot:${sl.id}`)}
            onChange={(z) => updateSlotZone(sl.id, z)}
          >
            <button
              className="absolute right-0 top-0 bg-black/70 px-1 text-[10px] text-white"
              onClick={(e) => {
                e.stopPropagation();
                deleteSlot(sl.id);
              }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              ×
            </button>
            <input
              className="absolute bottom-0 left-0 m-1 w-24 bg-black/70 px-1 text-[10px] text-white"
              value={sl.correctPieceId}
              placeholder="correct piece id"
              onChange={(e) => updateSlot(sl.id, { correctPieceId: e.target.value })}
              onMouseDown={(e) => e.stopPropagation()}
            />
          </ResizableZone>
        ))}
        {puzzle?.checkButton && (
          <ResizableZone
            zone={puzzle.checkButton.zone}
            selected={selectedElement === 'check'}
            containerEl={stageRef.current}
            label="check"
            border="rgba(80,255,160,0.9)"
            bg="rgba(80,255,160,0.15)"
            onSelect={() => setSelectedElement('check')}
            onChange={updateCheckZone}
          />
        )}
        {drawing && (
          <div
            className="absolute border-2 border-amber-400 bg-amber-400/20"
            style={{
              left: `${drawing.x}%`,
              top: `${drawing.y}%`,
              width: `${drawing.w}%`,
              height: `${drawing.h}%`,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
    </div>
  );
}

function r2(n: number) {
  return Math.round(n * 100) / 100;
}
function guessSource(slide: Slide): string {
  if (slide.type === 'puzzle') return slide.background;
  if (slide.type === 'standalone') return slide.image;
  if (slide.type === 'composite') return slide.states[0]?.image ?? '';
  return '';
}
function fileExistsLikely(name: string) {
  return !!name && !name.includes('_piece_');
}
