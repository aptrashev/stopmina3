import { useState } from 'react';
import { SlideStage } from '../player/SlideStage';
import { Hotspot } from '../player/Hotspot';
import { useCourseStore } from '../../store/useCourseStore';
import type { MazeGameSlide as MazeGameSlideType } from '../../types/slides';

interface Props {
  slide: MazeGameSlideType;
  imagesBase: string;
  debug: boolean;
}

export function MazeGameSlide({ slide, imagesBase, debug }: Props) {
  const puzzleState = useCourseStore((s) => s.puzzleStates[slide.id]);
  const setPlacement = useCourseStore((s) => s.setPuzzlePlacement);
  const setPuzzleSolved = useCourseStore((s) => s.setPuzzleSolved);
  const resetPuzzle = useCourseStore((s) => s.resetPuzzle);

  const placements = puzzleState?.placements ?? {};
  const solved = puzzleState?.solved ?? false;

  const currentStep = Object.keys(placements).filter((k) => k.startsWith('step-')).length;

  const [resultModal, setResultModal] = useState<null | 'success' | 'fail'>(null);

  function handleStepClick(stepIndex: number) {
    if (solved) return;
    if (resultModal) return;
    if (stepIndex === currentStep) {
      const newCount = currentStep + 1;
      setPlacement(slide.id, `step-${stepIndex}`, stepIndex.toString());
      if (newCount >= slide.steps.length) {
        setPuzzleSolved(slide.id, true);
        setResultModal('success');
      }
    } else {
      setResultModal('fail');
    }
  }

  function handleWrongClick() {
    if (solved) return;
    if (resultModal) return;
    setResultModal('fail');
  }

  function closeResult() {
    const wasFail = resultModal === 'fail';
    setResultModal(null);
    if (wasFail) {
      resetPuzzle(slide.id);
    }
  }

  return (
    <>
      <SlideStage imageSrc={imagesBase + slide.image} debug={debug}>
        {slide.steps.map((step, i) => {
          const done = i < currentStep;
          return (
            <Hotspot
              key={step.id}
              zone={step.zone}
              debug={debug}
              debugLabel={`step-${i + 1}:${step.id}`}
              debugColor="rgba(80,255,160,0.35)"
              className="cursor-pointer"
              onClick={() => handleStepClick(i)}
            >
              {done && (
                <div
                  className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
                  style={{
                    width: '80%',
                    height: '80%',
                    minWidth: 22,
                    minHeight: 22,
                    maxWidth: 52,
                    maxHeight: 52,
                    background: '#27ae60',
                    border: '2px solid #fff',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                    color: '#fff',
                    fontWeight: 900,
                    fontSize: 'clamp(14px, 2vw, 28px)',
                    lineHeight: 1,
                  }}
                >
                  ✓
                </div>
              )}
            </Hotspot>
          );
        })}

        {(slide.wrongArrows ?? []).map((wrong) => (
          <Hotspot
            key={wrong.id}
            zone={wrong.zone}
            debug={debug}
            debugLabel={`wrong:${wrong.id}`}
            debugColor="rgba(255,80,80,0.35)"
            className="cursor-pointer"
            onClick={handleWrongClick}
          />
        ))}

        <div
          className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-black/70 px-4 py-1.5 text-sm font-bold text-white shadow-lg"
          style={{ zIndex: 10 }}
        >
          Шаг {Math.min(currentStep, slide.steps.length)} / {slide.steps.length}
        </div>
      </SlideStage>

      {resultModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)' }}
        >
          <div
            className="rounded-2xl bg-white px-12 py-10 text-center shadow-2xl"
            style={{
              maxWidth: 440,
              borderTop: `6px solid ${resultModal === 'success' ? '#27ae60' : '#e74c3c'}`,
              animation: 'popIn 0.35s ease',
            }}
          >
            <h2 className="mb-2 text-2xl font-bold text-neutral-900">
              {resultModal === 'success' ? 'Молодец! Дошли до школы!' : 'Упс, неверный путь!'}
            </h2>
            <p className="mb-5 text-sm text-neutral-600">
              {resultModal === 'success'
                ? 'Ты выбрал безопасный путь до школы.'
                : 'Эта стрелка ведёт в опасное место. Начнём сначала — попробуй выбрать безопасный путь.'}
            </p>
            <button
              onClick={closeResult}
              className="rounded-full px-8 py-2.5 font-semibold text-white transition-transform hover:scale-105"
              style={{ background: resultModal === 'success' ? '#27ae60' : '#e74c3c' }}
            >
              {resultModal === 'success' ? 'Дальше' : 'Начать заново'}
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes popIn {
          0% { transform: scale(0.7); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </>
  );
}
