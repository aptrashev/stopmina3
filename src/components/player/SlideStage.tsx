import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  imageSrc: string;
  children?: ReactNode;
  onLoad?: () => void;
  debug?: boolean;
}

/**
 * Рендерит картинку с сохранением пропорций (object-fit: contain)
 * и даёт детям (hotspots) абсолютный оверлей, совпадающий с фактическими
 * размерами отрисованной картинки. Координаты hotspots — в % от картинки.
 */
export function SlideStage({ imageSrc, children, onLoad, debug }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    const el = imgRef.current;
    const container = containerRef.current;
    if (!el || !container) return;

    const recompute = () => {
      if (!imgRef.current || !containerRef.current) return;
      const img = imgRef.current;
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      if (!nw || !nh) return;
      const cw = containerRef.current.clientWidth;
      const ch = containerRef.current.clientHeight;
      const scale = Math.min(cw / nw, ch / nh);
      const w = nw * scale;
      const h = nh * scale;
      const left = (cw - w) / 2;
      const top = (ch - h) / 2;
      setRect({ left, top, width: w, height: h });
    };

    if (el.complete && el.naturalWidth) recompute();

    const ro = new ResizeObserver(recompute);
    ro.observe(container);
    window.addEventListener('resize', recompute);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recompute);
    };
  }, [imageSrc]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-neutral-900"
      data-debug={debug ? '1' : undefined}
    >
      <img
        ref={imgRef}
        src={imageSrc}
        alt=""
        draggable={false}
        className="pointer-events-none absolute left-1/2 top-1/2 max-h-full max-w-full -translate-x-1/2 -translate-y-1/2 select-none"
        onLoad={() => {
          const img = imgRef.current;
          const container = containerRef.current;
          if (img && container) {
            const nw = img.naturalWidth;
            const nh = img.naturalHeight;
            const cw = container.clientWidth;
            const ch = container.clientHeight;
            const scale = Math.min(cw / nw, ch / nh);
            const w = nw * scale;
            const h = nh * scale;
            setRect({
              left: (cw - w) / 2,
              top: (ch - h) / 2,
              width: w,
              height: h,
            });
          }
          onLoad?.();
        }}
      />
      {rect && (
        <div
          className="absolute"
          style={{
            left: `${rect.left}px`,
            top: `${rect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
