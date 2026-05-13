#!/usr/bin/env node
/**
 * Авто-нарезка пазлов.
 *
 * Ищет в slides.json слайды с type === 'puzzle' И со свойством
 * `_source` (путь к исходной картинке пазла).
 *
 * Для каждого такого слайда:
 *  1. Читает исходник.
 *  2. Экспортирует каждый кусочек (pieces[*].startPosition) как отдельный
 *     прозрачный PNG — public/images/<slideId>_piece_<n>.png.
 *  3. Генерирует фон <slideId>_bg.png: исходник с закрашенными областями
 *     кусочков (средний цвет из 4-х углов области — имитация фона).
 *  4. Обновляет slides.json: image кусочков и background → на
 *     сгенерированные файлы.
 *
 * Скрипт идемпотентен: перезаписывает ассеты и корректно обновляет JSON.
 *
 * Использование:
 *   npm run build-puzzles
 *
 * Координаты в startPosition и zone — в процентах от размера исходника.
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');
const SLIDES_JSON = path.join(ROOT, 'src', 'data', 'slides.json');

function pctToPx(pct, total) {
  return Math.round((pct / 100) * total);
}

async function sampleAverageColor(img, x, y, w, h) {
  const metadata = await img.metadata();
  const safeX = Math.max(0, Math.min(x, metadata.width - 1));
  const safeY = Math.max(0, Math.min(y, metadata.height - 1));
  const safeW = Math.max(1, Math.min(w, metadata.width - safeX));
  const safeH = Math.max(1, Math.min(h, metadata.height - safeY));
  const raw = await img
    .clone()
    .extract({ left: safeX, top: safeY, width: safeW, height: safeH })
    .removeAlpha()
    .stats();
  const [r, g, b] = raw.channels.map((c) => Math.round(c.mean));
  return { r, g, b };
}

async function buildPuzzleAssets(slide, doc) {
  const sourceRel = slide._source;
  if (!sourceRel) {
    console.warn(`[puzzle] Слайд ${slide.id}: не указан _source — пропускаю.`);
    return false;
  }
  const sourcePath = path.join(IMAGES_DIR, sourceRel);
  try {
    await fs.access(sourcePath);
  } catch {
    console.warn(`[puzzle] Слайд ${slide.id}: исходник ${sourceRel} не найден.`);
    return false;
  }

  const srcImg = sharp(sourcePath);
  const meta = await srcImg.metadata();
  const W = meta.width;
  const H = meta.height;

  // 1) Вырезаем кусочки
  for (let i = 0; i < slide.pieces.length; i++) {
    const p = slide.pieces[i];
    const x = pctToPx(p.startPosition.x, W);
    const y = pctToPx(p.startPosition.y, H);
    const w = pctToPx(p.startPosition.w, W);
    const h = pctToPx(p.startPosition.h, H);
    const outName = `${slide.id}_piece_${i + 1}.png`;
    const outPath = path.join(IMAGES_DIR, outName);
    await sharp(sourcePath)
      .extract({
        left: Math.max(0, x),
        top: Math.max(0, y),
        width: Math.min(w, W - x),
        height: Math.min(h, H - y),
      })
      .png()
      .toFile(outPath);
    p.image = outName;
    console.log(`[puzzle] ${slide.id}: вырезан ${outName}`);
  }

  // 2) Генерируем фон: заливаем области кусочков средним цветом окружения
  const bgName = `${slide.id}_bg.png`;
  const bgPath = path.join(IMAGES_DIR, bgName);

  const overlays = [];
  for (const p of slide.pieces) {
    const x = pctToPx(p.startPosition.x, W);
    const y = pctToPx(p.startPosition.y, H);
    const w = pctToPx(p.startPosition.w, W);
    const h = pctToPx(p.startPosition.h, H);
    // Сэмплируем полосу сразу под/над кусочком шириной кусочка и высотой h/3 -- как фон
    const probeY = Math.max(0, y + h + 2);
    let color;
    if (probeY + Math.max(4, Math.round(h / 4)) < H) {
      color = await sampleAverageColor(sharp(sourcePath), x, probeY, w, Math.max(4, Math.round(h / 4)));
    } else {
      // Иначе сэмплируем над
      const probeY2 = Math.max(0, y - Math.max(4, Math.round(h / 4)) - 2);
      color = await sampleAverageColor(sharp(sourcePath), x, probeY2, w, Math.max(4, Math.round(h / 4)));
    }
    const fill = Buffer.from(
      `<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="rgb(${color.r},${color.g},${color.b})"/></svg>`,
    );
    overlays.push({ input: fill, left: Math.max(0, x), top: Math.max(0, y) });
  }

  await sharp(sourcePath).composite(overlays).png().toFile(bgPath);
  slide.background = bgName;
  console.log(`[puzzle] ${slide.id}: сгенерирован фон ${bgName}`);

  return true;
}

async function main() {
  const raw = await fs.readFile(SLIDES_JSON, 'utf8');
  const doc = JSON.parse(raw);

  const puzzles = doc.slides.filter((s) => s.type === 'puzzle');
  if (puzzles.length === 0) {
    console.log('[puzzle] В slides.json нет слайдов типа puzzle. Нечего делать.');
    return;
  }

  let changed = 0;
  for (const slide of puzzles) {
    if (!slide.pieces?.length || !slide.slots?.length) {
      console.warn(`[puzzle] Слайд ${slide.id}: нет pieces/slots — пропускаю.`);
      continue;
    }
    const ok = await buildPuzzleAssets(slide, doc);
    if (ok) changed += 1;
  }

  await fs.writeFile(SLIDES_JSON, JSON.stringify(doc, null, 2), 'utf8');
  console.log(`[puzzle] Готово. Обработано ${changed} пазлов.`);
}

main().catch((e) => {
  console.error('[puzzle] Ошибка:', e);
  process.exit(1);
});
