const MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e',
  ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u',
  ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  // укр/бел доп.
  і: 'i', ї: 'yi', є: 'ye', ґ: 'g',
};

export function transliterate(input: string): string {
  if (!input) return '';
  return [...input.toLowerCase()]
    .map((ch) => {
      if (MAP[ch] !== undefined) return MAP[ch];
      if (/[a-z0-9\- ]/.test(ch)) return ch;
      return '';
    })
    .join('')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
