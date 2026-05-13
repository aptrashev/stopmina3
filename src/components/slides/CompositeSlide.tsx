import { useEffect, useState } from 'react';
import { SlideStage } from '../player/SlideStage';
import { HotspotRenderer } from './HotspotRenderer';
import { useCourseStore } from '../../store/useCourseStore';
import { playAudio, stopAudio } from '../../utils/audio';
import type { CompositeSlide as CompositeSlideType } from '../../types/slides';

interface Props {
  slide: CompositeSlideType;
  imagesBase: string;
  debug: boolean;
  onAction: (action: 'next' | 'prev') => void;
  controlledStateId?: string;
  onStateChange?: (stateId: string) => void;
}

export function CompositeSlide({
  slide,
  imagesBase,
  debug,
  onAction,
  controlledStateId,
  onStateChange,
}: Props) {
  const isControlled = controlledStateId !== undefined;
  const [internalStateId, setInternalStateId] = useState(slide.initialState);
  const currentStateId = isControlled ? (controlledStateId as string) : internalStateId;
  const visitState = useCourseStore((s) => s.visitState);

  useEffect(() => {
    if (!isControlled) setInternalStateId(slide.initialState);
  }, [slide.id, slide.initialState, isControlled]);

  useEffect(() => {
    visitState(slide.id, currentStateId);
    const state = slide.states.find((s) => s.id === currentStateId);
    stopAudio();
    if (state?.audio) {
      playAudio(state.audio.src, state.audio.volume);
    }
    return () => {
      stopAudio();
    };
  }, [slide.id, currentStateId, visitState, slide.states]);

  const setState = (target: string) => {
    if (!isControlled) setInternalStateId(target);
    onStateChange?.(target);
  };

  const state = slide.states.find((s) => s.id === currentStateId) ?? slide.states[0];
  const combinedHotspots = [...(slide.hotspots ?? []), ...(state.hotspots ?? [])];

  return (
    <SlideStage imageSrc={imagesBase + state.image} debug={debug}>
      {combinedHotspots.map((h) => (
        <HotspotRenderer
          key={`${state.id}-${h.id}`}
          hotspot={h}
          slideId={slide.id}
          debug={debug}
          onAction={onAction}
          onSetState={setState}
        />
      ))}
    </SlideStage>
  );
}
