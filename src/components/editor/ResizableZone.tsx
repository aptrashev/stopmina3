import { useEffect, useState, type ReactNode } from 'react';
import { Rnd } from 'react-rnd';
import type { Zone } from '../../types/slides';

interface Props {
  zone: Zone;
  selected: boolean;
  containerEl: HTMLElement | null;
  label: string;
  /** цвет рамки */
  border?: string;
  /** цвет подсветки внутри */
  bg?: string;
  onSelect: () => void;
  onChange: (zone: Zone) => void;
  children?: ReactNode;
}

/**
 * Прямоугольная зона, которую можно таскать мышкой и менять размер
 * за углы/края. Координаты зоны — в % от размеров контейнера.
 * Сохраняет id зоны — ничего не пересоздаёт.
 */
export function ResizableZone({
  zone,
  selected,
  containerEl,
  label,
  border = '#f59e0b',
  bg = 'rgba(245,158,11,0.18)',
  onSelect,
  onChange,
  children,
}: Props) {
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    if (!containerEl) return;
    const update = () => {
      const r = containerEl.getBoundingClientRect();
      setDims({ w: r.width, h: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(containerEl);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [containerEl]);

  if (dims.w === 0 || dims.h === 0) return null;

  const px = {
    x: (zone.x / 100) * dims.w,
    y: (zone.y / 100) * dims.h,
    w: (zone.w / 100) * dims.w,
    h: (zone.h / 100) * dims.h,
  };

  const handleStyle = (extra: React.CSSProperties = {}): React.CSSProperties =>
    selected
      ? {
          width: 10,
          height: 10,
          background: border,
          border: '1.5px solid white',
          borderRadius: 2,
          boxShadow: '0 1px 2px rgba(0,0,0,0.4)',
          ...extra,
        }
      : { display: 'none' };

  return (
    <Rnd
      position={{ x: px.x, y: px.y }}
      size={{ width: px.w, height: px.h }}
      bounds="parent"
      onMouseDown={(e) => {
        e.stopPropagation();
        if (!selected) onSelect();
      }}
      onDragStop={(_e, d) => {
        onChange({
          x: round2((d.x / dims.w) * 100),
          y: round2((d.y / dims.h) * 100),
          w: zone.w,
          h: zone.h,
        });
      }}
      onResizeStop={(_e, _dir, ref, _delta, pos) => {
        onChange({
          x: round2((pos.x / dims.w) * 100),
          y: round2((pos.y / dims.h) * 100),
          w: round2((ref.offsetWidth / dims.w) * 100),
          h: round2((ref.offsetHeight / dims.h) * 100),
        });
      }}
      enableResizing={
        selected
          ? {
              top: true,
              right: true,
              bottom: true,
              left: true,
              topLeft: true,
              topRight: true,
              bottomLeft: true,
              bottomRight: true,
            }
          : false
      }
      resizeHandleStyles={{
        top: handleStyle({ cursor: 'ns-resize', left: '50%', marginLeft: -5, top: -5 }),
        bottom: handleStyle({ cursor: 'ns-resize', left: '50%', marginLeft: -5, bottom: -5 }),
        left: handleStyle({ cursor: 'ew-resize', top: '50%', marginTop: -5, left: -5 }),
        right: handleStyle({ cursor: 'ew-resize', top: '50%', marginTop: -5, right: -5 }),
        topLeft: handleStyle({ cursor: 'nwse-resize', top: -5, left: -5 }),
        topRight: handleStyle({ cursor: 'nesw-resize', top: -5, right: -5 }),
        bottomLeft: handleStyle({ cursor: 'nesw-resize', bottom: -5, left: -5 }),
        bottomRight: handleStyle({ cursor: 'nwse-resize', bottom: -5, right: -5 }),
      }}
      style={{
        outline: selected ? `2px solid ${border}` : `1px dashed ${border}`,
        background: selected ? bg : bg,
        cursor: selected ? 'move' : 'pointer',
        boxSizing: 'border-box',
      }}
    >
      <span className="pointer-events-none m-1 inline-block bg-black/70 px-1 font-mono text-[10px] text-white">
        {label}
      </span>
      {children}
    </Rnd>
  );
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
