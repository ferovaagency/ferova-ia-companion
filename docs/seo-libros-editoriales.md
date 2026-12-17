# SEO: páginas de libro y perfil de editorial (Lee con Koa)

Autor: Chandler Bing (SEO) · 17-dic-2026 · COLA-134 · Para Howard (paso 6). Solo especificación; no hay código.
Dominio: `https://librero-ia.ferova.com.co` (BASE_URL, igual que `src/routes/sitemap[.]xml.ts`).

## 0. Hallazgos del repo que condicionan la implementación
- `/u/$handle` hoy es `ssr:false` y `noindex`. **Las páginas nuevas deben renderizar en servidor** (loader + `head()` con datos del libro). Con `ssr:false` Google no ve título, meta ni JSON-LD fiables.
- El sitemap actual es una lista fija de rutas; hay que volverlo dinámico (sección 7).
- `public/llms.txt` es estático y solo lista `/` y `/faq`.
- No inventar valoraciones, conteos de lectores ni precios (regla de `docs/lee-con-koa.md`). La app no distribuye ebooks.

## 1. URLs
| Página | URL | Notas |
|---|---|---|
| Libro | `/libro/{slug}` | slug = `titulo-autor` en minúsculas, sin tildes, guiones, máx. 80 car. Ej: `/libro/cronica-de-una-muerte-anunciada-gabriel-garcia-marquez`. Si hay ISBN-13, guardarlo y resolver también `/libro/isbn/{isbn13}` con 301 al slug. |
| Editorial | `/editorial/{slug}` | slug = nombre normalizado. Ej: `/editorial/alfaguara`. |
| Listado de editoriales | `/editoriales` | Indexable; enlaza a cada editorial indexable. |

- Slug único y estable en base de datos (columna `slug`, índice único). Si cambia el título, el slug viejo hace 301 al nuevo (tabla de alias o columna `previous_slugs`).
- Sin parámetros en la URL canónica. Con `?utm=`, `?preview=` o similares, el canonical sigue apuntando a la URL limpia.
- Libro inexistente: 404 real (status 404, no 200 con mensaje). Libro retirado: 410.
- Una editorial que cambia de slug: 301.

## 2. Regla de indexación
**Libro indexable** si cumple al menos una:
- tiene ≥ 3 reseñas publicadas (aprobadas, de lectores distintos), o
- tiene descripción propia (escrita por Ferova/Koa o aportada por la editorial, ≥ 300 caracteres, no copiada de otra tienda).

Si no cumple ninguna: la página responde 200 pero lleva `<meta name="robots" content="noindex,follow">`, **no entra al sitemap** y no se emite JSON-LD de `Book` con `review`. Se reevalúa en cada render (no en caché larga): al cumplir la regla pasa a `index,follow` solo.

**Editorial indexable** si tiene descripción propia (≥ 200 car.) y ≥ 3 libros indexables. Si no: `noindex,follow` y fuera del sitemap.

Para ambas: `<meta name="robots" content="index,follow,max-image-preview:large">` cuando es indexable. Nunca mezclar `noindex` con canonical a otra URL.

Descripción propia = campo `own_description` (texto nuevo). La descripción de la editorial (campo `publisher_description`) **no cuenta** como propia para el umbral si se muestra solo como extracto (sección 4).

## 3. Títulos y descripciones
Largo: title ≤ 60 caracteres (≤ 580 px), description 120–155.

**Libro**
- Title: `{Título} de {Autor} — reseñas y dónde leerlo | Lee con Koa`; si pasa de 60: `{Título} — {Autor} | Lee con Koa`; si aún pasa, truncar título con `…` (autor nunca se corta).
- Description: `{Título} de {Autor}: de qué trata, reseñas de lectores y a qué lectores les encaja. Guárdalo en tu estantería con Lee con Koa.` Con reseñas: reemplazar "reseñas de lectores" por `{n} reseñas de lectores` (solo el n real).
- H1 = título del libro. Un solo H1. Autor en H2 o línea bajo el H1, con enlace a `/autor/...` solo si esa página existe e indexa.
- og:title = title sin sufijo de marca; og:description = description; og:type = `book`; `book:author`, `book:isbn` si existe; og:image = portada pública (sección 6); twitter:card = `summary_large_image` si hay portada, si no `summary`.

