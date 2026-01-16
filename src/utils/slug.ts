/**
 * Magyar ékezetes karakterek cseréje
 */
const hungarianCharMap: Record<string, string> = {
  'á': 'a', 'Á': 'a',
  'é': 'e', 'É': 'e',
  'í': 'i', 'Í': 'i',
  'ó': 'o', 'Ó': 'o',
  'ö': 'o', 'Ö': 'o',
  'ő': 'o', 'Ő': 'o',
  'ú': 'u', 'Ú': 'u',
  'ü': 'u', 'Ü': 'u',
  'ű': 'u', 'Ű': 'u',
};

/**
 * URL-barát slug generálása a megadott szövegből
 *
 * @param text - A szöveg, amiből slug-ot generálunk
 * @returns URL-barát slug
 */
export function generateSlug(text: string): string {
  if (!text) return '';

  let slug = text.toLowerCase();

  // Magyar ékezetes karakterek cseréje
  for (const [char, replacement] of Object.entries(hungarianCharMap)) {
    slug = slug.replace(new RegExp(char, 'g'), replacement);
  }

  // Speciális karakterek eltávolítása és szóközök cseréje kötőjelre
  slug = slug
    .replace(/[^a-z0-9\s-]/g, '') // Csak betűk, számok, szóközök és kötőjelek
    .replace(/\s+/g, '-')          // Szóközök -> kötőjel
    .replace(/-+/g, '-')           // Többszörös kötőjelek -> egy kötőjel
    .replace(/^-+/, '')            // Kezdő kötőjelek eltávolítása
    .replace(/-+$/, '');           // Záró kötőjelek eltávolítása

  return slug;
}

/**
 * Ellenőrzi, hogy a slug egyedi-e
 *
 * @param slug - Ellenőrizendő slug
 * @param existingSlugs - Meglévő slug-ok listája
 * @returns Egyedi slug (szükség esetén számozással)
 */
export function ensureUniqueSlug(slug: string, existingSlugs: string[]): string {
  if (!existingSlugs.includes(slug)) {
    return slug;
  }

  let counter = 1;
  let uniqueSlug = `${slug}-${counter}`;

  while (existingSlugs.includes(uniqueSlug)) {
    counter++;
    uniqueSlug = `${slug}-${counter}`;
  }

  return uniqueSlug;
}

/**
 * Kivonat generálása HTML tartalomból
 *
 * @param htmlContent - HTML tartalom
 * @param maxLength - Maximum karakter szám (alapértelmezett: 200)
 * @returns Tisztított kivonat
 */
export function generateExcerpt(htmlContent: string, maxLength: number = 200): string {
  if (!htmlContent) return '';

  // HTML tagek eltávolítása
  const textContent = htmlContent
    .replace(/<[^>]*>/g, ' ')      // HTML tagek -> szóköz
    .replace(/&nbsp;/g, ' ')       // &nbsp; -> szóköz
    .replace(/&[a-z]+;/gi, '')     // Egyéb HTML entitások eltávolítása
    .replace(/\s+/g, ' ')          // Többszörös szóközök -> egy szóköz
    .trim();

  // Rövidítés ha szükséges
  if (textContent.length <= maxLength) {
    return textContent;
  }

  // Szóhatárnál vágás
  const truncated = textContent.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');

  if (lastSpace > maxLength * 0.8) {
    return truncated.substring(0, lastSpace) + '...';
  }

  return truncated + '...';
}
