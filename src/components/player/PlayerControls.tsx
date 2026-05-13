import { useEffect, useRef, useState } from 'react';
import { ControlButton } from '../ui/ControlButton';

interface Props {
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  canGoNext: boolean;
  canGoPrev: boolean;
  canClose: boolean;
  soundOn: boolean;
}

const NAV_HELP_IMAGE = 'images/002.png';
const NAV_HELP_DURATION_MS = 7000;

export function PlayerControls({
  onPlay,
  onPause,
  onNext,
  onPrev,
  onClose,
  onRestart,
  onToggleSound,
  canGoNext,
  canGoPrev,
  canClose,
  soundOn,
}: Props) {
  const [navHelpOpen, setNavHelpOpen] = useState(false);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!navHelpOpen) return;
    hideTimerRef.current = window.setTimeout(() => {
      setNavHelpOpen(false);
    }, NAV_HELP_DURATION_MS);
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [navHelpOpen]);

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* Левая колонка: Play / Pause / Sound / Навигация */}
      <div className="pointer-events-auto absolute left-3 top-1/2 flex -translate-y-1/2 flex-col gap-3">
        <ControlButton label="Старт" title="Старт" onClick={onPlay} variant="primary">
          <PlayIcon />
        </ControlButton>
        <ControlButton label="Пауза" title="Пауза" onClick={onPause}>
          <PauseIcon />
        </ControlButton>
        <ControlButton label="Звук" title={soundOn ? 'Звук вкл' : 'Звук выкл'} onClick={onToggleSound}>
          {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
        </ControlButton>
        <ControlButton
          label="Навигация"
          title="Подсказка по кнопкам навигации"
          onClick={() => setNavHelpOpen((v) => !v)}
        >
          <HelpIcon />
        </ControlButton>
      </div>

      {/* Правая колонка: Back / Forward / Restart / Close */}
      <div className="pointer-events-auto absolute right-3 top-1/2 flex -translate-y-1/2 flex-col gap-3">
        <ControlButton label="Назад" title="Предыдущий слайд" onClick={onPrev} disabled={!canGoPrev}>
          <BackIcon />
        </ControlButton>
        <ControlButton
          label="Вперёд"
          title={canGoNext ? 'Следующий слайд' : 'Сначала выполни задание'}
          onClick={onNext}
          disabled={!canGoNext}
          variant={canGoNext ? 'primary' : 'default'}
        >
          <ForwardIcon />
        </ControlButton>
        <ControlButton label="Сбросить" title="Перезапустить слайд" onClick={onRestart}>
          <RestartIcon />
        </ControlButton>
        <ControlButton label="Закрыть" title="Закрыть попап" onClick={onClose} disabled={!canClose}>
          <CloseIcon />
        </ControlButton>
      </div>

      {navHelpOpen && (
        <div
          className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-6"
          onClick={() => setNavHelpOpen(false)}
          role="dialog"
          aria-label="Подсказка по навигации"
        >
          <div
            className="relative max-h-full max-w-[90%] overflow-hidden rounded-2xl bg-neutral-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={NAV_HELP_IMAGE}
              alt="Подсказка по кнопкам навигации"
              className="block max-h-[85vh] w-auto max-w-full object-contain"
            />
            <button
              type="button"
              aria-label="Закрыть подсказку"
              title="Закрыть"
              onClick={() => setNavHelpOpen(false)}
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800/90 text-neutral-100 shadow-md hover:bg-neutral-700"
            >
              <CloseIcon />
            </button>
            <div className="absolute bottom-0 left-0 h-1 w-full bg-amber-500/30">
              <div
                className="h-full bg-amber-400"
                style={{
                  animation: `navHelpProgress ${NAV_HELP_DURATION_MS}ms linear forwards`,
                }}
              />
            </div>
          </div>
          <style>{`@keyframes navHelpProgress { from { width: 100%; } to { width: 0%; } }`}</style>
        </div>
      )}
    </div>
  );
}

function HelpIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
    </svg>
  );
}
function ForwardIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 5l8 7-8 7V5zm9 0l8 7-8 7V5z" />
    </svg>
  );
}
function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20 5v14l-8-7 8-7zm-9 0v14l-8-7 8-7z" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
    </svg>
  );
}
function RestartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6 0 1.66-.67 3.16-1.76 4.24l1.42 1.42A7.96 7.96 0 0020 13c0-4.42-3.58-8-8-8zm-6 8c0-1.66.67-3.16 1.76-4.24L6.34 7.34A7.96 7.96 0 004 13c0 4.42 3.58 8 8 8v4l5-5-5-5v4c-3.31 0-6-2.69-6-6z" />
    </svg>
  );
}
function SoundOnIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 10v4h4l5 5V5L7 10H3zm13.5 2A4.5 4.5 0 0014 8.04v7.92a4.5 4.5 0 002.5-3.96z" />
    </svg>
  );
}
function SoundOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16.5 12A4.5 4.5 0 0014 8.04v2.2l2.45 2.45c.03-.22.05-.45.05-.69zM19 12c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.95 8.95 0 0021 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.26c-.67.51-1.42.93-2.25 1.17v2.06a8.99 8.99 0 003.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
    </svg>
  );
}
