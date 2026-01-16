import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client.js';
import * as fs from 'fs';
import * as path from 'path';

/**
 * upload_image tool sémája
 */
export const uploadImageSchema = z.object({
  file_path: z.string().optional().describe('Lokális fájl elérési útja (pl. /path/to/image.jpg)'),
  image_url: z.string().url().optional().describe('Kép URL (ha nem lokális fájlt töltünk fel)'),
  article_id: z.string().uuid().optional().describe('Cikk azonosító, amihez csatoljuk a képet'),
  image_type: z.enum(['featured', 'thumbnail', 'header', 'wide', 'gallery']).optional().default('featured').describe(
    `Kép típusa:
    - featured: Kiemelt kép (alapértelmezett)
    - thumbnail: Bélyegkép
    - header: Fejléckép
    - wide: Széles kép (2:1)
    - gallery: Galéria kép`
  ),
}).refine(data => data.file_path || data.image_url, {
  message: 'Legalább a file_path vagy az image_url megadása kötelező',
});

export type UploadImageInput = z.infer<typeof uploadImageSchema>;

/**
 * upload_image tool végrehajtása
 */
export async function uploadImage(input: UploadImageInput): Promise<string> {
  const supabase = getSupabaseClient();

  let publicUrl: string;

  if (input.file_path) {
    // Lokális fájl feltöltése
    if (!fs.existsSync(input.file_path)) {
      return JSON.stringify({
        success: false,
        error: 'A fájl nem található',
        path: input.file_path,
      }, null, 2);
    }

    // Fájl beolvasása
    const fileBuffer = fs.readFileSync(input.file_path);
    const fileName = path.basename(input.file_path);
    const fileExtension = path.extname(fileName).toLowerCase();

    // Támogatott formátumok ellenőrzése
    const supportedFormats = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    if (!supportedFormats.includes(fileExtension)) {
      return JSON.stringify({
        success: false,
        error: 'Nem támogatott képformátum',
        supported: supportedFormats.join(', '),
      }, null, 2);
    }

    // Egyedi fájlnév generálása
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const uniqueFileName = `${timestamp}_${randomString}${fileExtension}`;
    const filePath = `content/${uniqueFileName}`;

    // MIME type meghatározása
    const mimeTypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
    };

    // Feltöltés Supabase Storage-ba
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('content-images')
      .upload(filePath, fileBuffer, {
        contentType: mimeTypes[fileExtension],
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Hiba a feltöltéskor: ${uploadError.message}`);
    }

    // Publikus URL lekérdezése
    const { data: { publicUrl: url } } = supabase.storage
      .from('content-images')
      .getPublicUrl(uploadData.path);

    publicUrl = url;
  } else if (input.image_url) {
    // URL megadva - csak ellenőrizzük és továbbítjuk
    publicUrl = input.image_url;
  } else {
    return JSON.stringify({
      success: false,
      error: 'Nincs megadva sem fájl, sem URL',
    }, null, 2);
  }

  // Ha van article_id, csatoljuk a cikkhez
  if (input.article_id) {
    const fieldMap: Record<string, string> = {
      featured: 'featured_image_url',
      thumbnail: 'thumbnail_image_url',
      header: 'header_image_url',
      wide: 'wide_image_url',
      gallery: 'media_urls',
    };

    const field = fieldMap[input.image_type || 'featured'];

    if (input.image_type === 'gallery') {
      // Galéria esetén hozzáadjuk a meglévőkhöz
      const { data: article } = await supabase
        .from('content')
        .select('media_urls')
        .eq('id', input.article_id)
        .single();

      const existingUrls = (article?.media_urls as string[]) || [];
      const newUrls = [...existingUrls, publicUrl];

      const { error: updateError } = await supabase
        .from('content')
        .update({
          media_urls: newUrls,
          updated_at: new Date().toISOString(),
        })
        .eq('id', input.article_id);

      if (updateError) {
        throw new Error(`Hiba a kép cikkhez csatolásakor: ${updateError.message}`);
      }
    } else {
      // Egyéb képtípusnál felülírjuk
      const { error: updateError } = await supabase
        .from('content')
        .update({
          [field]: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', input.article_id);

      if (updateError) {
        throw new Error(`Hiba a kép cikkhez csatolásakor: ${updateError.message}`);
      }
    }

    return JSON.stringify({
      success: true,
      message: 'Kép sikeresen feltöltve és cikkhez csatolva',
      image: {
        url: publicUrl,
        type: input.image_type || 'featured',
        article_id: input.article_id,
      },
    }, null, 2);
  }

  return JSON.stringify({
    success: true,
    message: 'Kép sikeresen feltöltve',
    image: {
      url: publicUrl,
      type: input.image_type || 'featured',
    },
    hint: 'A kép cikkhez csatolásához használd az update_article toolt, vagy add meg az article_id-t',
  }, null, 2);
}

/**
 * Tool definíció az MCP-hez
 */
export const uploadImageTool = {
  name: 'upload_image',
  description: `Kép feltöltése és opcionálisan cikkhez csatolása.

MEGADHATÓ:
- file_path: Lokális fájl elérési útja, VAGY
- image_url: Kép URL

OPCIONÁLIS:
- article_id: Ha megadod, a kép automatikusan csatolódik a cikkhez
- image_type: featured (alapértelmezett), thumbnail, header, wide, gallery

TÁMOGATOTT FORMÁTUMOK: JPG, PNG, GIF, WebP`,
  inputSchema: {
    type: 'object' as const,
    properties: {
      file_path: {
        type: 'string',
        description: 'Lokális fájl elérési útja',
      },
      image_url: {
        type: 'string',
        description: 'Kép URL',
      },
      article_id: {
        type: 'string',
        description: 'Cikk azonosító a csatoláshoz',
      },
      image_type: {
        type: 'string',
        enum: ['featured', 'thumbnail', 'header', 'wide', 'gallery'],
        description: 'Kép típusa',
      },
    },
  },
};
