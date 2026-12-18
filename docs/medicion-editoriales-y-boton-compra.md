# Medición para editoriales y botón de compra (Lee con Koa) — definición

Estado: solo definición (COLA-141). Nada de esto está construido. Base existente: `editorial_profiles` (migración 0021), `books`, `reader_feelings`, `reader_notes`, `reading_sessions`, `completed_readings`, `memberships`. Revisión de privacidad pendiente con Oscar antes de construir.

## 1. Principios

1. **Solo agregados.** La editorial nunca ve a un lector concreto: ni nombre, ni correo, ni reseña asociada a una persona privada. Mínimo de **5 lectores** por celda; si hay menos, se muestra "menos de 5".
2. **Solo lectores que aceptan.** Un lector entra al conteo de una editorial únicamente si marcó el consentimiento "Compartir mi actividad de lectura de libros de {Editorial} de forma anónima". Sin marca, no cuenta. Se puede retirar y deja de contar hacia adelante.
3. **Emociones = lo que el lector registró**, nunca inferido (regla del producto: no inferir estados emocionales ni prometer tratamiento).
4. **Sin cifras inventadas.** Lo que no se puede medir aún se muestra como "sin datos", no como 0 ni estimado.
5. Zona horaria de cierre de mes: America/Bogota.

## 2. Reporte mensual a cada editorial

Periodo: mes calendario cerrado. Se genera el día 1 y lo revisa Ferova antes de enviarlo. Una fila por editorial y por libro, más un resumen.

| Bloque | Métrica | Definición exacta | Fuente |
|---|---|---|---|
| Club | Miembros del club | Lectores con consentimiento y origen en la editorial (`membership origin`/código/enlace de la editorial) a fin de mes | por construir: `editorial_club_members` |
| Club | Altas del mes / bajas del mes | Altas = consentimientos nuevos; bajas = retirados | idem |
| Club | Activos del mes | Miembros con avance real de página/% o libro terminado en el mes (misma regla que rachas; abrir la app o el temporizador no cuentan) | `reading_sessions`, `completed_readings` |
| Avance | Lectores por estado | Quiero leer / Leyendo / Terminado, por libro de la editorial | `books.status` |
| Avance | Tasa de finalización | Terminados ÷ (Leyendo + Terminados) del libro en el mes. Se omite si hay < 5 lectores | idem |
| Avance | Avance mediano | Mediana del % leído entre quienes leen el libro | `books` / sesiones |
| Reseñas | Reseñas nuevas y valoración promedio | Conteo y promedio de `user_rating` (1–5) de lectores con consentimiento. Solo se citan reseñas con permiso explícito de publicar; si no, solo cifra | `books.user_rating`, `user_review` |
| Emociones | Intensidad | Promedio de `tears` e `immersion` (intensidad, no gusto) | `reader_feelings` |
| Emociones | Sensaciones frecuentes | Top 10 de etiquetas (`tags` y `feeling_tags` de notas) por libro; etiquetas con < 5 lectores se agrupan en "otras" | `reader_feelings`, `reader_notes` |
| Compra | Impresiones del botón | Veces que se mostró el botón "Comprar en {Editorial}" | evento `buy_impression` |
| Compra | Clics | Clics en el botón, por libro | evento `buy_click` |
| Compra | Guardados | Veces que un lector agregó el libro a su lista de deseos desde el perfil/ficha de la editorial | `reader_wishes` + origen |
| Compra | Compras atribuidas | Pedidos confirmados con el código del club (solo si la tienda lo informa; ver §3) | informe de la tienda / cargado a mano al inicio |
| Resumen | Los 5 libros con más clics y guardados, y variación frente al mes anterior | | calculado |

Entrega: PDF de 1–2 páginas y CSV por libro, enviado por correo por Ferova (persona, no automático) los primeros 5 días del mes. Si el panel de editorial llega después, el mismo conjunto de métricas se muestra allí.

## 3. Botón de compra con código de descuento y comisión del 10 %

**Funcionamiento propuesto**

1. Aparece en la ficha del libro y en `/editorial/{slug}` solo si la editorial verificada tiene `store_url` y el libro tiene enlace de compra (campo nuevo `buy_url`, `https://`).
2. Texto: "Comprar en {Editorial}". Debajo, si hay código activo: "Con tu código KOA-{EDITORIAL} tienes {X} % de descuento". El porcentaje de descuento y su vigencia los fija la editorial/Oscar; **no se publica ninguna cifra hasta que Oscar la defina**.
3. El clic pasa por una redirección propia `/ir/{libroId}` que: registra el evento `buy_click` (libro, editorial, fecha, si el lector tiene sesión y consentimiento; sin datos personales para la editorial) y redirige a la tienda con `?utm_source=leeconkoa&utm_medium=boton_compra&utm_campaign={slug}` y el código (`&discount=` o el parámetro que la tienda admita). Enlace saliente `rel="sponsored noopener"`.
4. Aviso visible: "Lee con Koa recibe una comisión si compras con este código" (transparencia; evita promesas sin base).
5. El código lo crea la editorial en su tienda (Shopify/WooCommerce/otra). Ferova no procesa el pago ni toca el dinero del lector.

**Comisión del 10 %**

- Base: precio **final pagado sin impuestos ni envío**, por pedido confirmado con el código. El precio de venta y el descuento los fija Oscar; este documento no los define.
- Atribución: por código (principal) y, de respaldo, por `utm` si la tienda lo reporta. Un pedido cuenta una sola vez. Devueltos/cancelados se descuentan del mes siguiente.
- Liquidación: mensual, con el mismo reporte (§2): pedidos, base, comisión 10 %. La editorial reporta/exporta sus pedidos con el código; Ferova concilia y emite la cuenta de cobro/factura (esto lo ejecuta Mafe/Oscar; esta oficina no factura).
- Mínimo y plazo de pago: **por decidir con Oscar** (sugerido: pago a 30 días del cierre).
- Pendientes legales/fiscales (los define Oscar/Mafe): contrato o acuerdo con la editorial, tratamiento tributario de la comisión, política de reembolsos.

## 4. Datos y eventos por construir (para Howard/Leonard, cuando se apruebe)

- `editorial_club_members(editorial_id, user_id, consent_at, revoked_at)` con RLS: el lector ve y retira lo suyo; la editorial no tiene acceso directo, solo a vistas agregadas.
- `books.publisher_id` (FK a `editorial_profiles`) y `books.buy_url`.
- `buy_events(id, book_id, editorial_id, kind in ('impression','click'), user_id null, created_at)`; impresiones muestreadas o contadas en servidor. Retención 13 meses.
- Vista/RPC `editorial_monthly_report(editorial_id, month)` que aplica el mínimo de 5 y devuelve solo agregados; acceso solo service_role y dueño verificado de la editorial.
- `reader_wishes.source_editorial_id` para atribuir guardados.
- Antes de lanzar: actualizar `/privacidad` (consentimiento y datos compartidos de forma agregada).

## 5. Preguntas abiertas para Oscar

1. Precio final y porcentaje de descuento por libro/editorial; vigencia del código.
2. ¿La comisión del 10 % es sobre precio con o sin IVA? (propuesto: sin IVA ni envío).
3. Plazo y mínimo de liquidación; quién factura.
4. ¿Las editoriales aceptan exportar pedidos con el código cada mes (o dan acceso a su panel)?
5. ¿El club es solo para lectores con origen editorial o cualquier lector puede unirse al de una editorial?
