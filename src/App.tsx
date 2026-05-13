import { lazy, Suspense } from 'react';
import { Player } from './components/player/Player';

const LazyZoneEditor = lazy(() =>
  import('./components/editor/ZoneEditor').then((m) => ({ default: m.ZoneEditor })),
);

export default function App() {
  const isEditorRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/editor' || window.location.pathname.endsWith('/editor'));

  if (isEditorRoute) {
    if (!import.meta.env.DEV) {
      return (
        <div className="flex h-screen items-center justify-center bg-neutral-900 text-neutral-100">
          Zone Editor доступен только в dev-режиме.
        </div>
      );
    }
    return (
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center bg-neutral-950 text-neutral-400">
            Загрузка редактора…
          </div>
        }
      >
        <LazyZoneEditor />
      </Suspense>
    );
  }

  const debug =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === '1';
  return <Player debug={debug} />;
}
