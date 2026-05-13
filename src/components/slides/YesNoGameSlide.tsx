import { useState } from 'react';
import { SlideStage } from '../player/SlideStage';
import { Hotspot } from '../player/Hotspot';
import { useCourseStore } from '../../store/useCourseStore';
import type { YesNoGameSlide as YesNoGameSlideType, YesNoAnswer } from '../../types/slides';

interface Props {
  slide: YesNoGameSlideType;
  imagesBase: string;
  debug: boolean;
}

export function YesNoGameSlide({ slide, imagesBase, debug }: Props) {
  const puzzleState = useCourseStore((s) => s.puzzleStates[slide.id]);
  const setPlacement = useCourseStore((s) => s.setPuzzlePlacement);
  const removePlacement = useCourseStore((s) => s.removePuzzlePlacement);
  const setPuzzleSolved = useCourseStore((s) => s.setPuzzleSolved);
  const resetPuzzle = useCourseStore((s) => s.resetPuzzle);

  const rawPlacements = puzzleState?.placements ?? {};
  // store стерелизует одинаковые pieceId по слотам (дедуп), поэтому храним `${rowId}:${answer}`
  const answers: Record<string, YesNoAnswer> = {};
  for (const [rowId, raw] of Object.entries(rawPlacements)) {
    const parts = raw.split(':');
    const a = parts[1] as YesNoAnswer | undefined;
    if (a === 'yes' || a === 'no') answers[rowId] = a;
  }
  const solved = puzzleState?.solved ?? false;

  const [resultModal, setResultModal] = useState<null | 'success' | 'fail'>(null);

  const answeredCount = slide.rows.filter((r) => answers[r.id]).length;
  const allAnswered = answeredCount === slide.rows.length;
  const checkEnabled = allAnswered && !solved;
  const inactiveOpacity = slide.checkButton.inactiveOpacity ?? 0.4;

  function setRowAnswer(rowId: string, answer: YesNoAnswer) {
    if (solved) return;
    if (answers[rowId] === answer) {
      removePlacement(slide.id, rowId);
    } else {
      setPlacement(slide.id, rowId, `${rowId}:${answer}`);
    }
  }

  function handleCheck() {
    if (!checkEnabled) return;
    const allCorrect = slide.rows.every((r) => answers[r.id] === r.correct);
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
    if (!wasFail) return;
    const mode = slide.onIncorrect ?? 'clearWrong';
    if (mode === 'clearAll') {
      resetPuzzle(slide.id);
    } else if (mode === 'clearWrong') {
      for (const row of slide.rows) {
        const chosen = answers[row.id];
        if (chosen && chosen !== row.correct) {
          removePlacement(slide.id, row.id);
        }
      }
    }
  }

  return (
    <>
      <SlideStage imageSrc={imagesBase + slide.image} debug={debug}>
        {slide.rows.map((row) => {
          const chosen = answers[row.id];
          return (
            <div key={row.id}>
              <Hotspot
                zone={row.yesZone}
                debug={debug}
                debugLabel={`${row.id}:да${row.correct === 'yes' ? '✓' : ''}`}
                debugColor="rgba(100,200,100,0.35)"
                className="cursor-pointer"
                onClick={() => setRowAnswer(row.id, 'yes')}
              >
                {chosen === 'yes' && <Mark kind="check" />}
              </Hotspot>
              <Hotspot
                zone={row.noZone}
                debug={debug}
                debugLabel={`${row.id}:нет${row.correct === 'no' ? '✓' : ''}`}
                debugColor="rgba(200,100,100,0.35)"
                className="cursor-pointer"
                onClick={() => setRowAnswer(row.id, 'no')}
              >
                {chosen === 'no' && <Mark kind="cross" />}
              </Hotspot>
            </div>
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
      </SlideStage>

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
                ? 'Ты правильно определил, кто может помочь!'
                : 'Некоторые ответы неверны. Подумай ещё раз.'}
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
    </>
  );
}

function Mark({ kind }: { kind: 'check' | 'cross' }) {
  const isCheck = kind === 'check';
  const color = isCheck ? '#1e9e4a' : '#d63031';
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid meet"
        style={{
          width: '70%',
          height: '70%',
          display: 'block',
          filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.18))',
        }}
      >
        {isCheck ? (
          <polyline
            points="16,50 40,74 84,26"
            fill="none"
            stroke={color}
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <g
            stroke={color}
            strokeWidth="14"
            strokeLinecap="round"
            fill="none"
          >
            <line x1="24" y1="24" x2="76" y2="76" />
            <line x1="76" y1="24" x2="24" y2="76" />
          </g>
        )}
      </svg>
    </div>
  );
}
