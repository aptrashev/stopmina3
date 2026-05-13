import type { Gender } from '../types/slides';

type Pair = { m: string; f: string };

const ENDINGS: Pair[] = [
  { m: 'ский', f: 'ская' },
  { m: 'цкий', f: 'цкая' },
  { m: 'ской', f: 'ская' },
  { m: 'цкой', f: 'цкая' },
  { m: 'ова', f: 'ова' },
  { m: 'ева', f: 'ева' },
  { m: 'ёва', f: 'ёва' },
  { m: 'ина', f: 'ина' },
  { m: 'ына', f: 'ына' },
  { m: 'ов', f: 'ова' },
  { m: 'ев', f: 'ева' },
  { m: 'ёв', f: 'ёва' },
  { m: 'ин', f: 'ина' },
  { m: 'ын', f: 'ына' },
  { m: 'ой', f: 'ая' },
  { m: 'ый', f: 'ая' },
];

const NON_DECLINABLE_ENDINGS = ['о', 'е', 'и', 'у', 'ы', 'э', 'ю', 'ко', 'енко', 'их', 'ых'];

function isNonDeclinable(lower: string): boolean {
  return NON_DECLINABLE_ENDINGS.some((end) => lower.endsWith(end));
}

function applyCase(template: string, sample: string): string {
  if (!sample) return template;
  if (sample === sample.toUpperCase()) return template.toUpperCase();
  return template;
}

export function declineLastName(lastName: string, gender: Gender | ''): string {
  const trimmed = lastName.trim();
  if (!trimmed || !gender) return trimmed;

  const lower = trimmed.toLowerCase();
  if (isNonDeclinable(lower)) return trimmed;

  for (const pair of ENDINGS) {
    if (gender === 'F' && lower.endsWith(pair.m) && !lower.endsWith(pair.f)) {
      const original = trimmed.slice(trimmed.length - pair.m.length);
      const stem = trimmed.slice(0, trimmed.length - pair.m.length);
      return stem + applyCase(pair.f, original);
    }
    if (gender === 'M' && lower.endsWith(pair.f) && pair.m !== pair.f) {
      const original = trimmed.slice(trimmed.length - pair.f.length);
      const stem = trimmed.slice(0, trimmed.length - pair.f.length);
      return stem + applyCase(pair.m, original);
    }
  }

  return trimmed;
}
