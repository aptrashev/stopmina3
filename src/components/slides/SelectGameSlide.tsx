import { useState } from 'react';
import { SlideStage } from '../player/SlideStage';
import { Hotspot } from '../player/Hotspot';
import { useCourseStore } from '../../store/useCourseStore';
import type { SelectGameSlide as SelectGameSlideType } from '../../types/slides';

interface Props {
  slide: SelectGameSlideType;
  imagesBase: string;
  debug: boolean;
}

export function SelectGameSlide({ slide, imagesBase, debug }: Props) {
  const puzzleState = useCourseStore((s) => s.puzzleStates[slide.id]);
  const setPlacement = useCourseStore((s) => s.setPuzzlePlacement);
  const removePlacement = useCourseStore((s) => s.removePuzzlePlacement);
  const setPuzzleSolved = useCourseStore((s) => s.setPuzzleSolved);
  const resetPuzzle = useCourseStore((s) => s.resetPuzzle);

  const selections = puzzleState?.placements ?? {}; // optionId -> 'selected'
  const solved = puzzleState?.solved ?? false;

  const [resultModal, setResultModal] = useState<null | 'success' | 'fail'>(null);

  const selectedCount = Object.keys(selections).length;
  const checkEnabled = selectedCount > 0 && !solved;
  const inactiveOpacity = slide.checkButton.inactiveOpacity ?? 0.4;

  function toggleOption(optionId: string) {
    if (solved) return;
    if (selections[optionId]) {
      removePlacement(slide.id, optionId);
    } else {
      // уникальное значение = optionId, чтобы логика дедупа в сторе не сбрасывала другие выборы
      setPlacement(slide.id, optionId, optionId);
    }
  }

  function handleCheck() {
    if (!checkEnabled) return;
    const correctIds = new Set(slide.options.filter((o) => o.correct).map((o) => o.id));
    const selectedIds = new Set(Object.keys(selections));
    const allCorrectSelected = [...correctIds].every((id) => selectedIds.has(id));
    const noneWrongSelected = [...selectedIds].every((id) => correctIds.has(id));
    const ok = allCorrectSelected && noneWrongSelected;
    if (ok) {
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
      const correctIds = new Set(slide.options.filter((o) => o.correct).map((o) => o.id));
      for (const id of Object.keys(selections)) {
        if (!correctIds.has(id)) removePlacement(slide.id, id);
      }
    }
  }

  return (
    <>
      <SlideStage imageSrc={imagesBase + slide.image} debug={debug}>
        {slide.options.map((opt) => {
          const selected = Boolean(selections[opt.id]);
          return (
            <Hotspot
              key={opt.id}
              zone={opt.zone}
              debug={debug}
              debugLabel={`opt:${opt.id}${opt.correct ? '✓' : ''}`}
              className="cursor-pointer"
              onClick={() => toggleOption(opt.id)}
            >
              {selected && (
                <div
                  className="pointer-events-none absolute right-1 top-1 flex items-center justify-center rounded-full"
                  style={{
                    width: '22%',
                    minWidth: 28,
                    maxWidth: 56,
                    aspectRatio: '1 / 1',
                    background: '#27ae60',
                    border: '3px solid #fff',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
                    color: '#fff',
                    fontWeight: 900,
                    fontSize: 'clamp(14px, 2.5vw, 28px)',
                    lineHeight: 1,
                  }}
                >
                  ✓
                </div>
              )}
              {selected && (
                <div
                  className="pointer-events-none absolute inset-0 rounded-md"
                  style={{ boxShadow: 'inset 0 0 0 4px #27ae60' }}
                />
              )}
            </Hotspot>
          );
        })}

        <Hotspot
          zone={slide.checkButton.zone}
          debug={debug}
          debugLabel="check"
          debugColor="rgba(100,255,100,0.35)"
          className=""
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
                ? 'Ты правильно выбрал укрытие!'
                : 'Некоторые варианты не подходят. Посмотри ещё раз.'}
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
