import { useEffect, useState } from 'react';
import type { CompositeSlide, CompositeState, Slide } from '../../types/slides';

interface Props {
  slide: Slide;
  onUpdateSlide: (updater: (s: Slide) => Slide) => void;
}

/**
 * Панель управления состояниями composite-слайда.
 * Позволяет:
 *  - Видеть список состояний с превью.
 *  - Переименовать state id.
 *  - Добавить новое состояние, выбрав картинку из public/images/.
 *  - Удалить состояние.
 *  - Превратить standalone-слайд в composite.
 */
export function StatesPanel({ slide, onUpdateSlide }: Props) {
  const [availableImages, setAvailableImages] = useState<string[] | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    fetch('/__editor/list-images')
      .then((r) => (r.ok ? r.json() : []))
      .then(setAvailableImages)
      .catch(() => setAvailableImages([]));
  }, []);

  if (slide.type !== 'composite' && slide.type !== 'standalone') {
    return null;
  }

  if (slide.type === 'standalone') {
    return (
      <div className="border-t border-neutral-800 p-4 text-xs">
        <p className="mb-2 font-bold text-neutral-200">Состояния</p>
        <p className="mb-3 text-neutral-400">
          Этот слайд обычный (standalone) — у него одна картинка. Чтобы на клик
          показывать другую — превратим его в composite-слайд с несколькими состояниями.
        </p>
        <button
          onClick={() => convertToComposite(slide, onUpdateSlide)}
          className="w-full rounded bg-amber-500 px-3 py-2 font-semibold text-neutral-900 hover:bg-amber-400"
        >
          Превратить в composite
        </button>
      </div>
    );
  }

  const composite = slide as CompositeSlide;

  function addState(image: string) {
    const nextIdNum = composite.states.length + 1;
    const id = `state-${nextIdNum}`;
    onUpdateSlide((s) => {
      if (s.type !== 'composite') return s;
      return { ...s, states: [...s.states, { id, image, hotspots: [] }] };
    });
    setPicking(false);
  }

  function removeState(stateId: string) {
    if (!confirm(`Удалить состояние "${stateId}"?`)) return;
    onUpdateSlide((s) => {
      if (s.type !== 'composite') return s;
      const states = s.states.filter((st) => st.id !== stateId);
      const initialState = s.initialState === stateId ? states[0]?.id ?? '' : s.initialState;
      return { ...s, states, initialState };
    });
  }

  function renameState(oldId: string, newId: string) {
    if (!newId || newId === oldId) return;
    onUpdateSlide((s) => {
      if (s.type !== 'composite') return s;
      const states = s.states.map((st) => (st.id === oldId ? { ...st, id: newId } : st));
      const initialState = s.initialState === oldId ? newId : s.initialState;
      const hotspots = (s.hotspots ?? []).map((h) =>
        h.type === 'click' && h.action.type === 'setState' && h.action.state === oldId
          ? { ...h, action: { type: 'setState' as const, state: newId } }
          : h,
      );
      return { ...s, states, initialState, hotspots };
    });
  }

  function setInitial(stateId: string) {
    onUpdateSlide((s) => {
      if (s.type !== 'composite') return s;
      return { ...s, initialState: stateId };
    });
  }

  return (
    <div className="border-t border-neutral-800 p-4 text-xs">
      <p className="mb-3 font-bold text-neutral-200">
        Состояния composite-слайда ({composite.states.length})
      </p>
      <p className="mb-3 text-neutral-400">
        Каждое состояние — отдельная картинка. Чтобы клик по зоне переключал слайд
        на эту картинку — в настройках зоны выбери <b>click → setState</b> и нужное состояние.
      </p>

      <div className="mb-3 space-y-2">
        {composite.states.map((st) => (
          <StateRow
            key={st.id}
            state={st}
            isInitial={composite.initialState === st.id}
            onSetInitial={() => setInitial(st.id)}
            onRename={(newId) => renameState(st.id, newId)}
            onRemove={() => removeState(st.id)}
          />
        ))}
      </div>

      {picking ? (
        <div className="mb-3 rounded bg-neutral-800 p-2">
          <p className="mb-2 text-neutral-300">Выбери картинку:</p>
          {availableImages === null ? (
            <p className="text-neutral-500">Загрузка списка…</p>
          ) : availableImages.length === 0 ? (
            <p className="text-neutral-500">
              Список недоступен. Положи PNG в public/images/ и впиши имя вручную:
              <input
                type="text"
                placeholder="example.png"
                className="mt-1 w-full rounded bg-neutral-900 px-2 py-1"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const v = (e.target as HTMLInputElement).value.trim();
                    if (v) addState(v);
                  }
                }}
              />
            </p>
          ) : (
            <div className="max-h-48 overflow-y-auto">
              {availableImages.map((img) => (
                <button
                  key={img}
                  className="flex w-full items-center gap-2 rounded px-1 py-1 text-left hover:bg-neutral-700"
                  onClick={() => addState(img)}
                >
                  <img
                    src={'images/' + img}
                    alt=""
                    className="h-8 w-12 object-cover"
                  />
                  <span className="truncate">{img}</span>
                </button>
              ))}
            </div>
          )}
          <button
            className="mt-2 w-full rounded bg-neutral-700 px-2 py-1"
            onClick={() => setPicking(false)}
          >
            Отмена
          </button>
        </div>
      ) : (
        <button
          className="w-full rounded bg-emerald-500 px-3 py-2 font-semibold text-neutral-900 hover:bg-emerald-400"
          onClick={() => setPicking(true)}
        >
          + Добавить состояние
        </button>
      )}
    </div>
  );
}

