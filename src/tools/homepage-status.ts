import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client.js';
import { HOMEPAGE_POSITIONS, POSITION_NAMES } from './publish-article.js';

/**
 * get_homepage_status tool sémája
 */
export const getHomepageStatusSchema = z.object({});

export type GetHomepageStatusInput = z.infer<typeof getHomepageStatusSchema>;

/**
 * get_homepage_status tool végrehajtása
 */
export async function getHomepageStatus(_input: GetHomepageStatusInput): Promise<string> {
  const supabase = getSupabaseClient();

  // Kiemelt cikkek lekérdezése
  const { data: featuredContent, error } = await supabase
    .from('content')
    .select(`
      id,
      title,
      slug,
      content_type,
      homepage_rank,
      date_published,
      updated_at
    `)
    .eq('homepage_featured', true)
    .is('deleted_at', null)
    .order('homepage_rank', { ascending: true });

  if (error) {
    throw new Error(`Hiba a főoldal állapot lekérdezésekor: ${error.message}`);
  }

  // Pozíciók összeállítása
  const positions: any[] = [];

  // Végigmegyünk az összes pozíción
  for (const [key, value] of Object.entries(HOMEPAGE_POSITIONS)) {
    if (key === 'NONE') continue;

    const position = value as number;
    const contentAtPosition = featuredContent?.find(c => c.homepage_rank === position);

    positions.push({
      position,
      name: POSITION_NAMES[position],
      status: contentAtPosition ? 'Foglalt' : 'Szabad',
      content: contentAtPosition ? {
        id: contentAtPosition.id,
        title: contentAtPosition.title,
        type: contentAtPosition.content_type === 'news' ? 'Hír' : 'Esemény',
        updated: formatDate(contentAtPosition.updated_at),
      } : null,
    });
  }

  // Szabad pozíciók száma
  const freePositions = positions.filter(p => p.status === 'Szabad');

  return JSON.stringify({
    success: true,
    summary: {
      total_positions: positions.length,
      occupied: positions.length - freePositions.length,
      free: freePositions.length,
    },
    positions,
    free_position_ids: freePositions.map(p => p.position),
    hint: `Publikáláskor használd a homepage_position paramétert a kívánt pozícióval (${freePositions.map(p => p.position).join(', ')} szabad)`,
  }, null, 2);
}

/**
 * Dátum formázása magyarul
 */
function formatDate(dateString: string | null): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('hu-HU', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Tool definíció az MCP-hez
 */
export const getHomepageStatusTool = {
  name: 'get_homepage_status',
  description: `Főoldal aktuális állapotának lekérdezése.

Megmutatja:
- Melyik pozíciók szabadak/foglaltak
- Mi van jelenleg az egyes pozíciókban
- Szabad pozíciók azonosítói

POZÍCIÓK:
1 = Hero (legfontosabb)
2 = Másodlagos Hero
3-6 = Kiemelt kártyák
7 = Nagy négyzet

Használd ezt a toolt a publish_article előtt!`,
  inputSchema: {
    type: 'object' as const,
    properties: {},
  },
};
