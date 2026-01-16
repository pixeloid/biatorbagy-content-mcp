/**
 * Környezeti változók konfigurációja
 */

export const config = {
  supabase: {
    url: process.env.SUPABASE_URL || 'https://senkobufvaqixaoqltmh.supabase.co',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
  },
};

/**
 * Konfiguráció ellenőrzése
 */
export function validateConfig(): void {
  if (!config.supabase.serviceRoleKey) {
    console.warn('FIGYELMEZTETÉS: SUPABASE_SERVICE_ROLE_KEY nincs beállítva');
  }
  if (!config.anthropic.apiKey) {
    console.warn('FIGYELMEZTETÉS: ANTHROPIC_API_KEY nincs beállítva - a korrektúra funkció nem lesz elérhető');
  }
}
