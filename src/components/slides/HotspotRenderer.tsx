import type { CSSProperties } from 'react';
import { Hotspot } from '../player/Hotspot';
import { useCourseStore } from '../../store/useCourseStore';
import { playAudio } from '../../utils/audio';
import type { Hotspot as HotspotType, UserInfo } from '../../types/slides';

interface Props {
  hotspot: HotspotType;
  slideId: string;
  debug: boolean;
  onAction: (action: 'next' | 'prev') => void;
  onSetState?: (stateId: string) => void;
}

export function HotspotRenderer({ hotspot, slideId, debug, onAction, onSetState }: Props) {
  const clickHotspot = useCourseStore((s) => s.clickHotspot);
  const setUserField = useCourseStore((s) => s.setUserField);
  const setGender = useCourseStore((s) => s.setGender);
  const setField = useCourseStore((s) => s.setField);
  const setQuizAnswer = useCourseStore((s) => s.setQuizAnswer);
  const user = useCourseStore((s) => s.user);
  const filledFields = useCourseStore((s) => s.filledFields);

  if (hotspot.type === 'click') {
    return (
      <Hotspot
        zone={hotspot.zone}
        debug={debug}
        debugLabel={`click:${hotspot.id}`}
        className="cursor-pointer"
        onClick={() => {
          clickHotspot(slideId, hotspot.id);
          const a = hotspot.action;
          if (a.type === 'setState' && onSetState) onSetState(a.state);
          else if (a.type === 'nextSlide') onAction('next');
          else if (a.type === 'prevSlide') onAction('prev');
          else if (a.type === 'playAudio') playAudio(a.src);
          else if (a.type === 'openLink') {
            const target = a.target ?? '_blank';
            if (target === '_self') {
              window.location.href = a.url;
            } else {
              window.open(a.url, '_blank', 'noopener,noreferrer');
            }
          }
        }}
      />
    );
  }

  if (hotspot.type === 'input') {
    const isUserField =
      hotspot.field === 'firstName' ||
      hotspot.field === 'lastName' ||
      hotspot.field === 'gender';
    const value = isUserField
      ? String(user[hotspot.field as keyof UserInfo] ?? '')
      : String(filledFields[hotspot.field] ?? '');
    const hasVisibleStyle = Boolean(
      hotspot.style?.background || hotspot.style?.border || hotspot.style?.borderRadius,
    );
    const style: CSSProperties = {
      fontSize: hotspot.style?.fontSize ?? '2vw',
      fontWeight: (hotspot.style?.fontWeight as CSSProperties['fontWeight']) ?? 'normal',
      color: hotspot.style?.color ?? '#000',
      textAlign: hotspot.style?.textAlign ?? 'left',
      fontFamily: hotspot.style?.fontFamily,
      background: hotspot.style?.background ?? 'transparent',
      border:
        hotspot.style?.border ??
        (debug ? '1px dashed rgba(255,255,255,0.8)' : 'none'),
      borderRadius: hotspot.style?.borderRadius ?? (hasVisibleStyle ? '9999px' : undefined),
      outline: 'none',
      width: '100%',
      height: '100%',
      padding: '0 4%',
      boxSizing: 'border-box',
    };
    const placeholderColor = hotspot.style?.placeholderColor;
    return (
      <Hotspot zone={hotspot.zone} debug={false}>
        {placeholderColor && (
          <style>{`
            input[data-hotspot-id="${hotspot.id}"]::placeholder { color: ${placeholderColor}; opacity: 1; }
          `}</style>
        )}
        <input
          type="text"
          data-hotspot-id={hotspot.id}
          maxLength={hotspot.maxLength ?? 50}
          placeholder={hotspot.placeholder ?? ''}
          value={value}
          style={style}
          onChange={(e) => {
            if (hotspot.field === 'firstName' || hotspot.field === 'lastName') {
              setUserField(hotspot.field, e.target.value);
            } else {
              setField(hotspot.field, e.target.value);
            }
          }}
        />
      </Hotspot>
    );
  }

  if (hotspot.type === 'radio') {
    const isUserField = hotspot.field === 'gender';
    const currentValue = isUserField ? user.gender : String(filledFields[hotspot.field] ?? '');
    const selected = currentValue === hotspot.value;
    const marker = hotspot.selectedMarker ?? { type: 'dot' as const, color: '#000' };
    const hasButtonStyle = Boolean(
      hotspot.label || hotspot.style?.background || hotspot.style?.border || hotspot.style?.borderRadius,
    );
    const buttonStyle: CSSProperties | undefined = hasButtonStyle
      ? {
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: selected
            ? hotspot.selectedBackground ?? hotspot.style?.background ?? '#22c55e'
            : hotspot.style?.background ?? '#ffffff',
          border: hotspot.style?.border ?? '2px solid #3b2416',
          borderRadius: hotspot.style?.borderRadius ?? '9999px',
          color: selected
            ? hotspot.selectedColor ?? '#ffffff'
            : hotspot.style?.color ?? '#3b2416',
          fontSize: hotspot.style?.fontSize ?? '2vw',
          fontWeight: (hotspot.style?.fontWeight as CSSProperties['fontWeight']) ?? 'bold',
          fontFamily: hotspot.style?.fontFamily,
          boxSizing: 'border-box',
          transition: 'background 0.15s, color 0.15s',
          userSelect: 'none',
        }
      : undefined;
    return (
      <Hotspot
        zone={hotspot.zone}
        debug={debug}
        debugLabel={`radio:${hotspot.value}`}
        className="cursor-pointer"
        onClick={() => {
          if (hotspot.field === 'gender') setGender(hotspot.value as 'M' | 'F');
          else setField(hotspot.field, hotspot.value);
        }}
      >
        {hasButtonStyle && (
          <div style={buttonStyle}>{hotspot.label ?? ''}</div>
        )}
        {!hasButtonStyle && selected && marker.type === 'dot' && (
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              width: '55%',
              height: '55%',
              background: marker.color,
            }}
          />
        )}
        {!hasButtonStyle && selected && marker.type === 'check' && (
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{
              width: '80%',
              height: '80%',
              color: marker.color,
              fontSize: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
            }}
          >
            ✓
          </div>
        )}
      </Hotspot>
    );
  }

  if (hotspot.type === 'label') {
    const style: CSSProperties = {
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent:
        hotspot.style?.textAlign === 'left'
          ? 'flex-start'
          : hotspot.style?.textAlign === 'right'
            ? 'flex-end'
            : 'center',
      fontSize: hotspot.style?.fontSize ?? '1.6vw',
      fontWeight: (hotspot.style?.fontWeight as CSSProperties['fontWeight']) ?? 'bold',
      color: hotspot.style?.color ?? '#3b2416',
      fontFamily: hotspot.style?.fontFamily,
      background: hotspot.style?.background ?? 'transparent',
      border: hotspot.style?.border,
      borderRadius: hotspot.style?.borderRadius,
      textAlign: hotspot.style?.textAlign ?? 'center',
      pointerEvents: 'none',
      userSelect: 'none',
      boxSizing: 'border-box',
    };
    return (
      <Hotspot zone={hotspot.zone} debug={debug} debugLabel={`label:${hotspot.id}`}>
        <div style={style}>{hotspot.text}</div>
      </Hotspot>
    );
  }

  if (hotspot.type === 'quizAnswer') {
    return (
      <Hotspot
        zone={hotspot.zone}
        debug={debug}
        debugLabel={`quiz:${hotspot.answerIndex}${hotspot.correct ? '✓' : ''}`}
        className="cursor-pointer"
        onClick={() => {
          setQuizAnswer(hotspot.quizId, hotspot.answerIndex, hotspot.correct);
          clickHotspot(slideId, hotspot.id);
          const fb = hotspot.feedback;
          if (fb && onSetState) {
            const next = hotspot.correct ? fb.correct.nextState : fb.incorrect.nextState;
            if (next) onSetState(next);
          }
        }}
      />
    );
  }

  return null;
}
