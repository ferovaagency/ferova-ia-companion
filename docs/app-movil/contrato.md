# Contrato de la app móvil

La app móvil es otra pantalla de la misma cuenta. Este documento dice qué usar y qué no tocar. Los nombres salen del código de la web, que manda si hay diferencias.

## Reglas

1. **No cambiar** la web, las rutas, las políticas RLS, las RPC, las migraciones existentes ni el nombre, la ruta o la entrada de las funciones de servidor. Si algo falta, agregar algo nuevo y compatible.
2. La app usa la clave pública y la sesión del lector. **Nunca** la clave de servicio ni las claves de IA.
3. Si hace falta una ruta HTTP nueva para llamar funciones de servidor, debe validar el mismo token `Bearer` y reutilizar la misma lógica, sin copiarla.
4. No escribir directamente en `reading_sessions`, `completed_readings`, `reader_active_sessions` ni `reader_goals`: solo por RPC.
5. No guardar en registros ni enviar a terceros correos, títulos, reseñas o textos del Oráculo.
6. Reutilizar las reglas puras de `src/lib`. Si el proyecto móvil no puede importarlas, copiarlas sin cambiar su comportamiento y anotar el archivo de origen. No mover los originales.

| Regla | Archivo |
|---|---|
| Cronómetro y conciliación entre equipos | `src/lib/reader-timer.ts` |
| Día local, racha e ISBN | `src/lib/reading.ts` |
| Meta anual | `src/lib/reading-goal.ts` |
| Libros por mes y géneros | `src/lib/reading-stats.ts` |
| Sagas y detección del mismo libro en otro idioma | `src/lib/sagas.ts` |
| Tipos `Book`, `RecommendationOption` | `src/types.ts` |

## Rutas de la web que usa la app

Agregadas para la app. No renombrar ni quitar.

| Ruta | Uso |
|---|---|
| `POST /api/movil/<acción>` | Llama la función de servidor de la web. Cabecera `Authorization: Bearer`, cuerpo `{ "data": … }`, respuesta `{ "result": … }` o `{ "error": "…" }` |
| `GET /auth/movil` | Entrar con Google o Apple y volver a `leeconkoa://entrar` |
| `/auth/callback` y `/restablecer` | Confirmar el correo y elegir una contraseña nueva |

| Acción | Función |
|---|---|
| `preparar-cuenta` | `ensureMembership` |
| `recomendar` | `recommendBook` |
| `completar-libro` | `enrichBook` |
| `isbn` | `lookupIsbn` |
| `saga` | `findSaga` |
| `sugerencia` | `submitFeedback` |
| `eliminar-cuenta` | `deleteMyAccount` |

Cada función valida la sesión y los límites; la ruta no agrega permisos. `isbn` es pública también en la web.

## Cuenta

- Correo: `signUp` con `options.data = { privacy_version, contact_consent }` y `emailRedirectTo = https://librero-ia.ferova.com.co/auth/callback`.
- Casilla obligatoria: política de datos (`https://librero-ia.ferova.com.co/privacidad`). Casilla opcional: contacto por correo, sin marcar.
- La versión de la política está en `PRIVACY_VERSION` (`src/lib/legal.ts`). Si `profiles.privacy_version` está vacía o es **anterior** a la que conoce la app, pedir aceptación y guardar. Si es posterior, continuar: **nunca reemplazarla por una versión más antigua**.
- La sesión se guarda en el almacenamiento seguro del teléfono. Al cerrarla se borran los datos guardados de esa cuenta.
- Eliminar cuenta: función `deleteMyAccount` con `{ confirm: "ELIMINAR" }`, tras escribir ELIMINAR.

## Biblioteca

- Tabla `books`. Estados: `TBR` (Por leer), `READING` (Leyendo), `READ` (Leído), `PAUSED` (En pausa), `ABANDONED` (Abandonado).
- ISBN: `lookupIsbn`, que recibe el ISBN como texto. No usa IA.
- Título y autor: `enrichBook` con `{ title, author? }`. **Usa IA**: requiere el permiso de IA. Sin él, ofrecer ISBN o llenar los datos a mano.
- Pasar a Leyendo: `status: "READING"` y `started_reading_at` si estaba vacío.
- Volver a Por leer: confirmar primero; borra `started_reading_at`, `finished_reading_at`, `reading_speed_days` y pone `current_page` en 0.
- Marcar leído:
  - si estaba en lectura y terminó hoy, `finish_active_book(p_book, p_cycle, p_zone)`;
  - en otro caso, actualizar `status`, `finished_reading_at` y `current_page` como hace `markRead` en `src/routes/_authenticated/library.tsx`;
  - si la fecha no es hoy, después `set_finished_date(p_book, p_cycle, p_day, p_zone)` con el ciclo recién leído de la base.
- Al terminar, abrir siempre la ventana de estrellas y opinión: `user_rating` y `user_review`. Nunca activar `review_public`; si el texto queda vacío, ponerlo en `false`.

