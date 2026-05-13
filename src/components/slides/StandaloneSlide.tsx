import { SlideStage } from '../player/SlideStage';
import { HotspotRenderer } from './HotspotRenderer';
import type { StandaloneSlide as StandaloneSlideType } from '../../types/slides';

interface Props {
  slide: StandaloneSlideType;
  imagesBase: string;
  debug: boolean;
  onAction: (action: 'next' | 'prev') => void;
}

export function StandaloneSlide({ slide, imagesBase, debug, onAction }: Props) {
  return (
    <SlideStage imageSrc={imagesBase + slide.image} debug={debug}>
      {(slide.hotspots ?? []).map((h) => (
        <HotspotRenderer
          key={h.id}
          hotspot={h}
          slideId={slide.id}
          debug={debug}
          onAction={onAction}
        />
      ))}
    </SlideStage>
  );
}