**Editorial**
- Title: `{Editorial}: catálogo y libros | Lee con Koa` (≤ 60).
- Description: `Libros publicados por {Editorial} y lo que opinan los lectores. Conoce su catálogo y guarda tus próximos libros en Lee con Koa.`
- H1 = nombre de la editorial. og:type = `website`.

Idioma: `<html lang="es-CO">`, `inLanguage: "es-CO"` salvo que el libro esté en otro idioma (usar su código: `en`, `pt`…).

## 4. Contenido mínimo de la página (para que no sea "thin")
Libro: H1, autor, portada con `alt="Portada de {Título}, de {Autor}"` (width/height fijos), datos (editorial con enlace, año, páginas, idioma, ISBN si hay), **descripción propia** (si existe), **extracto** de la descripción de la editorial, reseñas de lectores (con fecha y nombre público o inicial), bloque "Léelo con Koa" (CTA a `/auth`), libros relacionados (3–6 enlaces a libros indexables del mismo autor o género).

**Extracto de la descripción de la editorial** (regla de copia):
- Máximo **300 caracteres o 2 frases**, lo que sea menor; cortar en fin de frase, no a media palabra; terminar con `…` si se truncó.
- Dentro de `<blockquote>` con atribución visible: `Según {Editorial}` enlazando a `/editorial/{slug}` (no a una tienda externa).
- Nunca la descripción completa en la página. La completa solo va en la base de datos y no se emite en JSON-LD (usar el extracto o la descripción propia).
- Si no hay descripción propia, el extracto por sí solo **no basta** para indexar (ver sección 2).

Editorial: H1, logo (alt `Logo de {Editorial}`), descripción propia, extracto de su descripción oficial (misma regla), lista de libros (paginada de 24; `rel=canonical` de cada página `?page=n` a sí misma, no a la 1; `?page=1` redirige a la URL limpia), enlace al sitio oficial con `rel="nofollow noopener"` si no es socio.

## 5. Datos estructurados (JSON-LD, uno por página, en `head()` como en `blog.*.tsx`)
Solo se emiten en páginas indexables. Todos los valores salen de datos reales; si un campo no existe, se omite (no `null`, no vacío).

**Libro**
```json
{
  "@context": "https://schema.org",
  "@type": "Book",
  "@id": "https://librero-ia.ferova.com.co/libro/{slug}#book",
  "url": "https://librero-ia.ferova.com.co/libro/{slug}",
  "name": "{Título}",
  "inLanguage": "es",
  "author": { "@type": "Person", "name": "{Autor}" },
  "publisher": { "@type": "Organization", "name": "{Editorial}", "url": "https://librero-ia.ferova.com.co/editorial/{slug}" },
  "isbn": "{isbn13}",
  "datePublished": "{YYYY o YYYY-MM-DD}",
  "numberOfPages": 0,
  "image": "{url pública de la portada}",
  "description": "{descripción propia, o el extracto de la sección 4}",
  "genre": "{género}",
  "aggregateRating": { "@type": "AggregateRating", "ratingValue": "{promedio real}", "reviewCount": "{n real}", "bestRating": 5, "worstRating": 1 },
  "review": [ { "@type": "Review", "author": { "@type": "Person", "name": "{nombre público}" }, "datePublished": "{fecha}", "reviewRating": { "@type": "Rating", "ratingValue": 4, "bestRating": 5 }, "reviewBody": "{texto}" } ]
}
```
- `aggregateRating` y `review` **solo si hay ≥ 3 reseñas reales publicadas en la página** y visibles en el HTML. Menos de 3: omitir ambos bloques.
- No usar `offers`/precio (la app no vende ni distribuye el libro). No usar `workExample` con ebook.
- Un libro en varias ediciones: una página por edición con su ISBN; opcional `workExample` solo si hay páginas hermanas reales.
- `BreadcrumbList` aparte: Inicio › Libros › {Título}.

