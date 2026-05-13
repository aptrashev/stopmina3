import { useCallback, useEffect, useMemo, useState } from 'react';
import slidesDoc from '../../data/slides.json';
import type { Slide, SlidesDocument } from '../../types/slides';
import { useCourseStore } from '../../store/useCourseStore';
import { StandaloneSlide } from '../slides/StandaloneSlide';
import { CompositeSlide } from '../slides/CompositeSlide';
import { PuzzleSlide } from '../slides/PuzzleSlide';
import { PuzzleGameSlide } from '../slides/PuzzleGameSlide';
import { SelectGameSlide } from '../slides/SelectGameSlide';
import { MazeGameSlide } from '../slides/MazeGameSlide';
import { YesNoGameSlide } from '../slides/YesNoGameSlide';
import { CertificateSlide } from '../slides/CertificateSlide';
import { PlayerControls } from './PlayerControls';
import { ResumeModal } from './ResumeModal';
import { evaluateGating, describeGatingReasons } from '../../utils/gating';
import { stopAudio } from '../../utils/audio';

const IMAGES_BASE = 'images/';

interface Props {
  debug?: boolean;
}

export function Player({ debug = false }: Props) {
  const doc = slidesDoc as unknown as SlidesDocument;
  const slides = useMemo(
    () => [...doc.slides].sort((a, b) => a.order - b.order),
    [doc.slides],
  );

  const currentSlideId = useCourseStore((s) => s.currentSlideId);
  const setCurrentSlide = useCourseStore((s) => s.setCurrentSlide);
  const resetSlide = useCourseStore((s) => s.resetSlide);
  const resetAll = useCourseStore((s) => s.resetAll);
  const hydrated = useCourseStore((s) => s.hydrated);

  const [soundOn, setSoundOn] = useState(false);
  const [slideVersion, setSlideVersion] = useState(0);
  const [resumePrompt, setResumePrompt] = useState<null | { slideId: string }>(null);
  const [resumeDecided, setResumeDecided] = useState(false);
  const [gatingBlockedFlash, setGatingBlockedFlash] = useState(false);
  const [compositeStateId, setCompositeStateId] = useState<string>('');

  useEffect(() => {
    if (!hydrated || resumeDecided) return;
    if (currentSlideId && currentSlideId !== slides[0]?.id) {
      setResumePrompt({ slideId: currentSlideId });
    } else {
      setResumeDecided(true);
    }
  }, [hydrated, currentSlideId, slides, resumeDecided]);

  useEffect(() => {
    if (!hydrated) return;
    if (!currentSlideId && slides.length > 0 && resumeDecided) {
      setCurrentSlide(slides[0].id);
    }
  }, [hydrated, currentSlideId, slides, setCurrentSlide, resumeDecided]);

  const slideIndex = slides.findIndex((s) => s.id === currentSlideId);
  const slide = slideIndex >= 0 ? slides[slideIndex] : slides[0];

  useEffect(() => {
    if (slide?.type === 'composite') {
      setCompositeStateId(slide.initialState);
    } else {
      setCompositeStateId('');
    }
  }, [slide?.id, slide?.type, slideVersion]);

  const progress = useCourseStore((s) => ({
    currentSlideId: s.currentSlideId,
    user: s.user,
    visitedStates: s.visitedStates,
    filledFields: s.filledFields,
    quizAnswers: s.quizAnswers,
    puzzleStates: s.puzzleStates,
    completedSlides: s.completedSlides,
    clickedHotspots: s.clickedHotspots,
  }));

  const gatingResult = slide
    ? evaluateGating({ slide, progress })
    : { passed: true, reasons: [] as ReturnType<typeof evaluateGating>['reasons'] };
  const gatingPassed = gatingResult.passed;

  const canGoPrev = slideIndex > 0;
  const canGoNext = slideIndex >= 0 && slideIndex < slides.length - 1 && gatingPassed;

  const canCloseComposite =
    !!slide &&
    slide.type === 'composite' &&
    compositeStateId !== '' &&
    compositeStateId !== slide.initialState;

  const handleClose = useCallback(() => {
    stopAudio();
    if (slide && slide.type === 'composite') {
      setCompositeStateId(slide.initialState);
    }
  }, [slide]);

  const handleAction = useCallback(
    (action: 'next' | 'prev') => {
      if (!slide) return;
      if (action === 'next' && !gatingPassed) {
        setGatingBlockedFlash(true);
        return;
      }
      if (action === 'next' && slide.next) {
        setCurrentSlide(slide.next);
        return;
      }
      if (action === 'prev' && slide.prev) {
        setCurrentSlide(slide.prev);
        return;
      }
      const idx = slides.findIndex((s) => s.id === slide.id);
      if (action === 'next' && idx >= 0 && idx < slides.length - 1) {
        setCurrentSlide(slides[idx + 1].id);
      } else if (action === 'prev' && idx > 0) {
        setCurrentSlide(slides[idx - 1].id);
      }
    },
    [slide, slides, setCurrentSlide, gatingPassed],
  );

  const handleRestart = useCallback(() => {
    if (!slide) return;
    resetSlide(slide.id);
    setSlideVersion((v) => v + 1);
  }, [slide, resetSlide]);

  useEffect(() => {
    if (!gatingBlockedFlash) return;
    const t = setTimeout(() => setGatingBlockedFlash(false), 2500);
    return () => clearTimeout(t);
  }, [gatingBlockedFlash]);

  useEffect(() => {
    stopAudio();
  }, [currentSlideId]);

  if (!slide) {
    return <div className="flex h-screen items-center justify-center text-white">Нет слайдов.</div>;
  }

  if (resumePrompt) {
    const resumeSlide = slides.find((s) => s.id === resumePrompt.slideId);
    return (
      <ResumeModal
        slideLabel={
          resumeSlide ? `${resumeSlide.order} (id ${resumeSlide.id})` : resumePrompt.slideId
        }
        onResume={() => {
          setResumePrompt(null);
          setResumeDecided(true);
        }}
        onStartOver={() => {
          resetAll();
          setCurrentSlide(slides[0].id);
          setResumePrompt(null);
          setResumeDecided(true);
        }}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col bg-neutral-950">
      <div className="relative flex min-h-0 flex-1">
        <SlideView
          key={`${slide.id}-${slideVersion}`}
          slide={slide}
          debug={debug}
          onAction={handleAction}
          compositeStateId={compositeStateId}
          onCompositeStateChange={setCompositeStateId}
        />
        {gatingBlockedFlash && (
          <div className="pointer-events-none absolute left-1/2 top-8 z-30 -translate-x-1/2 animate-pulse rounded-full bg-amber-500/95 px-5 py-2 text-sm font-semibold text-neutral-900 shadow-xl">
            Сначала выполни задание на слайде — {describeGatingReasons(gatingResult.reasons)}
          </div>
        )}
        <PlayerControls
          onPlay={() => {}}
          onPause={() => {}}
          onNext={() => handleAction('next')}
          onPrev={() => handleAction('prev')}
          onClose={handleClose}
          onRestart={handleRestart}
          onToggleSound={() => setSoundOn((v) => !v)}
          canGoNext={canGoNext}
          canGoPrev={canGoPrev}
          canClose={canCloseComposite}
          soundOn={soundOn}
        />
      </div>
      <div className="flex items-center justify-between bg-neutral-800 px-4 py-2 text-xs text-neutral-300">
        <span>
          Слайд {slide.order} / {slides.length} · id: {slide.id} · тип: {slide.type}
        </span>
        {!gatingPassed && (
          <span className="text-amber-400">
            Выполни задание чтобы пойти дальше · {describeGatingReasons(gatingResult.reasons)}
          </span>
        )}
        {debug && (
          <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-amber-400">
            DEBUG · {slide.type === 'standalone' ? (slide.hotspots?.length ?? 0) : slide.type === 'composite' ? (slide.hotspots?.length ?? 0) + slide.states.reduce((a, st) => a + (st.hotspots?.length ?? 0), 0) : slide.type === 'puzzle' ? slide.slots.length + ' slots / ' + slide.pieces.length + ' pieces' : 0} hotspots
          </span>
        )}
      </div>
    </div>
  );
}

function SlideView({
  slide,
  debug,
  onAction,
  compositeStateId,
  onCompositeStateChange,
}: {
  slide: Slide;
  debug: boolean;
  onAction: (action: 'next' | 'prev') => void;
  compositeStateId: string;
  onCompositeStateChange: (stateId: string) => void;
}) {
  if (slide.type === 'standalone') {
    return <StandaloneSlide slide={slide} imagesBase={IMAGES_BASE} debug={debug} onAction={onAction} />;
  }
  if (slide.type === 'composite') {
    return (
      <CompositeSlide
        slide={slide}
        imagesBase={IMAGES_BASE}
        debug={debug}
        onAction={onAction}
        controlledStateId={compositeStateId || slide.initialState}
        onStateChange={onCompositeStateChange}
      />
    );
  }
  if (slide.type === 'puzzle') {
    return <PuzzleSlide slide={slide} imagesBase={IMAGES_BASE} debug={debug} />;
  }
  if (slide.type === 'puzzleGame') {
    return <PuzzleGameSlide slide={slide} imagesBase={IMAGES_BASE} />;
  }
  if (slide.type === 'selectGame') {
    return <SelectGameSlide slide={slide} imagesBase={IMAGES_BASE} debug={debug} />;
  }
  if (slide.type === 'mazeGame') {
    return <MazeGameSlide slide={slide} imagesBase={IMAGES_BASE} debug={debug} />;
  }
  if (slide.type === 'yesNoGame') {
    return <YesNoGameSlide slide={slide} imagesBase={IMAGES_BASE} debug={debug} />;
  }
  if (slide.type === 'certificate') {
    return <CertificateSlide slide={slide} />;
  }
  return null;
}

