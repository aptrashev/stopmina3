let current: HTMLAudioElement | null = null;
let listenerAttached = false;

function ensureVisibilityListener() {
  if (listenerAttached) return;
  listenerAttached = true;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && current) {
      current.pause();
    }
  });
}

export function playAudio(src: string, volume?: number) {
  ensureVisibilityListener();

  if (current && current.src.endsWith(src) && !current.paused) {
    current.pause();
    current.currentTime = 0;
    return;
  }

  if (current) {
    current.pause();
    current.currentTime = 0;
  }

  const audio = new Audio(src);
  if (typeof volume === 'number') {
    audio.volume = Math.max(0, Math.min(1, volume));
  }
  current = audio;
  audio.play().catch(() => {});
}

export function stopAudio() {
  if (current) {
    current.pause();
    current.currentTime = 0;
  }
}
