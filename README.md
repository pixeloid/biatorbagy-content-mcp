# BiatorbágyOn Content MCP Server

MCP (Model Context Protocol) szerver a BiatorbágyOn portál **hírek és események** kezeléséhez.

## Telepítés

```bash
cd biatorbagy-content-mcp
npm install
npm run build
```

## Konfiguráció

### Környezeti változók

Másold a `.env.example` fájlt `.env` néven és töltsd ki:

```bash
cp .env.example .env
```

```env
# Supabase kapcsolat (kötelező)
SUPABASE_URL=https://senkobufvaqixaoqltmh.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Anthropic API a korrektúrához (opcionális)
ANTHROPIC_API_KEY=your-anthropic-api-key
```

### Claude Desktop konfiguráció

Add hozzá a `~/Library/Application Support/Claude/claude_desktop_config.json` fájlhoz:

```json
{
  "mcpServers": {
    "biatorbagy-content": {
      "command": "node",
      "args": ["/path/to/biatorbagy-content-mcp/dist/index.js"],
      "env": {
        "SUPABASE_URL": "https://senkobufvaqixaoqltmh.supabase.co",
        "SUPABASE_SERVICE_ROLE_KEY": "your-service-role-key",
        "ANTHROPIC_API_KEY": "your-anthropic-api-key"
      }
    }
  }
}
```

## Elérhető eszközök (Tools)

### 1. `list_articles`
Cikkek listázása szűrőkkel.

**Paraméterek:**
- `content_type`: `"news"` vagy `"event"`
- `status`: `"draft"`, `"published"`, stb.
- `search`: Keresés címben/tartalomban
- `limit`: Visszaadott elemek száma
- `featured_only`: Csak kiemelt cikkek

**Példa:**
```
Listázd a draft híreket
```

### 2. `get_article`
Egy cikk teljes adatainak lekérése.

**Paraméterek:**
- `id`: Cikk UUID, VAGY
- `slug`: Cikk URL slug

### 3. `create_article`
Új cikk létrehozása.

**Kötelező:**
- `title`: Cím
- `content_type`: `"news"` vagy `"event"`
- `content`: Tartalom HTML-ben

**Eseményeknél kötelező:**
- `event_start_datetime`: Kezdés dátum/idő ISO formátumban
- `location_ids`: Helyszín azonosítók

**Példa:**
```
Hozz létre egy új hírt "Közmeghallgatás január 15-én" címmel
```

### 4. `update_article`
Meglévő cikk módosítása.

**Kötelező:**
- `id`: Cikk UUID

### 5. `publish_article`
Cikk publikálása, opcionális főoldali kiemelés.

**Kötelező:**
- `id`: Cikk UUID

**Opcionális:**
- `homepage_position`: Főoldali pozíció (1-7)
  - 1 = Hero
  - 2 = Másodlagos Hero
  - 3-6 = Kiemelt kártyák
  - 7 = Nagy négyzet

### 6. `upload_image`
Kép feltöltése és cikkhez csatolása.

**Paraméterek:**
- `file_path`: Lokális fájl, VAGY
- `image_url`: Kép URL
- `article_id`: Cikk azonosító
- `image_type`: `"featured"`, `"thumbnail"`, stb.

### 7. `proofread_article`
AI-alapú korrektúra biatorbágyi stílusban.

**Paraméterek:**
- `id`: Cikk UUID, VAGY
- `title` + `content`: Közvetlen szöveg

**Példa:**
```
Nézd át a legutóbbi hírt és adj javaslatokat
```

### 8. `list_authors`
Szerzők listázása.

### 9. `list_categories`
Kategóriák és helyszínek listázása.

### 10. `get_homepage_status`
Főoldal pozíciók állapota.

## Munkafolyamat példa

### Új hír létrehozása

```
1. "Listázd a szerzőket" → list_authors
2. "Listázd a kategóriákat" → list_categories
3. "Hozz létre egy hírt a közmeghallgatásról" → create_article
4. "Nézd át a szöveget" → proofread_article
5. "Publikáld a hero pozícióba" → publish_article
```

### Új esemény létrehozása

```
1. "Listázd a helyszíneket" → list_categories
2. "Hozz létre egy eseményt a karácsonyi vásárról" → create_article
3. "Tölts fel egy képet" → upload_image
4. "Publikáld" → publish_article
```

## Biatorbágyi stílus irányelvek

A `proofread_article` tool a következő elvek mentén ad javaslatokat:

- **Közvetlenség:** "Kedves Szomszédok!" stílus
- **Lokalitás:** Helyi helyszínekre utalás
- **Közérthetőség:** Egyszerű megfogalmazás
- **Közösségi hang:** "mi", "nálunk" használata
- **Barátságos tónus:** Meghívó megfogalmazás

## Fejlesztés

```bash
# TypeScript figyelés
npm run dev

# Egyszer fordítás
npm run build

# Futtatás
npm start
```

## Hibaelhárítás

### "SUPABASE_SERVICE_ROLE_KEY nincs beállítva"
Ellenőrizd a környezeti változókat vagy a Claude Desktop konfigurációt.

### "ANTHROPIC_API_KEY nincs beállítva"
Ez csak a `proofread_article` funkcióhoz szükséges. A többi tool működik nélküle.

### "Cikk nem található"
Használd a `list_articles` toolt az elérhető cikkek listázásához.
