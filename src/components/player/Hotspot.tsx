import type { CSSProperties, ReactNode } from 'react';
import type { Zone } from '../../types/slides';

interface Props {
  zone: Zone;
  debug?: boolean;
  debugLabel?: string;
  debugColor?: string;
  className?: string;
  style?: CSSProperties;
  onClick?: (e: React.MouseEvent) => void;
  children?: ReactNode;
}

export function Hotspot({
  zone,
  debug,
  debugLabel,
  debugColor = 'rgba(255,80,80,0.35)',
  className = '',
  style,
  onClick,
  children,
}: Props) {
  const base: CSSProperties = {
    position: 'absolute',
    left: `${zone.x}%`,
    top: `${zone.y}%`,
    width: `${zone.w}%`,
    height: `${zone.h}%`,
    ...(debug
      ? {
          background: debugColor,
          outline: '1px dashed rgba(255,255,255,0.9)',
          color: '#fff',
          fontSize: 10,
          fontFamily: 'monospace',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'flex-start',
          padding: 2,
        }
      : {}),
    ...style,
  };

  return (
    <div className={className} style={base} onClick={onClick}>
      {debug && debugLabel ? <span>{debugLabel}</span> : null}
      {children}
    </div>
  );
}
