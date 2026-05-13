import { useEffect, useMemo, useRef, useState } from 'react';
import slidesDoc from '../../data/slides.json';
import type {
  CertificateSlide as CertificateSlideType,
  Hotspot,
  MazeGameSlide as MazeGameSlideType,
  SelectGameSlide as SelectGameSlideType,
  Slide,
  SlidesDocument,
  YesNoGameSlide as YesNoGameSlideType,
  YesNoAnswer,
  Zone,
} from '../../types/slides';
import { HotspotPropsPanel } from './HotspotPropsPanel';
import { PuzzleBuilder } from './PuzzleBuilder';
import { StatesPanel } from './StatesPanel';
import { ResizableZone } from './ResizableZone';

type EditorMode = 'hotspots' | 'puzzle';

export function ZoneEditor() {
  const initialDoc = slidesDoc as unknown as SlidesDocument;
  const [doc, setDoc] = useState<SlidesDocument>(() => structuredClone(initialDoc));
  const slides = useMemo(() => [...doc.slides].sort((a, b) => a.order - b.order), [doc.slides]);
  const [currentId, setCurrentId] = useState<string>(slides[0]?.id ?? '');
  const [mode, setMode] = useState<EditorMode>('hotspots');
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null);
  const [drawing, setDrawing] = useState<null | { startX: number; startY: number; x: number; y: number; w: number; h: number }>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [currentStateId, setCurrentStateId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const slide = slides.find((s) => s.id === currentId) ?? slides[0];

  useEffect(() => {
    setSelectedHotspotId(null);
    setDrawing(null);
    setMode(slide?.type === 'puzzle' ? 'puzzle' : 'hotspots');
    if (slide?.type === 'composite') {
      setCurrentStateId(slide.initialState ?? slide.states[0]?.id ?? null);
    } else {
      setCurrentStateId(null);
    }
  }, [currentId, slide?.type]);

  if (!slide) {
    return <div className="p-6 text-neutral-300">Нет слайдов в slides.json. Запусти <code>npm run scaffold</code>.</div>;
  }

  const activeState =
    slide.type === 'composite'
      ? slide.states.find((s) => s.id === currentStateId) ?? slide.states.find((s) => s.id === slide.initialState) ?? slide.states[0]
      : null;

  const imageSrc =
    slide.type === 'standalone'
      ? 'images/' + slide.image
      : slide.type === 'composite'
        ? 'images/' + (activeState?.image ?? '')
        : slide.type === 'puzzle'
          ? 'images/' + slide.background
          : slide.type === 'selectGame'
            ? 'images/' + slide.image
            : slide.type === 'mazeGame'
              ? 'images/' + slide.image
              : slide.type === 'yesNoGame'
                ? 'images/' + slide.image
                : slide.type === 'certificate' && slide.image
                  ? 'images/' + slide.image
                  : '';

  const slideHotspots: Hotspot[] =
    slide.type === 'standalone'
      ? slide.hotspots ?? []
      : slide.type === 'composite'
        ? slide.hotspots ?? []
        : [];
  const stateHotspots: Hotspot[] = activeState?.hotspots ?? [];
  const hotspots: Hotspot[] = [...slideHotspots, ...stateHotspots];

  const isSelectGame = slide.type === 'selectGame';
  const isMazeGame = slide.type === 'mazeGame';
  const isYesNoGame = slide.type === 'yesNoGame';
  const isCertificate = slide.type === 'certificate';

  function updateSlide(updater: (s: Slide) => Slide) {
    setDoc((d) => ({
      ...d,
      slides: d.slides.map((s) => (s.id === slide.id ? updater(s) : s)),
    }));
  }

  function onMouseDown(e: React.MouseEvent) {
    if (mode !== 'hotspots') return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setDrawing({ startX: x, startY: y, x, y, w: 0, h: 0 });
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!drawing) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const nx = Math.min(drawing.startX, x);
    const ny = Math.min(drawing.startY, y);
    const nw = Math.abs(x - drawing.startX);
    const nh = Math.abs(y - drawing.startY);
    setDrawing({ ...drawing, x: nx, y: ny, w: nw, h: nh });
  }

  function onMouseUp() {
    if (!drawing) return;
    if (drawing.w < 0.5 || drawing.h < 0.5) {
      setDrawing(null);
      return;
    }
    const zone: Zone = {
      x: round2(drawing.x),
      y: round2(drawing.y),
      w: round2(drawing.w),
      h: round2(drawing.h),
    };
    if (isSelectGame) {
      addSelectGameOption(zone);
      setDrawing(null);
      return;
    }
    if (isMazeGame) {
      addMazeZone(zone);
      setDrawing(null);
      return;
    }
    if (isYesNoGame) {
      // В yes/no игре зоны фиксированы (по строкам). Ничего не создаём — только двигаем существующие.
      setDrawing(null);
      return;
    }
    if (isCertificate) {
      updateCertificateNameZone(zone);
      setSelectedHotspotId('__nameZone__');
      setDrawing(null);
      return;
    }
    const newHotspot: Hotspot = {
      id: `h-${Date.now().toString(36)}`,
      type: 'click',
      zone,
      action: { type: 'nextSlide' },
    };
    updateSlide((s) => {
      if (s.type === 'composite' && currentStateId) {
        return {
          ...s,
          states: s.states.map((st) =>
            st.id === currentStateId
              ? { ...st, hotspots: [...(st.hotspots ?? []), newHotspot] }
              : st,
          ),
        };
      }
      if (s.type === 'standalone') {
        return { ...s, hotspots: [...(s.hotspots ?? []), newHotspot] };
      }
      return s;
    });
    setSelectedHotspotId(newHotspot.id);
    setDrawing(null);
  }

  function updateHotspot(id: string, changes: Partial<Hotspot>) {
    updateSlide((s) => {
      if (s.type === 'standalone') {
        const list = (s.hotspots ?? []).map((h) => {
          if (h.id !== id) return h;
          if (changes.type && changes.type !== h.type) return changes as Hotspot;
          return { ...h, ...changes } as Hotspot;
        });
        return { ...s, hotspots: list };
      }
      if (s.type === 'composite') {
        const inSlide = (s.hotspots ?? []).some((h) => h.id === id);
        if (inSlide) {
          const list = (s.hotspots ?? []).map((h) => {
            if (h.id !== id) return h;
            if (changes.type && changes.type !== h.type) return changes as Hotspot;
            return { ...h, ...changes } as Hotspot;
          });
          return { ...s, hotspots: list };
        }
        return {
          ...s,
          states: s.states.map((st) => ({
            ...st,
            hotspots: (st.hotspots ?? []).map((h) => {
              if (h.id !== id) return h;
              if (changes.type && changes.type !== h.type) return changes as Hotspot;
              return { ...h, ...changes } as Hotspot;
            }),
          })),
        };
      }
      return s;
    });
  }

  function deleteHotspot(id: string) {
    updateSlide((s) => {
      if (s.type === 'standalone') {
        return { ...s, hotspots: (s.hotspots ?? []).filter((h) => h.id !== id) };
      }
      if (s.type === 'composite') {
        return {
          ...s,
          hotspots: (s.hotspots ?? []).filter((h) => h.id !== id),
          states: s.states.map((st) => ({
            ...st,
            hotspots: (st.hotspots ?? []).filter((h) => h.id !== id),
          })),
        };
      }
      return s;
    });
    setSelectedHotspotId(null);
  }

  function updateSelectGameOption(
    id: string,
    changes: Partial<{ id: string; zone: Zone; correct: boolean; label: string }>,
  ) {
    updateSlide((s) => {
      if (s.type !== 'selectGame') return s;
      return {
        ...s,
        options: s.options.map((o) => (o.id === id ? { ...o, ...changes } : o)),
      };
    });
    if (changes.id && changes.id !== id) {
      setSelectedHotspotId(changes.id);
    }
  }

  function deleteSelectGameOption(id: string) {
    updateSlide((s) => {
      if (s.type !== 'selectGame') return s;
      return { ...s, options: s.options.filter((o) => o.id !== id) };
    });
    setSelectedHotspotId(null);
  }

  function updateSelectGameCheckButton(zone: Zone) {
    updateSlide((s) => {
      if (s.type !== 'selectGame') return s;
      return { ...s, checkButton: { ...s.checkButton, zone } };
    });
  }

  function addSelectGameOption(zone: Zone) {
    updateSlide((s) => {
      if (s.type !== 'selectGame') return s;
      const newId = `opt-${Date.now().toString(36)}`;
      return {
        ...s,
        options: [...s.options, { id: newId, zone, correct: false }],
      };
    });
  }

  const [mazeDrawKind, setMazeDrawKind] = useState<'step' | 'wrong'>('step');

  function addMazeZone(zone: Zone) {
    updateSlide((s) => {
      if (s.type !== 'mazeGame') return s;
      const newId = `${mazeDrawKind === 'step' ? 'step' : 'wrong'}-${Date.now().toString(36)}`;
      if (mazeDrawKind === 'step') {
        return { ...s, steps: [...s.steps, { id: newId, zone }] };
      }
      return { ...s, wrongArrows: [...(s.wrongArrows ?? []), { id: newId, zone }] };
    });
  }

  function updateMazeStep(
    id: string,
    changes: Partial<{ id: string; zone: Zone; label: string }>,
    kind: 'step' | 'wrong',
  ) {
    updateSlide((s) => {
      if (s.type !== 'mazeGame') return s;
      if (kind === 'step') {
        return {
          ...s,
          steps: s.steps.map((x) => (x.id === id ? { ...x, ...changes } : x)),
        };
      }
      return {
        ...s,
        wrongArrows: (s.wrongArrows ?? []).map((x) =>
          x.id === id ? { ...x, ...changes } : x,
        ),
      };
    });
    if (changes.id && changes.id !== id) setSelectedHotspotId(changes.id);
  }

  function deleteMazeStep(id: string, kind: 'step' | 'wrong') {
    updateSlide((s) => {
      if (s.type !== 'mazeGame') return s;
      if (kind === 'step') {
        return { ...s, steps: s.steps.filter((x) => x.id !== id) };
      }
      return {
        ...s,
        wrongArrows: (s.wrongArrows ?? []).filter((x) => x.id !== id),
      };
    });
    setSelectedHotspotId(null);
  }

  function moveMazeStep(id: string, direction: -1 | 1) {
    updateSlide((s) => {
      if (s.type !== 'mazeGame') return s;
      const idx = s.steps.findIndex((x) => x.id === id);
      if (idx < 0) return s;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= s.steps.length) return s;
      const steps = [...s.steps];
      [steps[idx], steps[newIdx]] = [steps[newIdx], steps[idx]];
      return { ...s, steps };
    });
  }

  function updateYesNoRow(
    rowId: string,
    changes: Partial<{ id: string; label: string; correct: YesNoAnswer; yesZone: Zone; noZone: Zone }>,
  ) {
    updateSlide((s) => {
      if (s.type !== 'yesNoGame') return s;
      return {
        ...s,
        rows: s.rows.map((r) => (r.id === rowId ? { ...r, ...changes } : r)),
      };
    });
    if (changes.id && changes.id !== rowId) {
      // поддержим выделение, если поменяли id
      setSelectedHotspotId((cur) => {
        if (cur === `${rowId}:yes`) return `${changes.id}:yes`;
        if (cur === `${rowId}:no`) return `${changes.id}:no`;
        return cur;
      });
    }
  }

  function updateYesNoCheckButton(zone: Zone) {
    updateSlide((s) => {
      if (s.type !== 'yesNoGame') return s;
      return { ...s, checkButton: { ...s.checkButton, zone } };
    });
  }

  function updateCertificateNameZone(zone: Zone) {
    updateSlide((s) => {
      if (s.type !== 'certificate') return s;
      return { ...s, nameZone: zone };
    });
  }

  function updateCertificateField(
    changes: Partial<{ image: string; nameColor: string; nameZone: Zone | undefined }>,
  ) {
    updateSlide((s) => {
      if (s.type !== 'certificate') return s;
      return { ...s, ...changes };
    });
  }

  async function handleSave() {
    try {
      const res = await fetch('/__editor/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(doc, null, 2),
      });
      if (!res.ok) throw new Error(String(res.status));
      setSaveMsg('Сохранено в slides.json');
    } catch (e) {
      setSaveMsg('Не удалось сохранить. Скопируй JSON вручную в src/data/slides.json.');
      console.error(e);
      // Сохраняем как файл на скачивание
      const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'slides.json';
      a.click();
      URL.revokeObjectURL(url);
    }
    setTimeout(() => setSaveMsg(null), 5000);
  }

  const selectedHotspot = hotspots.find((h) => h.id === selectedHotspotId) ?? null;

  return (
    <div className="flex h-screen w-screen bg-neutral-950 text-neutral-100">
      {/* Левая панель: список слайдов */}
      <div className="flex w-56 flex-col border-r border-neutral-800 bg-neutral-900">
        <div className="border-b border-neutral-800 p-3 text-sm font-bold">Слайды ({slides.length})</div>
        <div className="flex-1 overflow-y-auto">
          {slides.map((s) => (
            <button
              key={s.id}
              className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs ${
                s.id === currentId ? 'bg-amber-500 text-neutral-900' : 'hover:bg-neutral-800'
              }`}
              onClick={() => setCurrentId(s.id)}
            >
              <span className="font-mono">{s.order}</span>
              <span className="flex-1 truncate">{s.id}</span>
              <span className="text-[10px] opacity-70">{s.type}</span>
            </button>
          ))}
        </div>
        <div className="border-t border-neutral-800 p-2">
          <button
            className="w-full rounded bg-emerald-500 px-3 py-2 text-sm font-semibold text-neutral-900 hover:bg-emerald-400"
            onClick={handleSave}
          >
            Сохранить JSON
          </button>
          <button
            className="mt-2 w-full rounded bg-neutral-700 px-3 py-2 text-[11px] text-neutral-200 hover:bg-neutral-600"
            onClick={async () => {
              if (!confirm('Перезагрузить JSON с диска? Несохранённые правки пропадут.')) return;
              try {
                const res = await fetch('/__editor/load');
                if (!res.ok) throw new Error(String(res.status));
                const fresh = await res.json();
                setDoc(fresh);
                setSelectedHotspotId(null);
                setSaveMsg('JSON перезагружен с диска');
                setTimeout(() => setSaveMsg(null), 3000);
              } catch (e) {
                alert('Не удалось перезагрузить. Обнови страницу редактора (Ctrl+R).');
                console.error(e);
              }
            }}
          >
            ↻ Перезагрузить с диска
          </button>
          {saveMsg && <div className="mt-2 text-[11px] text-amber-400">{saveMsg}</div>}
        </div>
      </div>

      {/* Центр: картинка + hotspots */}
      <div className="relative flex-1 overflow-hidden">
        <div className="absolute left-4 top-4 z-10 flex gap-2">
          <button
            className={`rounded px-3 py-1 text-xs ${mode === 'hotspots' ? 'bg-amber-500 text-neutral-900' : 'bg-neutral-800'}`}
            onClick={() => setMode('hotspots')}
          >
            Hotspots
          </button>
          <button
            className={`rounded px-3 py-1 text-xs ${mode === 'puzzle' ? 'bg-amber-500 text-neutral-900' : 'bg-neutral-800'}`}
            onClick={() => setMode('puzzle')}
          >
            Puzzle builder
          </button>
          <a
            href="/"
            className="rounded bg-neutral-800 px-3 py-1 text-xs hover:bg-neutral-700"
          >
            ← В плеер
          </a>
        </div>

        {mode === 'hotspots' && slide.type === 'composite' && slide.states.length > 0 && (
          <div className="absolute right-4 top-4 z-10 flex items-center gap-2 rounded bg-neutral-900/90 px-3 py-1 shadow-lg">
            <span className="text-[11px] text-neutral-400">Состояние:</span>
            <select
              className="rounded bg-neutral-800 px-2 py-1 text-xs"
              value={currentStateId ?? ''}
              onChange={(e) => {
                setCurrentStateId(e.target.value);
                setSelectedHotspotId(null);
              }}
            >
              {slide.states.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.id}
                  {st.id === slide.initialState ? ' (initial)' : ''}
                </option>
              ))}
            </select>
            <span className="text-[10px] text-neutral-500">
              новые зоны → в «{currentStateId}»
            </span>
          </div>
        )}

        {mode === 'hotspots' ? (
          <div
            ref={stageRef}
            className="relative mx-auto h-full w-full"
            style={{ cursor: isYesNoGame ? 'default' : 'crosshair' }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={() => setDrawing(null)}
          >
            {imageSrc && (
              <img
                src={imageSrc}
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-1/2 top-1/2 max-h-full max-w-full -translate-x-1/2 -translate-y-1/2 select-none"
              />
            )}
            {hotspots.map((h) => {
              const isStateLevel = stateHotspots.some((sh) => sh.id === h.id);
              const baseBorder = isStateLevel ? 'rgba(120,180,255,0.9)' : 'rgba(255,120,120,0.9)';
              const baseBg = isStateLevel ? 'rgba(120,180,255,0.18)' : 'rgba(255,120,120,0.18)';
              const prefix = isStateLevel ? `[${currentStateId}] ` : '';
              return (
                <ResizableZone
                  key={h.id}
                  zone={h.zone}
                  selected={selectedHotspotId === h.id}
                  containerEl={stageRef.current}
                  label={`${prefix}${h.type}:${h.id}`}
                  border={selectedHotspotId === h.id ? '#f59e0b' : baseBorder}
                  bg={selectedHotspotId === h.id ? 'rgba(245,158,11,0.25)' : baseBg}
                  onSelect={() => setSelectedHotspotId(h.id)}
                  onChange={(z) => updateHotspot(h.id, { zone: z })}
                />
              );
            })}
            {slide.type === 'selectGame' &&
              slide.options.map((opt) => (
                <ResizableZone
                  key={opt.id}
                  zone={opt.zone}
                  selected={selectedHotspotId === opt.id}
                  containerEl={stageRef.current}
                  label={`opt:${opt.id}${opt.correct ? ' ✓' : ''}`}
                  border={
                    selectedHotspotId === opt.id
                      ? '#f59e0b'
                      : opt.correct
                        ? 'rgba(39,174,96,0.95)'
                        : 'rgba(255,120,120,0.9)'
                  }
                  bg={
                    selectedHotspotId === opt.id
                      ? 'rgba(245,158,11,0.25)'
                      : opt.correct
                        ? 'rgba(39,174,96,0.18)'
                        : 'rgba(255,120,120,0.18)'
                  }
                  onSelect={() => setSelectedHotspotId(opt.id)}
                  onChange={(z) => updateSelectGameOption(opt.id, { zone: z })}
                />
              ))}
            {slide.type === 'selectGame' && (
              <ResizableZone
                zone={slide.checkButton.zone}
                selected={selectedHotspotId === '__check__'}
                containerEl={stageRef.current}
                label="check"
                border={selectedHotspotId === '__check__' ? '#f59e0b' : 'rgba(80,255,160,0.9)'}
                bg={
                  selectedHotspotId === '__check__'
                    ? 'rgba(245,158,11,0.25)'
                    : 'rgba(80,255,160,0.15)'
                }
                onSelect={() => setSelectedHotspotId('__check__')}
                onChange={updateSelectGameCheckButton}
              />
            )}
            {slide.type === 'mazeGame' &&
              slide.steps.map((st, i) => (
                <ResizableZone
                  key={st.id}
                  zone={st.zone}
                  selected={selectedHotspotId === st.id}
                  containerEl={stageRef.current}
                  label={`${i + 1}. ${st.id}`}
                  border={
                    selectedHotspotId === st.id
                      ? '#f59e0b'
                      : 'rgba(39,174,96,0.95)'
                  }
                  bg={
                    selectedHotspotId === st.id
                      ? 'rgba(245,158,11,0.25)'
                      : 'rgba(39,174,96,0.22)'
                  }
                  onSelect={() => setSelectedHotspotId(st.id)}
                  onChange={(z) => updateMazeStep(st.id, { zone: z }, 'step')}
                />
              ))}
            {slide.type === 'yesNoGame' &&
              slide.rows.flatMap((row) => {
                const yesId = `${row.id}:yes`;
                const noId = `${row.id}:no`;
                const yesIsCorrect = row.correct === 'yes';
                const noIsCorrect = row.correct === 'no';
                return [
                  <ResizableZone
                    key={yesId}
                    zone={row.yesZone}
                    selected={selectedHotspotId === yesId}
                    containerEl={stageRef.current}
                    label={`${row.id} · ДА${yesIsCorrect ? ' ✓' : ''}`}
                    border={
                      selectedHotspotId === yesId
                        ? '#f59e0b'
                        : yesIsCorrect
                          ? 'rgba(39,174,96,0.95)'
                          : 'rgba(120,180,120,0.8)'
                    }
                    bg={
                      selectedHotspotId === yesId
                        ? 'rgba(245,158,11,0.25)'
                        : yesIsCorrect
                          ? 'rgba(39,174,96,0.18)'
                          : 'rgba(120,180,120,0.1)'
                    }
                    onSelect={() => setSelectedHotspotId(yesId)}
                    onChange={(z) => updateYesNoRow(row.id, { yesZone: z })}
                  />,
                  <ResizableZone
                    key={noId}
                    zone={row.noZone}
                    selected={selectedHotspotId === noId}
                    containerEl={stageRef.current}
                    label={`${row.id} · НЕТ${noIsCorrect ? ' ✓' : ''}`}
                    border={
                      selectedHotspotId === noId
                        ? '#f59e0b'
                        : noIsCorrect
                          ? 'rgba(39,174,96,0.95)'
                          : 'rgba(231,76,60,0.85)'
                    }
                    bg={
                      selectedHotspotId === noId
                        ? 'rgba(245,158,11,0.25)'
                        : noIsCorrect
                          ? 'rgba(39,174,96,0.18)'
                          : 'rgba(231,76,60,0.15)'
                    }
                    onSelect={() => setSelectedHotspotId(noId)}
                    onChange={(z) => updateYesNoRow(row.id, { noZone: z })}
                  />,
                ];
              })}
            {slide.type === 'yesNoGame' && (
              <ResizableZone
                zone={slide.checkButton.zone}
                selected={selectedHotspotId === '__check__'}
                containerEl={stageRef.current}
                label="check"
                border={selectedHotspotId === '__check__' ? '#f59e0b' : 'rgba(80,255,160,0.9)'}
                bg={
                  selectedHotspotId === '__check__'
                    ? 'rgba(245,158,11,0.25)'
                    : 'rgba(80,255,160,0.15)'
                }
                onSelect={() => setSelectedHotspotId('__check__')}
                onChange={updateYesNoCheckButton}
              />
            )}
            {slide.type === 'certificate' && slide.nameZone && (
              <ResizableZone
                zone={slide.nameZone}
                selected={selectedHotspotId === '__nameZone__'}
                containerEl={stageRef.current}
                label="имя"
                border={selectedHotspotId === '__nameZone__' ? '#f59e0b' : 'rgba(120,180,255,0.9)'}
                bg={
                  selectedHotspotId === '__nameZone__'
                    ? 'rgba(245,158,11,0.25)'
                    : 'rgba(120,180,255,0.18)'
                }
                onSelect={() => setSelectedHotspotId('__nameZone__')}
                onChange={updateCertificateNameZone}
              />
            )}
            {slide.type === 'mazeGame' &&
              (slide.wrongArrows ?? []).map((wa) => (
                <ResizableZone
                  key={wa.id}
                  zone={wa.zone}
                  selected={selectedHotspotId === wa.id}
                  containerEl={stageRef.current}
                  label={`wrong:${wa.id}`}
                  border={
                    selectedHotspotId === wa.id ? '#f59e0b' : 'rgba(231,76,60,0.95)'
                  }
                  bg={
                    selectedHotspotId === wa.id
                      ? 'rgba(245,158,11,0.25)'
                      : 'rgba(231,76,60,0.18)'
                  }
                  onSelect={() => setSelectedHotspotId(wa.id)}
                  onChange={(z) => updateMazeStep(wa.id, { zone: z }, 'wrong')}
                />
              ))}
            {drawing && (
              <div
                className="absolute pointer-events-none border-2 border-amber-400 bg-amber-400/20"
                style={{
                  left: `${drawing.x}%`,
                  top: `${drawing.y}%`,
                  width: `${drawing.w}%`,
                  height: `${drawing.h}%`,
                }}
              />
            )}
          </div>
        ) : (
          <PuzzleBuilder slide={slide} onUpdate={updateSlide} />
        )}
      </div>

      {/* Правая панель: свойства */}
      <div className="flex w-80 flex-col overflow-y-auto border-l border-neutral-800 bg-neutral-900">
        {isSelectGame && slide.type === 'selectGame' ? (
          <SelectGamePanel
            slide={slide}
            selectedId={selectedHotspotId}
            onUpdateOption={updateSelectGameOption}
            onDeleteOption={deleteSelectGameOption}
          />
        ) : isMazeGame && slide.type === 'mazeGame' ? (
          <MazeGamePanel
            slide={slide}
            selectedId={selectedHotspotId}
            drawKind={mazeDrawKind}
            onDrawKindChange={setMazeDrawKind}
            onUpdateStep={(id, ch, kind) => updateMazeStep(id, ch, kind)}
            onDeleteStep={deleteMazeStep}
            onMoveStep={moveMazeStep}
            onSelect={setSelectedHotspotId}
          />
        ) : isYesNoGame && slide.type === 'yesNoGame' ? (
          <YesNoGamePanel
            slide={slide}
            selectedId={selectedHotspotId}
            onSelect={setSelectedHotspotId}
            onUpdateRow={updateYesNoRow}
          />
        ) : isCertificate && slide.type === 'certificate' ? (
          <CertificatePanel
            slide={slide}
            selectedId={selectedHotspotId}
            onSelect={setSelectedHotspotId}
            onUpdateZone={updateCertificateNameZone}
            onUpdateField={updateCertificateField}
          />
        ) : mode === 'hotspots' ? (
          <>
            <HotspotPropsPanel
              slide={slide}
              hotspot={selectedHotspot}
              onUpdate={updateHotspot}
              onDelete={deleteHotspot}
            />
            <StatesPanel slide={slide} onUpdateSlide={updateSlide} />
          </>
        ) : (
          <div className="p-4 text-xs text-neutral-400">
            <p className="mb-2 font-bold">Puzzle builder</p>
            <p>
              Нарисуй рамки вокруг кусочков и слотов. Для кусочков укажи id (p1, p2…), для слотов — правильный piece id.
              Затем нажми «Собрать пазл» — скрипт вырежет кусочки и сгенерирует фон.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function SelectGamePanel({
  slide,
  selectedId,
  onUpdateOption,
  onDeleteOption,
}: {
  slide: SelectGameSlideType;
  selectedId: string | null;
  onUpdateOption: (
    id: string,
    changes: Partial<{ id: string; zone: Zone; correct: boolean; label: string }>,
  ) => void;
  onDeleteOption: (id: string) => void;
}) {
  const selectedOpt = slide.options.find((o) => o.id === selectedId) ?? null;

  return (
    <div className="space-y-4 p-4 text-sm">
      <div>
        <p className="font-bold text-neutral-100">Select-game «Найди картинку»</p>
        <p className="mt-1 text-xs text-neutral-400">
          Нарисуй прямоугольники вокруг вариантов. Отметь правильные галочкой.
          Зелёная рамка — правильный вариант, красная — неправильный, светло-зелёная — кнопка «Проверить».
        </p>
      </div>

      {selectedId === '__check__' && (
        <div className="rounded bg-neutral-800 p-3 text-xs">
          <p className="mb-2 font-bold text-neutral-100">Кнопка «Проверить»</p>
          <p className="text-neutral-400">
            Перемести и измени размер зоны, чтобы она совпадала с кнопкой на картинке.
          </p>
        </div>
      )}

      {selectedOpt && (
        <div className="space-y-3 rounded bg-neutral-800 p-3">
          <div className="flex items-center justify-between">
            <p className="font-bold">Вариант</p>
            <button
              onClick={() => onDeleteOption(selectedOpt.id)}
              className="rounded bg-red-600 px-2 py-1 text-xs hover:bg-red-500"
            >
              Удалить
            </button>
          </div>

          <Field label="id">
            <input
              className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
              value={selectedOpt.id}
              onChange={(e) => onUpdateOption(selectedOpt.id, { id: e.target.value })}
            />
          </Field>

          <Field label="Подпись (для отладки)">
            <input
              className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
              value={selectedOpt.label ?? ''}
              onChange={(e) => onUpdateOption(selectedOpt.id, { label: e.target.value })}
              placeholder="например, Подвал"
            />
          </Field>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={selectedOpt.correct}
              onChange={(e) => onUpdateOption(selectedOpt.id, { correct: e.target.checked })}
            />
            Это правильный вариант
          </label>

          <div className="grid grid-cols-4 gap-2">
            {(['x', 'y', 'w', 'h'] as const).map((k) => (
              <Field key={k} label={k}>
                <input
                  type="number"
                  step="0.1"
                  className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
                  value={selectedOpt.zone[k]}
                  onChange={(e) =>
                    onUpdateOption(selectedOpt.id, {
                      zone: { ...selectedOpt.zone, [k]: parseFloat(e.target.value) || 0 },
                    })
                  }
                />
              </Field>
            ))}
          </div>
        </div>
      )}

      {!selectedOpt && selectedId !== '__check__' && (
        <p className="text-xs text-neutral-500">
          Нарисуй прямоугольник на картинке, чтобы создать новый вариант. Или кликни на существующую зону, чтобы её отредактировать.
        </p>
      )}

      <div className="border-t border-neutral-800 pt-3">
        <p className="mb-2 text-xs font-bold text-neutral-300">Все варианты ({slide.options.length})</p>
        <div className="space-y-1">
          {slide.options.map((o) => (
            <div
              key={o.id}
              className={`flex items-center gap-2 rounded px-2 py-1 text-xs ${
                selectedId === o.id ? 'bg-amber-500 text-neutral-900' : 'bg-neutral-800'
              }`}
            >
              <span className="flex-1 truncate font-mono">{o.id}</span>
              {o.correct && <span className="text-emerald-400">✓</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] uppercase tracking-wide text-neutral-400">
        {label}
      </label>
      {children}
    </div>
  );
}

function YesNoGamePanel({
  slide,
  selectedId,
  onSelect,
  onUpdateRow,
}: {
  slide: YesNoGameSlideType;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onUpdateRow: (
    rowId: string,
    changes: Partial<{ id: string; label: string; correct: YesNoAnswer; yesZone: Zone; noZone: Zone }>,
  ) => void;
}) {
  // selectedId формата "rowId:yes" | "rowId:no" | "__check__"
  let selectedRowId: string | null = null;
  let selectedSide: YesNoAnswer | null = null;
  if (selectedId && selectedId !== '__check__') {
    const [rid, side] = selectedId.split(':');
    if (side === 'yes' || side === 'no') {
      selectedRowId = rid;
      selectedSide = side;
    }
  }
  const selectedRow = selectedRowId ? slide.rows.find((r) => r.id === selectedRowId) ?? null : null;

  return (
    <div className="space-y-4 p-4 text-sm">
      <div>
        <p className="font-bold text-neutral-100">Yes/No-game «ДА/НЕТ»</p>
        <p className="mt-1 text-xs text-neutral-400">
          Перетаскивай зелёные (ДА) и красные (НЕТ) рамки, чтобы они точно попадали в клетки таблицы.
          Зелёная сплошная — правильный ответ для строки. Светло-зелёная кнопка справа — «Проверить».
        </p>
      </div>

      {selectedId === '__check__' && (
        <div className="rounded bg-neutral-800 p-3 text-xs">
          <p className="mb-1 font-bold text-neutral-100">Кнопка «Проверить»</p>
          <p className="text-neutral-400">
            Двигай и меняй размер, чтобы зона совпала с овалом «ПРОВЕРИТЬ».
          </p>
        </div>
      )}

      {selectedRow && selectedSide && (
        <div className="space-y-3 rounded bg-neutral-800 p-3">
          <div className="flex items-center justify-between">
            <p className="font-bold">
              {selectedRow.label || selectedRow.id} · {selectedSide === 'yes' ? 'ДА' : 'НЕТ'}
            </p>
            <span
              className={`rounded px-2 py-0.5 text-[10px] ${
                selectedRow.correct === selectedSide
                  ? 'bg-emerald-500 text-neutral-900'
                  : 'bg-neutral-700 text-neutral-300'
              }`}
            >
              {selectedRow.correct === selectedSide ? 'правильный' : 'неправильный'}
            </span>
          </div>

          <Field label="id строки">
            <input
              className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
              value={selectedRow.id}
              onChange={(e) => onUpdateRow(selectedRow.id, { id: e.target.value })}
            />
          </Field>

          <Field label="Подпись">
            <input
              className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
              value={selectedRow.label ?? ''}
              onChange={(e) => onUpdateRow(selectedRow.id, { label: e.target.value })}
            />
          </Field>

          <Field label="Правильный ответ">
            <div className="flex gap-2">
              <button
                className={`flex-1 rounded px-2 py-1 text-xs ${
                  selectedRow.correct === 'yes'
                    ? 'bg-emerald-500 font-semibold text-neutral-900'
                    : 'bg-neutral-700 text-neutral-200 hover:bg-neutral-600'
                }`}
                onClick={() => onUpdateRow(selectedRow.id, { correct: 'yes' })}
              >
                ДА
              </button>
              <button
                className={`flex-1 rounded px-2 py-1 text-xs ${
                  selectedRow.correct === 'no'
                    ? 'bg-emerald-500 font-semibold text-neutral-900'
                    : 'bg-neutral-700 text-neutral-200 hover:bg-neutral-600'
                }`}
                onClick={() => onUpdateRow(selectedRow.id, { correct: 'no' })}
              >
                НЕТ
              </button>
            </div>
          </Field>

          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wide text-neutral-400">
              Зона {selectedSide === 'yes' ? 'ДА' : 'НЕТ'}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {(['x', 'y', 'w', 'h'] as const).map((k) => {
                const zoneKey = selectedSide === 'yes' ? 'yesZone' : 'noZone';
                const zone = selectedSide === 'yes' ? selectedRow.yesZone : selectedRow.noZone;
                return (
                  <Field key={k} label={k}>
                    <input
                      type="number"
                      step="0.1"
                      className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
                      value={zone[k]}
                      onChange={(e) =>
                        onUpdateRow(selectedRow.id, {
                          [zoneKey]: { ...zone, [k]: parseFloat(e.target.value) || 0 },
                        } as Partial<{ yesZone: Zone; noZone: Zone }>)
                      }
                    />
                  </Field>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {!selectedRow && selectedId !== '__check__' && (
        <p className="text-xs text-neutral-500">
          Кликни по любой зоне на картинке, чтобы её выделить и отредактировать.
        </p>
      )}

      <div className="border-t border-neutral-800 pt-3">
        <p className="mb-2 text-xs font-bold text-neutral-300">Строки ({slide.rows.length})</p>
        <div className="space-y-1">
          {slide.rows.map((r) => (
            <div key={r.id} className="flex items-center gap-1">
              <button
                onClick={() => onSelect(`${r.id}:yes`)}
                className={`flex-1 truncate rounded px-2 py-1 text-left text-xs ${
                  selectedId === `${r.id}:yes` ? 'bg-amber-500 text-neutral-900' : 'bg-neutral-800 hover:bg-neutral-700'
                }`}
              >
                <span className="font-mono">{r.label || r.id}</span>
              </button>
              <button
                onClick={() => onSelect(`${r.id}:yes`)}
                className={`rounded px-2 py-1 text-xs ${
                  r.correct === 'yes' ? 'bg-emerald-500 text-neutral-900' : 'bg-neutral-700 text-neutral-300'
                }`}
                title="Зона ДА"
              >
                ДА
              </button>
              <button
                onClick={() => onSelect(`${r.id}:no`)}
                className={`rounded px-2 py-1 text-xs ${
                  r.correct === 'no' ? 'bg-emerald-500 text-neutral-900' : 'bg-neutral-700 text-neutral-300'
                }`}
                title="Зона НЕТ"
              >
                НЕТ
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-neutral-800 pt-3">
        <button
          onClick={() => onSelect('__check__')}
          className={`w-full rounded px-2 py-1 text-xs ${
            selectedId === '__check__' ? 'bg-amber-500 text-neutral-900' : 'bg-neutral-800 hover:bg-neutral-700'
          }`}
        >
          Кнопка «Проверить»
        </button>
      </div>
    </div>
  );
}

function MazeGamePanel({
  slide,
  selectedId,
  drawKind,
  onDrawKindChange,
  onUpdateStep,
  onDeleteStep,
  onMoveStep,
  onSelect,
}: {
  slide: MazeGameSlideType;
  selectedId: string | null;
  drawKind: 'step' | 'wrong';
  onDrawKindChange: (k: 'step' | 'wrong') => void;
  onUpdateStep: (
    id: string,
    ch: Partial<{ id: string; zone: Zone; label: string }>,
    kind: 'step' | 'wrong',
  ) => void;
  onDeleteStep: (id: string, kind: 'step' | 'wrong') => void;
  onMoveStep: (id: string, dir: -1 | 1) => void;
  onSelect: (id: string) => void;
}) {
  const selectedStep = slide.steps.find((x) => x.id === selectedId);
  const selectedWrong = (slide.wrongArrows ?? []).find((x) => x.id === selectedId);
  const sel = selectedStep ? { item: selectedStep, kind: 'step' as const } : selectedWrong ? { item: selectedWrong, kind: 'wrong' as const } : null;
  const selectedIndex = selectedStep ? slide.steps.findIndex((x) => x.id === selectedStep.id) : -1;

  return (
    <div className="space-y-4 p-4 text-sm">
      <div>
        <p className="font-bold text-neutral-100">Maze-game «Лабиринт»</p>
        <p className="mt-1 text-xs text-neutral-400">
          Зелёные рамки — шаги правильного пути (в порядке сверху вниз). Красные — ложные
          стрелки. Клик по ложной или по шагу не по очереди → игра сбросится.
        </p>
      </div>

      <div className="flex gap-1 rounded bg-neutral-800 p-1">
        <button
          className={`flex-1 rounded px-2 py-1 text-xs ${drawKind === 'step' ? 'bg-emerald-500 text-neutral-900 font-semibold' : 'text-neutral-200 hover:bg-neutral-700'}`}
          onClick={() => onDrawKindChange('step')}
        >
          Правильная стрелка
        </button>
        <button
          className={`flex-1 rounded px-2 py-1 text-xs ${drawKind === 'wrong' ? 'bg-red-500 text-white font-semibold' : 'text-neutral-200 hover:bg-neutral-700'}`}
          onClick={() => onDrawKindChange('wrong')}
        >
          Ложная
        </button>
      </div>
      <p className="text-[11px] text-neutral-500">
        Рисуй прямоугольник на картинке — создастся зона выбранного типа.
      </p>

      {sel && (
        <div className="space-y-3 rounded bg-neutral-800 p-3">
          <div className="flex items-center justify-between">
            <p className="font-bold">
              {sel.kind === 'step' ? `Шаг ${selectedIndex + 1}` : 'Ложная стрелка'}
            </p>
            <button
              onClick={() => onDeleteStep(sel.item.id, sel.kind)}
              className="rounded bg-red-600 px-2 py-1 text-xs hover:bg-red-500"
            >
              Удалить
            </button>
          </div>

          <Field label="id">
            <input
              className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
              value={sel.item.id}
              onChange={(e) => onUpdateStep(sel.item.id, { id: e.target.value }, sel.kind)}
            />
          </Field>

          {sel.kind === 'step' && (
            <div className="flex gap-2">
              <button
                disabled={selectedIndex <= 0}
                onClick={() => onMoveStep(sel.item.id, -1)}
                className="flex-1 rounded bg-neutral-700 px-2 py-1 text-xs hover:bg-neutral-600 disabled:opacity-40"
              >
                ↑ Раньше
              </button>
              <button
                disabled={selectedIndex >= slide.steps.length - 1}
                onClick={() => onMoveStep(sel.item.id, 1)}
                className="flex-1 rounded bg-neutral-700 px-2 py-1 text-xs hover:bg-neutral-600 disabled:opacity-40"
              >
                ↓ Позже
              </button>
            </div>
          )}

          <div className="grid grid-cols-4 gap-2">
            {(['x', 'y', 'w', 'h'] as const).map((k) => (
              <Field key={k} label={k}>
                <input
                  type="number"
                  step="0.1"
                  className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
                  value={sel.item.zone[k]}
                  onChange={(e) =>
                    onUpdateStep(
                      sel.item.id,
                      {
                        zone: { ...sel.item.zone, [k]: parseFloat(e.target.value) || 0 },
                      },
                      sel.kind,
                    )
                  }
                />
              </Field>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-neutral-800 pt-3">
        <p className="mb-2 text-xs font-bold text-neutral-300">
          Правильный путь ({slide.steps.length})
        </p>
        <div className="space-y-1">
          {slide.steps.map((s, i) => (
            <button
              key={s.id}
              onClick={() => onSelect(s.id)}
              className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs ${
                selectedId === s.id ? 'bg-amber-500 text-neutral-900' : 'bg-neutral-800 hover:bg-neutral-700'
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-neutral-900">
                {i + 1}
              </span>
              <span className="flex-1 truncate font-mono">{s.id}</span>
            </button>
          ))}
          {slide.steps.length === 0 && (
            <p className="text-[11px] text-neutral-500">Нет зон. Нарисуй первую стрелку.</p>
          )}
        </div>
      </div>

      <div className="border-t border-neutral-800 pt-3">
        <p className="mb-2 text-xs font-bold text-neutral-300">
          Ложные стрелки ({(slide.wrongArrows ?? []).length})
        </p>
        <div className="space-y-1">
          {(slide.wrongArrows ?? []).map((w) => (
            <button
              key={w.id}
              onClick={() => onSelect(w.id)}
              className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs ${
                selectedId === w.id ? 'bg-amber-500 text-neutral-900' : 'bg-neutral-800 hover:bg-neutral-700'
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                ×
              </span>
              <span className="flex-1 truncate font-mono">{w.id}</span>
            </button>
          ))}
          {(slide.wrongArrows ?? []).length === 0 && (
            <p className="text-[11px] text-neutral-500">Нет ложных стрелок.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function CertificatePanel({
  slide,
  selectedId,
  onSelect,
  onUpdateZone,
  onUpdateField,
}: {
  slide: CertificateSlideType;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUpdateZone: (zone: Zone) => void;
  onUpdateField: (
    changes: Partial<{ image: string; nameColor: string; nameZone: Zone | undefined }>,
  ) => void;
}) {
  const zone = slide.nameZone;
  const isSelected = selectedId === '__nameZone__';

  return (
    <div className="space-y-4 p-4 text-sm">
      <div>
        <p className="font-bold text-neutral-100">Сертификат</p>
        <p className="mt-1 text-xs text-neutral-400">
          Картинка-фон лежит в <code>public/images/</code>. Нарисуй прямоугольник на картинке —
          в этой зоне будет отображаться имя ученика.
        </p>
      </div>

      <Field label="Файл-фон (имя файла)">
        <input
          className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
          value={slide.image ?? ''}
          onChange={(e) => onUpdateField({ image: e.target.value })}
          placeholder="Сертификат.png"
        />
      </Field>

      <Field label="Цвет имени">
        <div className="flex items-center gap-2">
          <input
            type="color"
            className="h-8 w-12 rounded bg-neutral-900"
            value={slide.nameColor ?? '#3c1e0a'}
            onChange={(e) => onUpdateField({ nameColor: e.target.value })}
          />
          <input
            className="flex-1 rounded bg-neutral-900 px-2 py-1 text-xs"
            value={slide.nameColor ?? '#3c1e0a'}
            onChange={(e) => onUpdateField({ nameColor: e.target.value })}
          />
        </div>
      </Field>

      <div className="border-t border-neutral-800 pt-3">
        {zone ? (
          <div className={`space-y-3 rounded p-3 ${isSelected ? 'bg-amber-500/10 ring-1 ring-amber-500' : 'bg-neutral-800'}`}>
            <div className="flex items-center justify-between">
              <button
                onClick={() => onSelect('__nameZone__')}
                className="text-left text-xs font-bold text-neutral-100"
              >
                Зона имени
              </button>
              <button
                onClick={() => {
                  onUpdateField({ nameZone: undefined });
                  onSelect(null);
                }}
                className="rounded bg-red-600 px-2 py-1 text-xs hover:bg-red-500"
              >
                Удалить
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {(['x', 'y', 'w', 'h'] as const).map((k) => (
                <Field key={k} label={k}>
                  <input
                    type="number"
                    step="0.1"
                    className="w-full rounded bg-neutral-900 px-2 py-1 text-xs"
                    value={zone[k]}
                    onChange={(e) =>
                      onUpdateZone({ ...zone, [k]: parseFloat(e.target.value) || 0 })
                    }
                  />
                </Field>
              ))}
            </div>

            <p className="text-[11px] text-neutral-400">
              Перетаскивай рамку на картинке или меняй размер за углы.
              Имя автоматически впишется по высоте зоны.
            </p>
          </div>
        ) : (
          <p className="text-xs text-neutral-500">
            Нарисуй прямоугольник на картинке, чтобы задать зону для имени.
          </p>
        )}
      </div>
    </div>
  );
}
