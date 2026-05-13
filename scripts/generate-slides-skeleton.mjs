#!/usr/bin/env node
/**
 * Сканирует public/images/, группирует файлы по паттернам имён,
 * генерирует начальный src/data/slides.json.
 *
 * Паттерны:
 *  - NNN.png            -> standalone
 *  - NNN_1..K.png       -> composite (одно из состояний = _1)
 *  - NNN.png + NNN_1..K -> composite (NNN.png становится базовой картинкой первого состояния)
 *  - 15_1.png / 15_2.png (без базы) -> помечается как "возможно puzzle" (тип standalone + hint)
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');
const OUTPUT = path.join(ROOT, 'src', 'data', 'slides.json');

const CERT_FILE_RE = /^(сертификат|certificate|cert)\.png$/i;
const SLIDE_RE = /^(\d{1,3})(?:_(\d+))?(?:[ _].*)?\.png$/i;

function parseName(filename) {
  if (CERT_FILE_RE.test(filename)) {
    return { kind: 'certificate', baseKey: '__cert__', file: filename };
  }
  const m = filename.match(SLIDE_RE);
  if (!m) return null;
  const base = m[1];
  const stateIdx = m[2] ? parseInt(m[2], 10) : null;
  const baseKey = String(parseInt(base, 10));
  return { kind: 'slide', baseKey, base, stateIdx, file: filename };
}

async function main() {
  let files;
  try {
    files = await fs.readdir(IMAGES_DIR);
  } catch (e) {
    console.error(`Не могу прочитать ${IMAGES_DIR}:`, e.message);
    process.exit(1);
  }

  const groups = new Map();
  let certFile = null;

  for (const f of files) {
    if (!f.toLowerCase().endsWith('.png')) continue;
    // Пропускаем файлы с "без текста" и подобные служебные варианты (оставляем только основной файл)
    if (/без текста/i.test(f)) continue;

    const parsed = parseName(f);
    if (!parsed) {
      console.warn(`[scaffold] Пропускаю файл с неизвестным именем: ${f}`);
      continue;
    }
    if (parsed.kind === 'certificate') {
      certFile = f;
      continue;
    }
    const key = parsed.baseKey;
    if (!groups.has(key)) {
      groups.set(key, { base: parsed.base, key, files: [] });
    }
    groups.get(key).files.push(parsed);
  }

  // сортируем группы по числовому ключу
  const sortedKeys = [...groups.keys()]
    .map((k) => parseInt(k, 10))
    .sort((a, b) => a - b);

  const slides = [];
  let order = 1;

  for (const numKey of sortedKeys) {
    const key = String(numKey);
    const group = groups.get(key);
    const baseFile = group.files.find((f) => f.stateIdx === null);
    const stateFiles = group.files
      .filter((f) => f.stateIdx !== null)
      .sort((a, b) => a.stateIdx - b.stateIdx);

    const slideId = key.padStart(3, '0');
    const common = {
      id: slideId,
      order,
      _sourceBase: group.base,
    };

    if (stateFiles.length === 0) {
      // просто NNN.png
      slides.push({
        ...common,
        type: 'standalone',
        image: baseFile.file,
        hotspots: [],
        gating: { type: 'none' },
      });
    } else if (stateFiles.length === 1 && !baseFile) {
      // Только NNN_1.png без базы и без других состояний — standalone
      slides.push({
        ...common,
        type: 'standalone',
        image: stateFiles[0].file,
        hotspots: [],
        gating: { type: 'none' },
      });
    } else {
      // Composite: несколько состояний
      const states = [];
      if (baseFile) {
        states.push({ id: 'initial', image: baseFile.file, hotspots: [] });
      }
      for (const s of stateFiles) {
        states.push({
          id: baseFile ? `state-${s.stateIdx}` : s.stateIdx === 1 ? 'initial' : `state-${s.stateIdx}`,
          image: s.file,
          hotspots: [],
        });
      }
      // Особый случай: NNN_1, NNN_2 без базы -> возможно, это варианты puzzle
      const puzzleSuspect = !baseFile && stateFiles.length >= 2 && stateFiles.length <= 3;
      slides.push({
        ...common,
        type: 'composite',
        states,
        initialState: states[0].id,
        hotspots: [],
        gating: { type: 'none' },
        ...(puzzleSuspect
          ? { _hint: 'Возможно puzzle — проверь вручную (несколько картинок без базовой)' }
          : {}),
      });
    }
    order += 1;
  }

  // Сертификат — последним
  if (certFile) {
    slides.push({
      id: 'certificate',
      order,
      type: 'certificate',
      _sourceBase: certFile,
    });
  }

  const doc = {
    meta: {
      title: 'Обучающий курс по безопасности',
      totalSlides: slides.length,
      version: 1,
    },
    slides,
  };

  await fs.mkdir(path.dirname(OUTPUT), { recursive: true });
  await fs.writeFile(OUTPUT, JSON.stringify(doc, null, 2), 'utf8');

  console.log(`[scaffold] Записано ${slides.length} слайдов в ${path.relative(ROOT, OUTPUT)}`);
  console.log('[scaffold] Распределение по типам:');
  const counts = slides.reduce((acc, s) => {
    acc[s.type] = (acc[s.type] ?? 0) + 1;
    return acc;
  }, {});
  for (const [k, v] of Object.entries(counts)) console.log(`  ${k}: ${v}`);

  const hints = slides.filter((s) => s._hint);
  if (hints.length) {
    console.log(`[scaffold] Внимание, ${hints.length} слайдов требуют ручной проверки:`);
    for (const h of hints) console.log(`  ${h.id}: ${h._hint}`);
  }
}

main().catch((e) => {
  console.error('[scaffold] Ошибка:', e);
  process.exit(1);
});