function StateRow({
  state,
  isInitial,
  onSetInitial,
  onRename,
  onRemove,
}: {
  state: CompositeState;
  isInitial: boolean;
  onSetInitial: () => void;
  onRename: (newId: string) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(state.id);
  return (
    <div className="rounded bg-neutral-800 p-2">
      <div className="flex items-center gap-2">
        <img src={'images/' + state.image} alt="" className="h-10 w-16 flex-shrink-0 object-cover" />
        <div className="flex-1 overflow-hidden">
          {editing ? (
            <input
              autoFocus
              className="w-full rounded bg-neutral-900 px-2 py-0.5"
              value={val}
              onChange={(e) => setVal(e.target.value)}
              onBlur={() => {
                setEditing(false);
                onRename(val);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
            />
          ) : (
            <button
              className="block w-full truncate text-left font-mono"
              onClick={() => setEditing(true)}
              title="Клик — переименовать"
            >
              {state.id}
              {isInitial && <span className="ml-1 text-[10px] text-amber-400">(initial)</span>}
            </button>
          )}
          <p className="truncate text-[10px] text-neutral-500">{state.image}</p>
        </div>
      </div>
      <div className="mt-1 flex gap-1">
        {!isInitial && (
          <button
            className="flex-1 rounded bg-neutral-700 px-1 py-0.5 text-[10px] hover:bg-neutral-600"
            onClick={onSetInitial}
          >
            сделать initial
          </button>
        )}
        <button
          className="rounded bg-red-900 px-2 py-0.5 text-[10px] hover:bg-red-800"
          onClick={onRemove}
        >
          удалить
        </button>
      </div>
    </div>
  );
}

function convertToComposite(
  slide: Slide,
  onUpdate: (updater: (s: Slide) => Slide) => void,
) {
  if (slide.type !== 'standalone') return;
  onUpdate((s) => {
    if (s.type !== 'standalone') return s;
    return {
      id: s.id,
      order: s.order,
      type: 'composite',
      states: [{ id: 'initial', image: s.image, hotspots: [] }],
      initialState: 'initial',
      hotspots: s.hotspots ?? [],
      gating: s.gating ?? { type: 'none' },
    };
  });
}