**Editorial**
```json
{ "@context": "https://schema.org", "@type": "Organization", "@id": ".../editorial/{slug}#org", "name": "{Editorial}", "url": ".../editorial/{slug}", "logo": "{url logo}", "description": "{descripción propia}", "sameAs": ["{sitio oficial}", "{redes verificadas}"] }
```
más `ItemList` con los libros indexables de la página (`itemListElement` con `position` y `url`) y `BreadcrumbList`.

Validar con Rich Results Test y Search Console (informe "Fragmentos de reseñas") tras publicar. FAQ no genera rich results en Google; no agregar FAQPage por eso.

## 6. Canonical, imágenes, hreflang
- `<link rel="canonical">` = URL limpia de la propia página, absoluta, sin barra final, en minúsculas.
- Portada pública: usar `cover_url` (campo público). **Nunca `private_cover_path`** ni URL firmada que caduca; si solo hay portada privada, no emitir `image` ni og:image.
- Sin hreflang (un solo idioma por ahora).
- Enlaces internos: la ficha del libro enlaza a su editorial y viceversa; la home y `/editoriales` enlazan a las más completas. Las páginas indexables no deben quedar huérfanas.

## 7. Sitemap
- `/sitemap.xml` pasa a ser **índice**: `sitemap-estaticas.xml` (las rutas actuales), `sitemap-libros-{n}.xml`, `sitemap-editoriales.xml`.
- Máx. 5.000 URLs por archivo de libros (margen bajo el límite de 50.000) y cabecera `Cache-Control: public, max-age=3600`.
- Solo URLs indexables según la sección 2 (misma función `isIndexable()` en sitemap y en `head()` para que nunca se contradigan).
- `<lastmod>` = fecha real de última modificación del libro o de su última reseña (ISO 8601). No poner `lastmod` = hoy en todas. `changefreq`/`priority` se pueden omitir (Google los ignora).
- `robots.txt`: añadir `Sitemap: https://librero-ia.ferova.com.co/sitemap.xml` (verificar que no esté ya) y **no** bloquear `/libro/` ni `/editorial/`. Mantener `Disallow` de `/admin`, `/library`, `/auth`. Los libros `noindex` no se bloquean en robots (Google tiene que poder leer el noindex).
- Enviar el índice en Search Console.

## 8. llms.txt
Añadir a `public/llms.txt`, sección nueva (texto fijo, no listar miles de libros):
```
## Libros y editoriales
- [Catálogo de editoriales](https://librero-ia.ferova.com.co/editoriales): editoriales con su catálogo y reseñas de lectores.
- Fichas de libro: https://librero-ia.ferova.com.co/libro/{slug} — datos del libro, extracto de la editorial y reseñas de lectores. Solo se indexan los libros con reseñas o descripción propia.
- Mapa del sitio: https://librero-ia.ferova.com.co/sitemap.xml
```
Opcional (fase 2): `/llms-full.txt` generado con las 50 fichas indexables más completas. Mantener la frase "No distribuye ebooks".

## 9. Checklist de aceptación para Howard (paso 6)
1. `curl -s URL | grep -E "<title>|canonical|robots|ld\+json"` devuelve los valores de la spec **sin ejecutar JS** (SSR).
2. Libro con 0–2 reseñas y sin descripción propia: `noindex,follow`, ausente del sitemap, sin `review`/`aggregateRating`.
3. Libro con 3 reseñas o descripción propia: `index,follow`, en el sitemap, JSON-LD válido en Rich Results Test.
4. Extracto ≤ 300 caracteres y atribuido; la descripción completa de la editorial no aparece en el HTML.
5. Slug inexistente → 404; slug antiguo → 301.
6. `isIndexable()` es la única fuente de la regla (head, sitemap, JSON-LD).
7. Sin `private_cover_path` en el HTML.
8. Un solo H1; imágenes con alt, width y height.
9. Pruebas con wrangler dev (vite preview da 500; nota #2).

## 10. Fuera de alcance / pendientes
- Datos: confirmar que existen o crear columnas `slug`, `own_description`, `publisher_description`, año, idioma, y la tabla de reseñas públicas con moderación (hoy no hay). Eso es de Howard/Leonard.
- Páginas de autor (`/autor/{slug}`) quedan para una fase posterior.
- Mafe/legal: revisar que el uso de portadas y extractos de editoriales tenga permiso o acuerdo.