## Leer ahora

Copiar el comportamiento de `src/hooks/use-reading-session.ts` y `src/routes/_authenticated/ahora.tsx`.

| Acción | RPC |
|---|---|
| Ver sesiones abiertas | `reader_session_list()` |
| Iniciar, continuar o pausar | `reader_session_put(p_id, p_book, p_cycle, p_from, p_elapsed, p_running)` |
| Descartar | `reader_session_discard(p_id)` |
| Terminar y registrar | `close_reader_session(p_id, p_book, p_cycle, p_from, p_to, p_minutes, p_day, p_zone, p_note, p_finish)` |
| Avance sin cronómetro | `record_reading(p_book, p_cycle, p_from, p_to, p_day, p_zone, p_minutes: null, p_note: "")` |

- `p_id` es un UUID creado en el teléfono y se repite al reintentar: así el cierre no se duplica.
- Si `reader_session_put` devuelve `false`, esa sesión ya se cerró en otro equipo: empezar una nueva.
- El tiempo se calcula con la hora de inicio, no con un contador en segundo plano.
- Sin conexión, el cronómetro sigue en el teléfono y se concilia con `reconcile` al volver.
- La página nueva debe ser mayor que la actual y no superar el total. Minutos entre 1 y 1440. Nota de hasta 2000 caracteres.
- `p_day` es el día local `AAAA-MM-DD` y `p_zone` la zona horaria del teléfono.

## Oráculo

- Función `recommendBook` con `{ userRequest, books: [], exclude, direction }`.
  - `userRequest`: de 1 a 2000 caracteres.
  - `books`: enviar siempre vacío. El servidor lee la biblioteca por su cuenta y no confía en la del teléfono.
  - `exclude`: hasta 30 textos `Título · Autor` ya propuestos.
  - `direction`: `"similar"`, `"different"` o `null`. Es opcional y empieza en `null`.
- La respuesta trae `options`, `reasoning` y, si falla, `errorType`.
- Guardar como deseo: `reader_wishes`; el error `23505` significa que ya estaba. Leer ahora: si el libro ya existe (`sameWork`), actualizarlo; si no, insertarlo.
- **Permiso de IA** antes del primer uso, guardado en el teléfono por cuenta y revocable en Ajustes.
- **Reportar esta recomendación** en cada resultado: `submitFeedback` con `type: "other"` y un mensaje que empiece por `[Reporte de IA]`, con el título propuesto y el motivo.

## Sagas

- `sagaViews` agrupa el catálogo de `src/lib/sagas.ts`, los libros guardados y las sagas buscadas (`reader_sagas`).
- `findSaga` con `{ name, author }` usa IA: requiere el permiso. Un tomo sin `verified` se muestra como «sin confirmar».
- Una saga nunca aparece repetida por cada libro que la compone.

## Mi refugio

- Libros por mes y comparación con el año anterior: `completed_readings`, en páginas de 500.
- Meta: leer `reader_goals`; guardar con `set_reading_goal(p_year, p_goal)`. Preguntar en enero según `shouldAskGoal`.
- Lista de deseos para regalar: leer `reader_wish_links`, guardar con `reader_wish_link_save` y apagar con `reader_wish_link_off`. Se comparte `https://librero-ia.ferova.com.co/deseos/<token>` con la hoja del teléfono.

## Límites y Pro

- Los límites los decide el servidor. La app no los calcula ni los salta.
- Si un mensaje del servidor contiene `Lee con Koa Pro`, **no mostrarlo tal cual**:

| Caso | Texto en la app |
|---|---|
| Consultas del mes agotadas | Ya usaste tus consultas de este mes. Se renuevan el día 1. |
| 50 libros guardados | Llegaste al máximo de libros de tu biblioteca. |
| Cualquier otro | Esta función no está disponible en la app. |

- Si `deleteMyAccount` pide cancelar una suscripción: «Tienes una suscripción activa. Cancélala donde la contrataste y vuelve a intentarlo.»
- No mostrar Pro, precios, Whop, `/pro` ni frases como «hazlo en la web».

## Aspecto

Tema oscuro único.

| Uso | Color |
|---|---|
| Fondo | `#100f31` |
| Tarjeta | `#181839` |
| Ventana | `#232546` |
| Texto | `#e1e0fe` |
| Texto secundario | `#acafc8` |
| Botón principal | `#8d96fd`, con texto `#100f2e` |
| Acento | `#fcb953` |
| Éxito | `#40d9c1` |
| Error | `#ff9e9b` |

- Títulos en Inter Tight, texto en Plus Jakarta Sans, citas y reseñas en Literata.
- Koa: `public/koa/welcome.webp`, `read.webp`, `meditate.webp`, `celebrate.webp`. Ícono: `assets/icon-only.png`.
- Español neutro, de «tú», sin tecnicismos. Zonas táctiles de 44 puntos o más y texto que respeta el tamaño del sistema.
