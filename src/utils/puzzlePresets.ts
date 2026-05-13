/**
 * Программная отрисовка целевых картинок для пазла на canvas
 * и нарезка на равные кусочки.
 */

type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

async function renderPreset(
  draw: DrawFn,
  cols: number,
  rows: number,
  pieceSize: number,
): Promise<string[]> {
  const fullW = cols * pieceSize;
  const fullH = rows * pieceSize;

  const full = document.createElement('canvas');
  full.width = fullW;
  full.height = fullH;
  const ctx = full.getContext('2d');
  if (!ctx) return [];

  draw(ctx, fullW, fullH);

  const pieces: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = document.createElement('canvas');
      p.width = pieceSize;
      p.height = pieceSize;
      const pctx = p.getContext('2d');
      if (!pctx) continue;
      pctx.drawImage(
        full,
        c * pieceSize,
        r * pieceSize,
        pieceSize,
        pieceSize,
        0,
        0,
        pieceSize,
        pieceSize,
      );
      pieces.push(p.toDataURL('image/png'));
    }
  }
  return pieces;
}

export async function renderMinesWarningPieces(
  cols: number,
  rows: number,
  pieceSize: number,
): Promise<string[]> {
  return renderPreset(drawMinesWarning, cols, rows, pieceSize);
}

export async function renderBplaWarningPieces(
  cols: number,
  rows: number,
  pieceSize: number,
): Promise<string[]> {
  return renderPreset(drawBplaWarning, cols, rows, pieceSize);
}

const MINES_RED = '#E60012';

function drawMinesWarning(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // сплошной красный фон, без рамки
  ctx.fillStyle = MINES_RED;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';

  // "ОСТОРОЖНО" — белый, жирный, сверху
  ctx.font = `900 ${Math.round(w * 0.18)}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('ОСТОРОЖНО', w / 2, h * 0.16);

  // "МИНЫ" — белый, жирный, под "ОСТОРОЖНО"
  ctx.font = `900 ${Math.round(w * 0.22)}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('МИНЫ', w / 2, h * 0.33);

  // Череп с перекрещенными костями, снизу по центру
  drawSkullAndCrossbones(ctx, w / 2, h * 0.7, w * 0.4);
}

function drawSkullAndCrossbones(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
) {
  ctx.save();
  ctx.translate(cx, cy);

  const boneThickness = size * 0.18;

  // Перекрещенные кости (за черепом)
  drawBone(ctx, -size * 1.05, -size * 0.05, size * 1.05, size * 0.65, boneThickness);
  drawBone(ctx, size * 1.05, -size * 0.05, -size * 1.05, size * 0.65, boneThickness);

  // Верхняя часть черепа
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.25, size * 0.62, size * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Нижняя челюсть (трапеция со скруглённым низом)
  ctx.beginPath();
  ctx.moveTo(-size * 0.5, size * 0.05);
  ctx.lineTo(size * 0.5, size * 0.05);
  ctx.lineTo(size * 0.42, size * 0.5);
  ctx.quadraticCurveTo(0, size * 0.62, -size * 0.42, size * 0.5);
  ctx.closePath();
  ctx.fill();

  // Глазницы (красные)
  ctx.fillStyle = MINES_RED;
  ctx.beginPath();
  ctx.ellipse(-size * 0.22, -size * 0.3, size * 0.14, size * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(size * 0.22, -size * 0.3, size * 0.14, size * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Нос (треугольник, красный)
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.08);
  ctx.lineTo(-size * 0.1, size * 0.06);
  ctx.lineTo(size * 0.1, size * 0.06);
  ctx.closePath();
  ctx.fill();

  // Зубы — красные линии на белой челюсти
  ctx.strokeStyle = MINES_RED;
  ctx.lineWidth = size * 0.04;
  ctx.lineCap = 'butt';

  const teethTop = size * 0.18;
  const teethBottom = size * 0.5;

  // Горизонтальная линия — верх зубов
  ctx.beginPath();
  ctx.moveTo(-size * 0.45, teethTop);
  ctx.lineTo(size * 0.45, teethTop);
  ctx.stroke();

  // Вертикальные линии между зубами
  for (let i = -3; i <= 3; i++) {
    const x = i * size * 0.13;
    ctx.beginPath();
    ctx.moveTo(x, teethTop);
    ctx.lineTo(x * 0.86, teethBottom);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBone(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
) {
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineWidth = thickness;

  // Тело кости
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // На концах — двойные «костяшки»
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  const r = thickness * 0.55;
  const off = thickness * 0.5;

  for (const [x, y] of [
    [x1, y1],
    [x2, y2],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x + px * off, y + py * off, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - px * off, y - py * off, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBplaWarning(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // жёлтый фон
  ctx.fillStyle = '#f7c91a';
  ctx.fillRect(0, 0, w, h);

  // чёрный жирный текст, 3 строки
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const font = (size: number) => `900 ${Math.round(size)}px "Segoe UI", Arial, sans-serif`;

  // "ПРОЕЗД ЗАКРЫТ!" — верх
  ctx.font = font(w * 0.1);
  ctx.fillText('ПРОЕЗД ЗАКРЫТ!', w / 2, h * 0.2);

  // "ОПАСНОСТЬ" — середина
  ctx.font = font(w * 0.11);
  ctx.fillText('ОПАСНОСТЬ', w / 2, h * 0.5);

  // "БПЛА" — низ, самое крупное
  ctx.font = font(w * 0.19);
  ctx.fillText('БПЛА', w / 2, h * 0.8);
}
