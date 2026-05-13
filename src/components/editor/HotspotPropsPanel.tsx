import type { Hotspot, Slide } from '../../types/slides';

interface Props {
  slide: Slide;
  hotspot: Hotspot | null;
  onUpdate: (id: string, changes: Partial<Hotspot>) => void;
  onDelete: (id: string) => void;
}

export function HotspotPropsPanel({ slide, hotspot, onUpdate, onDelete }: Props) {
  if (!hotspot) {
    return (
      <div className="p-4 text-xs text-neutral-400">
        <p className="mb-2 font-bold text-neutral-200">Инструкции</p>
        <ol className="list-decimal space-y-1 pl-4">
          <li>Выбери слайд слева.</li>
          <li>Нарисуй прямоугольник мышкой на картинке — создастся hotspot типа <b>click</b>.</li>
          <li>Кликни на нарисованную зону, чтобы открыть настройки.</li>
          <li>Меняй тип (click/input/radio/quizAnswer), поля, действия.</li>
          <li>Сохрани кнопкой «Сохранить JSON» — запишется в <code>src/data/slides.json</code>.</li>
        </ol>
        <p className="mt-3">Координаты — в % от размера картинки.</p>
      </div>
    );
  }

  const zone = hotspot.zone;

  return (
    <div className="space-y-4 p-4 text-sm">
      <div>
        <div className="flex items-center justify-between">
          <p className="font-bold text-neutral-100">Hotspot</p>
          <button
            onClick={() => onDelete(hotspot.id)}
            className="rounded bg-red-600 px-2 py-1 text-xs hover:bg-red-500"
          >
            Удалить
          </button>
        </div>
        <p className="text-xs text-neutral-500">id: {hotspot.id}</p>
        <p className="text-xs text-neutral-500">слайд: {slide.id}</p>
      </div>

      <Field label="id">
        <input
          className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
          value={hotspot.id}
          onChange={(e) => onUpdate(hotspot.id, { id: e.target.value })}
        />
      </Field>

      <Field label="Тип">
        <select
          className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
          value={hotspot.type}
          onChange={(e) => {
            const t = e.target.value as Hotspot['type'];
            const base = { id: hotspot.id, zone: hotspot.zone };
            if (t === 'click') {
              onUpdate(hotspot.id, { ...base, type: 'click', action: { type: 'nextSlide' } } as Hotspot);
            } else if (t === 'input') {
              onUpdate(hotspot.id, { ...base, type: 'input', field: 'firstName' } as Hotspot);
            } else if (t === 'radio') {
              onUpdate(hotspot.id, { ...base, type: 'radio', field: 'gender', value: 'M' } as Hotspot);
            } else if (t === 'quizAnswer') {
              onUpdate(hotspot.id, {
                ...base,
                type: 'quizAnswer',
                quizId: 'q-1',
                answerIndex: 0,
                correct: false,
              } as Hotspot);
            }
          }}
        >
          <option value="click">click</option>
          <option value="input">input</option>
          <option value="radio">radio</option>
          <option value="quizAnswer">quizAnswer</option>
        </select>
      </Field>

      <div className="grid grid-cols-4 gap-2">
        {(['x', 'y', 'w', 'h'] as const).map((k) => (
          <Field key={k} label={k}>
            <input
              type="number"
              step="0.1"
              className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
              value={zone[k]}
              onChange={(e) =>
                onUpdate(hotspot.id, { zone: { ...zone, [k]: parseFloat(e.target.value) || 0 } })
              }
            />
          </Field>
        ))}
      </div>

      {hotspot.type === 'click' && (
        <Field label="Действие при клике">
          <select
            className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
            value={hotspot.action.type}
            onChange={(e) => {
              const t = e.target.value;
              if (t === 'nextSlide') onUpdate(hotspot.id, { action: { type: 'nextSlide' } });
              else if (t === 'prevSlide') onUpdate(hotspot.id, { action: { type: 'prevSlide' } });
              else if (t === 'setState') {
                const firstState = slide.type === 'composite' ? slide.states[0]?.id ?? '' : '';
                onUpdate(hotspot.id, { action: { type: 'setState', state: firstState } });
              } else if (t === 'openPopup') {
                onUpdate(hotspot.id, { action: { type: 'openPopup', popupId: 'info' } });
              } else if (t === 'playAudio') {
                onUpdate(hotspot.id, { action: { type: 'playAudio', src: '/sound/the-sound-of-the-blades-of-a-small-drone.mp3' } });
              } else if (t === 'openLink') {
                onUpdate(hotspot.id, { action: { type: 'openLink', url: 'https://', target: '_blank' } });
              }
            }}
          >
            <option value="nextSlide">Перейти на следующий слайд</option>
            <option value="prevSlide">Вернуться на предыдущий слайд</option>
            <option value="setState">Показать другую картинку (setState)</option>
            <option value="openPopup">Открыть попап</option>
            <option value="playAudio">Воспроизвести звук</option>
            <option value="openLink">Открыть ссылку</option>
          </select>
          {hotspot.action.type === 'setState' && (() => {
            const targetStateId = hotspot.action.state;
            return (
            <div className="mt-2">
              {slide.type === 'composite' ? (
                slide.states.length === 0 ? (
                  <p className="text-[11px] text-amber-400">
                    У слайда нет состояний. Добавь их ниже в панели «Состояния».
                  </p>
                ) : (
                  <>
                    <label className="mb-1 block text-[11px] text-neutral-400">
                      Какая картинка появится:
                    </label>
                    <select
                      className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
                      value={targetStateId}
                      onChange={(e) =>
                        onUpdate(hotspot.id, {
                          action: { type: 'setState', state: e.target.value },
                        })
                      }
                    >
                      {slide.states.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.id} ({st.image})
                        </option>
                      ))}
                    </select>
                    {slide.states.find((s) => s.id === targetStateId)?.image && (
                      <img
                        src={
                          'images/' +
                          slide.states.find((s) => s.id === targetStateId)!.image
                        }
                        alt=""
                        className="mt-2 max-h-24 rounded border border-neutral-700 object-contain"
                      />
                    )}
                  </>
                )
              ) : (
                <p className="text-[11px] text-amber-400">
                  Действие setState работает только на composite-слайдах.
                  Сначала превратим слайд в composite — см. панель «Состояния» ниже.
                </p>
              )}
            </div>
            );
          })()}
          {hotspot.action.type === 'openPopup' && (
            <input
              className="mt-2 w-full rounded bg-neutral-800 px-2 py-1 text-xs"
              value={hotspot.action.popupId}
              onChange={(e) =>
                onUpdate(hotspot.id, {
                  action: { type: 'openPopup', popupId: e.target.value },
                })
              }
              placeholder="popup id"
            />
          )}
          {hotspot.action.type === 'playAudio' && (
            <input
              className="mt-2 w-full rounded bg-neutral-800 px-2 py-1 text-xs"
              value={hotspot.action.src}
              onChange={(e) =>
                onUpdate(hotspot.id, {
                  action: { type: 'playAudio', src: e.target.value },
                })
              }
              placeholder="/sound/filename.mp3"
            />
          )}
          {hotspot.action.type === 'openLink' && (() => {
            const linkAction = hotspot.action;
            return (
              <div className="mt-2 space-y-2">
                <label className="block text-[11px] text-neutral-400">
                  Адрес ссылки (URL)
                </label>
                <input
                  className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
                  value={linkAction.url}
                  onChange={(e) =>
                    onUpdate(hotspot.id, {
                      action: {
                        type: 'openLink',
                        url: e.target.value,
                        target: linkAction.target ?? '_blank',
                      },
                    })
                  }
                  placeholder="https://example.com"
                />
                <label className="block text-[11px] text-neutral-400">
                  Где открыть
                </label>
                <select
                  className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
                  value={linkAction.target ?? '_blank'}
                  onChange={(e) =>
                    onUpdate(hotspot.id, {
                      action: {
                        type: 'openLink',
                        url: linkAction.url,
                        target: e.target.value as '_blank' | '_self',
                      },
                    })
                  }
                >
                  <option value="_blank">В новой вкладке</option>
                  <option value="_self">В этой же вкладке</option>
                </select>
              </div>
            );
          })()}
        </Field>
      )}

      {hotspot.type === 'input' && (
        <Field label="field">
          <input
            className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
            value={hotspot.field}
            onChange={(e) => onUpdate(hotspot.id, { field: e.target.value })}
          />
        </Field>
      )}

      {hotspot.type === 'radio' && (
        <>
          <Field label="field">
            <input
              className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
              value={hotspot.field}
              onChange={(e) => onUpdate(hotspot.id, { field: e.target.value })}
            />
          </Field>
          <Field label="value">
            <input
              className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
              value={hotspot.value}
              onChange={(e) => onUpdate(hotspot.id, { value: e.target.value })}
            />
          </Field>
        </>
      )}

      {hotspot.type === 'quizAnswer' && (
        <>
          <Field label="quizId">
            <input
              className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
              value={hotspot.quizId}
              onChange={(e) => onUpdate(hotspot.id, { quizId: e.target.value })}
            />
          </Field>
          <Field label="answerIndex">
            <input
              type="number"
              className="w-full rounded bg-neutral-800 px-2 py-1 text-xs"
              value={hotspot.answerIndex}
              onChange={(e) => onUpdate(hotspot.id, { answerIndex: parseInt(e.target.value, 10) || 0 })}
            />
          </Field>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={hotspot.correct}
              onChange={(e) => onUpdate(hotspot.id, { correct: e.target.checked })}
            />
            correct
          </label>
        </>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] uppercase tracking-wide text-neutral-400">{label}</label>
      {children}
    </div>
  );
}
