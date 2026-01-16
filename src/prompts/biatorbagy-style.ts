/**
 * Biatorbágyi helyi stílus irányelvek a korrektúrához
 */

export const BIATORBAGY_STYLE_GUIDELINES = `
# Biatorbágyi Stílus Irányelvek

## Általános elvek
- **Közvetlenség:** Kerüld a túlzottan hivatalos megszólításokat. "Kedves biatorbágyiak!" helyett inkább "Kedves Szomszédok!" vagy "Kedves Helyiek!"
- **Közérthetőség:** Egyszerű, mindenki számára érthető megfogalmazás. Kerüld a bürokratikus zsargont.
- **Barátságos tónus:** Meghívó, befogadó megfogalmazás minden esetben.

## Lokális jellemzők
- **Helyi helyszínekre utalás:** Használj helyi neveket ahol releváns (Főtér, Öreg-tó, Viadukt, stb.)
- **Közösségi hang:** "mi", "nálunk", "városunkban", "települestünkön" használata
- **Büszkeség:** Pozitív hangvétel a helyi eseményekről és eredményekről

## Nyelvhasználat
- Írj magyar nyelvhelyességileg helyesen
- Kerüld az idegenszavak túlzott használatát
- Használj rövid, tömör mondatokat
- Az eseményeknél emeld ki a legfontosabb információkat (mikor, hol, mi)

## Tartalmi szempontok
- Minden cikk legyen informatív és hasznos
- Eseményeknél adj meg minden szükséges gyakorlati információt
- Híreknél légy objektív és pontos
- Kerüld a reklámszöveges megfogalmazásokat

## Formázási ajánlások
- Használj alcímeket hosszabb cikkeknél
- Listák használata ahol releváns
- Fontos információk kiemelése

## Példák

### Rossz:
"A Biatorbágy Város Önkormányzata tisztelettel értesíti a lakosságot, hogy 2024. január 15-én rendkívüli közmeghallgatás kerül megrendezésre."

### Jó:
"Találkozzunk a közmeghallgatáson! Január 15-én, szerdán 17 órától a Művelődési Házban várjuk mindazokat, akik szeretnék elmondani véleményüket városunk jövőjéről."

### Rossz:
"Az eseményre történő regisztráció kötelező, melyet a lenti linken keresztül tehetnek meg."

### Jó:
"Részvétel regisztrációhoz kötött - kérjük, jelentkezz az alábbi linken, hogy biztosíthassuk a helyedet!"
`;

/**
 * Korrektúra prompt sablon
 */
export function createProofreadPrompt(title: string, content: string, contentType: string): string {
  return `Te egy magyar nyelvű helyi hírlap szerkesztője vagy. A feladatod a következő ${contentType === 'event' ? 'esemény leírásának' : 'hír cikknek'} a felülvizsgálata és javítása.

${BIATORBAGY_STYLE_GUIDELINES}

## A vizsgálandó tartalom

**Cím:** ${title}

**Tartalom:**
${content}

## Feladatod

1. **Helyesírás és nyelvtan ellenőrzése:** Javítsd a helyesírási és nyelvtani hibákat.

2. **Stílus javítása:** Alakítsd át a szöveget a biatorbágyi stílus irányelveknek megfelelően, ha szükséges.

3. **Közérthetőség:** Egyszerűsítsd a túl bonyolult mondatokat.

4. **Javaslatok:** Adj konkrét javaslatokat a szöveg javítására.

## Válasz formátum

Kérlek, add meg a válaszod a következő struktúrában:

### Helyesírási hibák
[Listázd a talált hibákat és a javításokat]

### Stílus javaslatok
[Listázd a stílus javítási javaslatokat]

### Javított szöveg
[Add meg a teljes javított szöveget]

### Összefoglaló
[Rövid összefoglaló a főbb változtatásokról]
`;
}

/**
 * Kivonat generálás prompt
 */
export function createExcerptPrompt(title: string, content: string): string {
  return `Generálj egy rövid, figyelemfelkeltő kivonatot (maximum 200 karakter) a következő cikkhez. A kivonat legyen informatív és ösztönözze az olvasót a teljes cikk elolvasására.

**Cím:** ${title}

**Tartalom:**
${content}

A kivonatnak tartalmaznia kell a lényeget, de ne fedje fel az összes részletet. Használj aktív igéket és közvetett megfogalmazást.`;
}
