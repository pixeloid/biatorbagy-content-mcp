import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client.js';

/**
 * list_categories tool sémája
 */
export const listCategoriesSchema = z.object({
  search: z.string().optional().describe('Keresés a kategória nevében'),
  include_locations: z.boolean().optional().default(true).describe('Helyszínek is legyenek benne a válaszban'),
});

export type ListCategoriesInput = z.infer<typeof listCategoriesSchema>;

/**
 * list_categories tool végrehajtása
 */
export async function listCategories(input: ListCategoriesInput): Promise<string> {
  const supabase = getSupabaseClient();

  // Kategóriák lekérdezése
  let categoryQuery = supabase
    .from('categories')
    .select('*')
    .order('name');

  if (input.search) {
    categoryQuery = categoryQuery.ilike('name', `%${input.search}%`);
  }

  const { data: categoriesData, error: catError } = await categoryQuery;

  if (catError) {
    throw new Error(`Hiba a kategóriák lekérdezésekor: ${catError.message}`);
  }

  const categories = (categoriesData || []).map(cat => ({
    id: cat.id,
    name: cat.name,
    description: cat.description || '-',
  }));

  const result: any = {
    success: true,
    categories: {
      count: categories.length,
      items: categories,
    },
  };

  // Helyszínek lekérdezése (ha kérték)
  if (input.include_locations) {
    let locationQuery = supabase
      .from('locations')
      .select('*')
      .order('name');

    if (input.search) {
      locationQuery = locationQuery.ilike('name', `%${input.search}%`);
    }

    const { data: locationsData, error: locError } = await locationQuery;

    if (locError) {
      console.error('Helyszín lekérdezési hiba:', locError);
    } else {
      const locations = (locationsData || []).map(loc => ({
        id: loc.id,
        name: loc.name,
        address: loc.address || '-',
        description: loc.description ? loc.description.substring(0, 100) : '-',
      }));

      result.locations = {
        count: locations.length,
        items: locations,
      };
    }
  }

  result.hint = 'Használd a category és location id-kat a create_article vagy update_article toolokban';

  return JSON.stringify(result, null, 2);
}

/**
 * Tool definíció az MCP-hez
 */
export const listCategoriesTool = {
  name: 'list_categories',
  description: `Kategóriák és helyszínek listázása.

Használd ezt a toolt a cikk létrehozás/módosítás előtt:
- Kategóriák: témakörök a cikkekhez
- Helyszínek: események helyszínei (eseményeknél kötelező)`,
  inputSchema: {
    type: 'object' as const,
    properties: {
      search: {
        type: 'string',
        description: 'Keresés a nevekben',
      },
      include_locations: {
        type: 'boolean',
        description: 'Helyszíneket is listázza',
        default: true,
      },
    },
  },
};
