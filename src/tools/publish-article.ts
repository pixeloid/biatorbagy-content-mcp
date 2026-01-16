import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client.js';

/**
 * Főoldali pozíciók
 */
export const HOMEPAGE_POSITIONS = {
  HERO: 1,
  SECONDARY_HERO: 2,
  FEATURED_1: 3,
  FEATURED_2: 4,
  FEATURED_3: 5,
  FEATURED_4: 6,
  LARGE_SQUARE: 7,
  NONE: 0,
} as const;

export const POSITION_NAMES: Record<number, string> = {
  [HOMEPAGE_POSITIONS.HERO]: 'Hero (legfontosabb, teljes szélességű)',
  [HOMEPAGE_POSITIONS.SECONDARY_HERO]: 'Másodlagos Hero',
  [HOMEPAGE_POSITIONS.FEATURED_1]: 'Kiemelt kártya 1',
  [HOMEPAGE_POSITIONS.FEATURED_2]: 'Kiemelt kártya 2',
  [HOMEPAGE_POSITIONS.FEATURED_3]: 'Kiemelt kártya 3',
  [HOMEPAGE_POSITIONS.FEATURED_4]: 'Kiemelt kártya 4',
  [HOMEPAGE_POSITIONS.LARGE_SQUARE]: 'Nagy négyzet (vizuális elem)',
  [HOMEPAGE_POSITIONS.NONE]: 'Nincs kiemelés (csak a rácsban jelenik meg)',
};

/**
 * publish_article tool sémája
 */
export const publishArticleSchema = z.object({
  id: z.string().uuid().describe('Cikk azonosító (UUID) - kötelező'),
  homepage_position: z.number().min(0).max(7).optional().describe(
    `Főoldali pozíció (opcionális):
    0 = Nincs kiemelés
    1 = Hero (legfontosabb)
    2 = Másodlagos Hero
    3-6 = Kiemelt kártyák (1-4)
    7 = Nagy négyzet

    Használd előtte a get_homepage_status toolt a szabad pozíciók megtekintéséhez.`
  ),
  date_published: z.string().optional().describe('Publikálás dátuma ISO formátumban - ha nincs megadva, azonnal publikál'),
});

export type PublishArticleInput = z.infer<typeof publishArticleSchema>;

/**
 * publish_article tool végrehajtása
 */
export async function publishArticle(input: PublishArticleInput): Promise<string> {
  const supabase = getSupabaseClient();

  // Cikk lekérdezése
  const { data: article, error: fetchError } = await supabase
    .from('content')
    .select('*')
    .eq('id', input.id)
    .is('deleted_at', null)
    .in('content_type', ['news', 'event'])
    .single();

  if (fetchError || !article) {
    return JSON.stringify({
      success: false,
      error: 'Cikk nem található',
      hint: 'Ellenőrizd az id-t, vagy használd a list_articles toolt a meglévő cikkek listázásához',
    }, null, 2);
  }

  // Ha már publikált
  if (article.status === 'published') {
    return JSON.stringify({
      success: false,
      error: 'A cikk már publikálva van',
      article: {
        id: article.id,
        title: article.title,
        status: article.status,
        date_published: article.date_published,
      },
    }, null, 2);
  }

  // Frissítendő adatok
  const updateData: Record<string, any> = {
    status: 'published',
    date_published: input.date_published || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Főoldali kiemelés kezelése
  let homepageMessage = '';
  if (input.homepage_position !== undefined && input.homepage_position > 0) {
    // Ellenőrizzük, hogy a pozíció szabad-e
    const { data: existingAtPosition } = await supabase
      .from('content')
      .select('id, title')
      .eq('homepage_rank', input.homepage_position)
      .eq('homepage_featured', true)
      .is('deleted_at', null)
      .neq('id', input.id)
      .single();

    if (existingAtPosition) {
      // Levesszük a régi cikket a pozícióból
      await supabase
        .from('content')
        .update({
          homepage_featured: false,
          homepage_rank: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingAtPosition.id);

      homepageMessage = `A "${existingAtPosition.title}" cikk eltávolítva a ${POSITION_NAMES[input.homepage_position]} pozícióból.`;
    }

    updateData.homepage_featured = true;
    updateData.homepage_rank = input.homepage_position;
  }

  // Cikk publikálása
  const { data: publishedArticle, error: updateError } = await supabase
    .from('content')
    .update(updateData)
    .eq('id', input.id)
    .select()
    .single();

  if (updateError) {
    throw new Error(`Hiba a publikáláskor: ${updateError.message}`);
  }

  const response: any = {
    success: true,
    message: 'Cikk sikeresen publikálva',
    article: {
      id: publishedArticle.id,
      title: publishedArticle.title,
      slug: publishedArticle.slug,
      status: 'Publikált',
      type: publishedArticle.content_type === 'news' ? 'Hír' : 'Esemény',
      date_published: formatDate(publishedArticle.date_published),
      url: `/${publishedArticle.content_type === 'news' ? 'hirek' : 'esemenyek'}/${publishedArticle.slug}`,
    },
  };

  if (input.homepage_position !== undefined && input.homepage_position > 0) {
    response.homepage = {
      featured: true,
      position: POSITION_NAMES[input.homepage_position],
      previous_content_removed: homepageMessage || null,
    };
  }

  return JSON.stringify(response, null, 2);
}

/**
 * Dátum formázása magyarul
 */
function formatDate(dateString: string | null): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('hu-HU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Tool definíció az MCP-hez
 */
export const publishArticleTool = {
  name: 'publish_article',
  description: `Cikk publikálása és opcionálisan főoldali kiemelés beállítása.

KÖTELEZŐ:
- id: A publikálandó cikk azonosítója

OPCIONÁLIS:
- homepage_position: Főoldali pozíció (0-7)
  - 0 = Nincs kiemelés
  - 1 = Hero (legfontosabb, teljes szélességű)
  - 2 = Másodlagos Hero
  - 3-6 = Kiemelt kártyák
  - 7 = Nagy négyzet

- date_published: Publikálás időpontja (késleltetett publikáláshoz)

FONTOS: Használd előtte a get_homepage_status toolt a foglalt/szabad pozíciók megtekintéséhez!`,
  inputSchema: {
    type: 'object' as const,
    required: ['id'],
    properties: {
      id: {
        type: 'string',
        description: 'Cikk azonosító (UUID)',
      },
      homepage_position: {
        type: 'number',
        description: 'Főoldali pozíció (0-7)',
        minimum: 0,
        maximum: 7,
      },
      date_published: {
        type: 'string',
        description: 'Publikálás dátuma ISO formátumban',
      },
    },
  },
};
