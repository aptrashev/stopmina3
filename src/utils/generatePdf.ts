import jsPDF from 'jspdf';
import { transliterate } from './transliterate';
import type { Zone } from '../types/slides';

const FONT_TTF_URL = '/fonts/Roboto-Regular.ttf';
const FONT_TTF_BOLD_URL = '/fonts/Roboto-Bold.ttf';

let cachedRegular: string | null = null;
let cachedBold: string | null = null;

async function fetchBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Не удалось загрузить шрифт ${url}: ${res.status}`);
  const buf = await res.arrayBuffer();
  let binary = '';
  const bytes = new Uint8Array(buf);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(binary);
}

async function ensureFonts(): Promise<{ regular: string; bold: string }> {
  if (cachedRegular && cachedBold) return { regular: cachedRegular, bold: cachedBold };
  const [regular, bold] = await Promise.all([
    fetchBase64(FONT_TTF_URL),
    fetchBase64(FONT_TTF_BOLD_URL),
  ]);
  cachedRegular = regular;
  cachedBold = bold;
  return { regular, bold };
}

async function fetchImageDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Не удалось загрузить картинку ${url}: ${res.status}`);
  const blob = await res.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

interface Options {
  firstName: string;
  lastName: string;
  date?: Date;
  image?: string;
  nameZone?: Zone;
  nameColor?: string;
}

export async function generateCertificatePdf({
  firstName,
  lastName,
  image,
  nameZone,
  nameColor,
}: Options) {
  const fonts = await ensureFonts();

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.addFileToVFS('Roboto-Regular.ttf', fonts.regular);
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
  doc.addFileToVFS('Roboto-Bold.ttf', fonts.bold);
  doc.addFont('Roboto-Bold.ttf', 'Roboto', 'bold');
  doc.setFont('Roboto', 'bold');

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  if (image) {
    try {
      const dataUrl = await fetchImageDataUrl(`/images/${image}`);
      doc.addImage(dataUrl, 'PNG', 0, 0, pageW, pageH);
    } catch (e) {
      console.error('Не удалось вставить фоновую картинку сертификата', e);
      doc.setFillColor(253, 249, 240);
      doc.rect(0, 0, pageW, pageH, 'F');
    }
  } else {
    doc.setFillColor(253, 249, 240);
    doc.rect(0, 0, pageW, pageH, 'F');
  }

  const fullName = `${firstName} ${lastName}`.trim() || 'Ученик';
  const zone = nameZone ?? { x: 45, y: 75, w: 40, h: 8 };
  const zoneX = (zone.x / 100) * pageW;
  const zoneY = (zone.y / 100) * pageH;
  const zoneW = (zone.w / 100) * pageW;
  const zoneH = (zone.h / 100) * pageH;

  const color = parseHexColor(nameColor ?? '#3c1e0a');
  doc.setTextColor(color.r, color.g, color.b);

  const fontSizePt = fitFontSize(doc, fullName, zoneW, zoneH);
  doc.setFontSize(fontSizePt);
  doc.text(fullName, zoneX + zoneW / 2, zoneY + zoneH / 2, {
    align: 'center',
    baseline: 'middle',
  });

  const slug = transliterate(`${firstName}-${lastName}`) || 'student';
  doc.save(`sertifikat-${slug}.pdf`);
}

function fitFontSize(doc: jsPDF, text: string, maxWidthMm: number, maxHeightMm: number): number {
  const maxWidthPt = maxWidthMm * 2.83465;
  const heightCapPt = maxHeightMm * 2.83465 * 0.85;
  let size = Math.min(heightCapPt, 60);
  doc.setFontSize(size);
  let widthPt = doc.getStringUnitWidth(text) * size;
  if (widthPt > maxWidthPt && widthPt > 0) {
    size = size * (maxWidthPt / widthPt);
  }
  return Math.max(6, size);
}

function parseHexColor(hex: string): { r: number; g: number; b: number } {
  const m = hex.replace('#', '');
  const v = m.length === 3
    ? m.split('').map((c) => c + c).join('')
    : m;
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return {
    r: isNaN(r) ? 60 : r,
    g: isNaN(g) ? 30 : g,
    b: isNaN(b) ? 10 : b,
  };
}
