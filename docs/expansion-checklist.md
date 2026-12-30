# Approved expansion — incremental delivery

Baseline: local HEAD `04c6e88` (Google callback fix), confirmed before edits. Production publishing is not authorized. No existing reading RPC, supplied Koa image, scanner, import, notebook or chat is replaced.

## Cycle 1 acceptance
- [x] Implemented native 3×3 / 4×4 / 5×5 private bingo draft editor.
- [x] Title, purpose, optional dates, reuse rule, per-cell book conditions or experiences.
- [x] Five original starter templates, editable before activation.
- [x] Owner-only persistence; draft edit/delete, activation, individual cell assignment; database tests passed.
- [x] Completion linked to authoritative completed readings; no experience reading streak; database tests passed.
- [x] Settings, creator, useful help, changelog and public FAQ/feedback implemented.
- [x] Independent nonadmin database isolation tests.
- [ ] Signed-in browser editor save/reload, mobile grids and keyboard/dialog acceptance: session mint found multiple users; `--self` found no account for the requesting user. No other account was selected without authorization. Sign in in the preview to continue this acceptance.

## Remaining implementation / acceptance
- Public oracle demo with durable abuse protection remains unimplemented.
- Whole-app signed-in mobile/desktop keyboard, offline, dialogs and integration audit.
- Cycle 4 details and limitations below supersede earlier pending statuses.

## External acceptance / limits
- GitHub sync is managed by Lovable; the agent cannot inspect connection/status or push main. Verify synchronized branch in Project settings → Git. No manual git changes were made.
- Real Google OAuth, physical camera/microphone and complete production checks have not been performed.
- Hosted builds/type checks are automatic; no manual build command is run.

## Test results
- `tests/bingo-database.mjs`: **19/19 passed**, isolated PGlite with actual `authenticated` and `anon` roles, never superuser-only assertions. Covers 3/4/5 dimensions, forged ownership, frozen active boards, experience without streak, cross-reader book rejection, real completion evidence, page conditions, no reuse, retry idempotency, outsider read/write/RPC denial and direct progress write denial.
- `tests/reader-database.mjs`: **13/13 passed**, including private notes, quotas, actual page progress, direct finish, unknown pages, timer retries and stale progress.
- `tests/reader-timer.mjs`: **8/8 passed**. Total: **40 passing assertions**.
- Automatic build/typecheck: latest observed entry **build OK**, 2026-11-15 16:05:12 UTC; prior RPC-nullability errors resolved through a typed client extension, without editing generated files.
- Live schema read verified both new tables after applying `drizzle/migrations/0003_private_reading_bingos.sql`; existing migrations were not reapplied to production.
- Chromium public checks: 1280×1800 desktop and 390×844 mobile FAQ, expanded questions, canonical, home help navigation and no horizontal overflow passed. Signed-out `/adventures` correctly redirects to `/auth`. No browser runtime errors captured. Screenshots inspected.
- Public contact: a clearly marked QA message was submitted through the real form and success appeared. No mocked request or persistence was used. The test message remains identifiable in admin feedback.
- Database linter: one existing locked AI usage table without policies and seven authenticated SECURITY DEFINER warnings. New bingo RPC intentionally callable by authenticated readers, checks `auth.uid()` ownership and book evidence, and denies anonymous callers. No claim of comprehensive security certification.
- Unverified: signed-in editor workflow, whole-route visual/keyboard/offline audit, Google OAuth end-to-end, device media, clubs/member permissions and reward ledger. See cycle 2 below for calendar acceptance limits.

## Cycle 2 — calendars, lists and emotional signals
- [x] Connected Advent and monthly calendars to Aventuras, lists to navigation, and ratings to each book detail page.
- [x] Advent prepares 24 distinct verified catalog discoveries for the dynamically derived next year; all shelf statuses and wishes excluded; normalized ISBN/title-author deduplication enforced in selection and atomic installation.
- [x] Server and database enforce December 1–24 opening according to reader timezone, catch-up through December 31; November is preparation only.
- [x] Opened windows persist and cannot be regenerated. Before revealing an unopened window, recheck shelf and wishes; replace a duplicate using verified candidates.
- [x] Save creates both a wish and the annual named list membership idempotently. Monthly suggestions use the current-year list.
- [x] Twelve separate monthly chapters, stored preferences/context and replaceable suggestions.
- [x] Custom list create/edit/delete, multiple lists per book, add/remove and authoritative reordering.
- [x] Existing stars/reviews preserved; optional tears, immersion, tags, tiers/rank and per-page/chapter notebook feelings; no reading activity from these writes.
- [x] Recommendation server now loads the actual owner shelf, ratings, preferences and emotional signals; ignores caller-provided shelf. Similar/different selector and quota enforced.
- [x] Fixed the pending window-opening serialization build error by returning a validated plain catalog object.
- [x] Verified live schema contains all five calendar/list/feeling tables and four supporting RPCs; reused already-applied migrations 0004/0005, no duplicate production migration.
- [x] `tests/discoveries-database.mjs`: **30 passing assertions**, isolated real authenticated/anonymous roles. Includes all-status and wish exclusions, normalized ISBN/title deduplication, batch rollback, 24/12 persistence, immutable opened windows, next-year list, repeat save, list CRUD/order/multiple membership, outsider denial, ratings preservation and no additional reading events.
- [x] Date RPC tests replace only the clock in isolated migration SQL, exercising actual timezone gate and duplicate replacement; production functions are unchanged.
- [x] `tests/discoveries-rules.test.ts`: **5 passed** for normalized identities, ISBN editions, timezone boundary, catch-up and intensity limits.
- [x] Existing bingo/reader/timer tests remain **40/40 passing**; total **75 passing assertions/tests**.
- [x] Automatic build/typecheck **build OK**, latest observed 2026-11-15 16:35:09 UTC.
- [x] Public Chromium desktop/mobile smoke check: home/FAQ rendered, mobile FAQ no horizontal overflow, no runtime errors; signed-out lists/adventures redirect to auth. Mobile screenshot inspected.
- [ ] Signed-in end-to-end calendar/list/rating acceptance: no requesting-user session available; no unrelated user's session minted or used. Existing earlier self-mint attempt found no matching requesting-user account.
- [ ] Live AI/catalog selection, sufficient-candidate behavior and actual cover rendering not exercised through a signed-in flow. Catalog failure paths preserve opened entries and report insufficient verified candidates; do not equate isolated database fixtures with real catalog verification.
- [ ] Full signed-in desktop/mobile dialog, keyboard and reload audit remains pending.
- Production was not published. GitHub synchronization is managed externally and was not independently verified.

## Next cycle priorities
1. Finish signed-in Aventuras acceptance, then add copy/shared participation, per-cell three-option oracle and reviewed OCR with credit.
2. Complete signed-in calendar preparation/reveal/save, monthly replacement, list CRUD/reload and rating acceptance with the requesting user's authorized session.
3. Complete social signed-in acceptance and refinements, then shelf/rewards; keep OCR and protected public-demo work explicit.

## Cycle 3 — social privacy, clubs and individual shared adventures
Starting branch supplied by user: main `61a2c26`; no checkout, manual commit, push or production publish performed. GitHub synchronization remains platform-managed and independently unverified.

### Implemented
- [x] Separate social profile with unique lowercase @handle, name and editable bio; private by default. Existing account profiles and private books/notebook policies unchanged.
- [x] Private avatar/cover bucket, 5 MB cap, MIME/extension/path checks in storage policies; browser decodes and re-encodes JPG/PNG/WebP, strips metadata and bounds image dimensions. Private media downloads use viewer RLS and revocable object URLs, not public or long-lived signed URLs.
- [x] Independent private/friends/specific-club/public visibility for profile and each explicitly shared book, stars, list or active bingo. Explicit consent UI identifies the projection; lists disclose their current and future title membership. No notes, emotion journal, full book metadata, emails or auth fields in projections.
- [x] Public URL `/u/$handle`, anonymous viewer preview and `/community` for explicitly public profiles/adventures. Public profile metadata remains generic/noindex rather than exposing private profile details.
- [x] Friend request/accept/reject/cancel/remove, block/unblock and report. Reports are persisted and available to verified admins for review/status actions.
- [x] Private club create, owner-only invitations/removal, recipient-only invitation acceptance/decline, member leave; role writes RPC-only. Security-definer membership helpers avoid recursive policies.
- [x] Shared bingo discovery for public/friend/club audience; joining makes one immutable individual active copy with separate owned progress. Existing real-completion RPC and private active board rules reused unchanged.
- [x] Joint reading created from owner's actual book, optional goal and chapter count; participants select a matching owned edition. Edition-independent percentage derives from actual stored page progress. Comments read/write gated on a proportional chapter threshold and membership; own comment delete available.
- [x] Group streak and contributions derive only from qualifying reading sessions/direct-finish streak evidence, with deduplicated reader/day aggregation; no reading event or reward created by social actions. Leaving closes participation and retains past qualifying days so others' streak is not erased.
- [x] Five-nav Discover/Library/Read/Adventures/My refuge; notebook, lists and settings stay reachable. Settings privacy copy updated, mobile header allowed to wrap instead of overflow.
- [x] Applied additive migrations 0006–0010 once, generated types refreshed by each migration. Live query confirmed all 11 social tables; bucket verified private with 5 MB limit. Corrected joint-author and storage-policy name binding regressions.

### Exact verification
- `tests/social-database.mjs`: **27 passing assertions**, using isolated authenticated owner/member/friend/outsider plus anonymous roles; fixture setup privileged, behavior assertions not superuser. Covers private default, handle uniqueness, forged ownership, no implicit shelf/notebook publishing, sender acceptance misuse, friend visibility, direct role-write denial, owner/member club roles, wrong-recipient invite misuse, club visibility, exact star projection, privacy revocation, forged sharing, immutable individual copy/retry, foreign/incomplete book rejection, experience without reading, correct joint identity, edition percent, spoiler access, qualifying streak/day dedup, block access, leave revocation/retained streak, media path/MIME/size/revocation, ordinary report visibility/status denial, verified admin report resolution and member escalation denial.
- Existing tests rerun: bingo **19**, discoveries DB **30**, reader DB **13**, timer **8**, discovery rules **5**; previous **75** retained. Total **102** checks.
- Automatic build/typecheck: **build OK** observed 2026-11-15 21:12:49 UTC.
- Chromium: 1280×1800 desktop and 390×844 mobile unavailable-profile/public preview safe state, no horizontal overflow; signed-out refuge/club/adventures redirected to auth; FAQ remained available. No page runtime errors. Screenshots inspected. Public community empty state checked separately.
- Requesting-user session: `lovable auth-session --json --self` returned no matching requesting-user account. No unrelated user's session minted or used. Therefore live signed-in persistence, uploads, friend/member workflows, five-nav layout and dialogs are **not** claimed end-to-end verified; isolated database tests are not a substitute.

## Cycle 4 — creative adventures, private shelf and rewards
### Implemented
- [x] Device image OCR through authenticated quota-checked server function: MIME, magic bytes, 5 MB checks; rejects URLs/SVG; image text treated as untrusted data. Native 3/4/5 editable draft with source credit and mandatory review checkbox. Saving never completes cells.
- [x] Per-cell Oracle loads owner board/context/preferences, filters catalog-verified owned/external candidates by exact conditions, requests 3 distinct supplied identities, rejects insufficient results. Owned choices use existing assignment/completion RPC; external choices reverify then save only to wishes.
- [x] Shelf/list switch, original vector fern/lamp/books/moon decorations and supplied Koa retained. Crop preview with horizontal/vertical/zoom, re-encoded WebP upload, server owner/MIME/signature/size checks, separate private cover path preserving ISBN/import/catalog fallback. Private viewer-authorized bucket downloads, no public URLs.
- [x] Owner/day unique reward ledger from advancing sessions or direct-finish streak evidence only; repeat calls/multiple finishes deduplicate; retained inventory and equip/deactivate persist. No notes/timer-only/bingo/calendar awards.
- [x] Authorized public/accepted-friend/actual-member text privacy preview without impersonation, using safe title/author/star/list/bingo projections. No private review/emotions/notebook/auth fields.
- [x] Explicit edition chapter-end arrays validated and fail-closed discussion access until pages reach the chosen end; disjoint participation intervals exclude gap events and repeated joins preserve counts.
- [x] Monthly direction forwarded, Google try/catch/finally clears rejected loading while callback/bearer/hydration preserved; npm lock synchronized and npm ci dry-run succeeded. Help/changelog updated.
- [x] Additive migrations 0011/0012 applied once; live queries confirmed reward/interval tables, cover/credit fields and preview/reward/chapter functions.

### Evidence / remaining limits
- Prior 102 checks rerun and passed: social 27, bingo 19, discovery DB 30, reader DB 13, timer 8, discovery rules 5.
- Creative DB suite: 38 passed (27 repeated social baseline + 11 new). Covers reward retry/owner/direct-write denial/equipment, no note rewards, chapter fail-closed and invalid limits, rejoin gap exclusion, foreign chapter denial, private cover paths and anon media denial, arbitrary preview targets, actual friend/member preview and exact stars without private review.
- Creative rules: 6 passed for spoofed MIME, >5 MB, URLs/SVG, exact 9/16/25 labels, source credit and unknown/250/251-page eligibility. Unique coverage total 119 (102 + 17); baseline repetition not double counted.
- Latest automatic build/typecheck observed build OK. Chromium public auth/FAQ render and protected adventures/library/refuge redirect correctly signed-out; 1280x1800/390x844 auth screenshots inspected, no overflow or page errors. npm ci dry-run successful.
- [ ] Live authenticated OCR/catalog/upload/reward/preview/discussion checks blocked: platform refused synthetic QA account creation as unavailable. No synthetic account created, unrelated account used, credentials exposed or bypass added. No requesting-user session available; real AI result not claimed verified.
- [ ] Full authenticated keyboard/mobile/dialog/offline audit pending session access.
- [ ] Preview media/full bingo-cell rendering still pending; text/list/star projections are implemented, private media omitted rather than delivered with owner privileges.
- [ ] Full server raster decoding/metadata stripping remains pending; server currently validates signature/MIME/size and browser performs decode/re-encode/dimension checks.
- [ ] Abuse-protected public Oracle demo remains unimplemented. Whole expansion is not complete.
- No production publication; GitHub sync independently unverified; Google/camera/microphone end-to-end not claimed tested.

## Direct repository follow-up — 2026-11-15 (Bogotá)

- Reviewed main `b686fd5` directly. That commit already contains server raster decoding, public demo quotas, relationship-probe restrictions and identity-cache cleanup; the unchecked cycle-4 entries above describe its earlier state.
- Added migration `0015_immutable_reward_evidence`: reward eligibility is anchored to each session/completion identity, not recalculated from mutable dates. Correcting or deleting a session retains earned inventory without generating new prizes. Genuine new reading remains eligible; retries and same-day sessions deduplicate.
- Added private-cover loading/error fallback to the catalog cover and then a labelled placeholder, including rejected downloads and broken public image URLs.
- Identity transitions release their loading state even when route loading fails. Permission revocation still clears the current tab when browser storage is disabled.
- Added repository-owned test dependencies, Vitest configuration and `npm test` / `npm run typecheck` commands. Database tests use isolated PGlite with authenticated/anonymous roles, never the production database.
- Direct Supabase inspection was denied by the connected account. Migration 0015 is **not applied to the hosted database** by this follow-up. Its existing predecessor migrations must already be applied before running it; do not reapply historical migrations.
- Local Chromium cannot start: its socket operation is denied by the execution environment. No new visual or signed-in browser acceptance is claimed. Google OAuth, physical camera/microphone, real catalog AI flows and complete signed-in mobile/keyboard/offline acceptance remain external checks.
- No production publish requested or performed.
- Direct verification: **134 unique checks passed** (16 rule tests; 8 timer checks; 13 reading DB; 19 bingo DB; 30 discovery DB; 44 cumulative audit DB; 4 reward regressions). TypeScript and production build passed. Build reports the existing large-chunk advisory; it is not a build failure.

## Oráculo, metas, estadísticas, sagas y lista de deseos — 2026-12-28

- [x] Oráculo: sin selector de minutos, sensación opcional, texto en ventana que se lee como párrafo. Las apps anteriores siguen enviando `direction` y el servidor lo acepta.
- [x] Oráculo: compara la obra (títulos original y traducido) con la estantería y con lo ya propuesto; segunda revisión contra ediciones repetidas y temas hirientes, que si falla no bloquea la respuesta.
- [x] Historial de sugerencias: solo títulos, nunca el texto escrito. De ahí se deduce si la siguió, la guardó o empezó otro libro.
- [x] Al terminar un libro (biblioteca, Leer y ficha) se abre estrellas y opinión; no publica reseñas por su cuenta.
- [x] Meta por año con pregunta de año nuevo; estadísticas por mes, año anterior y géneros desde `completed_readings`.
- [x] Sagas en Aventuras: catálogo fijo, sagas de la estantería y búsqueda contrastada con Open Library ("Por confirmar" si no aparece).
- [x] Enlace de lista de deseos: apagado por defecto, revocable, solo muestra los campos elegidos.
- [x] Migración `0026_goals_oracle_history_sagas_wish_link` aplicada en la base alojada (Lovable la registró como `0017_…`, con el mismo contenido).
- [x] Sagas: un tomo suelto sin confirmar no crea una saga; nombres escritos distinto se unen y las sagas de un mismo universo se agrupan.
- [ ] Probar con IA y catálogo reales: calidad del Oráculo y búsqueda de sagas. Aquí solo se probó la lógica y la interfaz con datos simulados.
- [ ] Publicar nueva versión de las apps de tienda para que reciban la interfaz.

## Leer ahora: cronómetro en la cuenta y pantalla rápida — 2026-12-28

- [x] Migración `0027_active_reading_sessions`: la sesión en curso vive en la cuenta, solo accesible por funciones que validan al dueño. Iniciar y pausar no escriben historial; la lectura se registra solo con `close_reader_session` (o `record_reading` si no hay cronómetro).
- [x] Un solo libro en marcha a la vez. Sin conexión el tiempo cuenta en el equipo y se guarda al volver; una sesión ya cerrada no se revive.
- [x] `/ahora`: iniciar, pausar, terminar y anotar página, instalable como icono. Accesos directos `/ahora?accion=iniciar|pausar|terminar`.
- [x] Aplicar la migración 0027 en la base alojada. Sin ella el cronómetro sigue funcionando, solo en cada equipo.
- [ ] Probar el icono en un iPhone y un Android reales. Aquí solo se probó en Chromium con datos simulados.
- [ ] Widget nativo: pendiente hasta que haya apps publicadas; un icono web no puede mostrar el tiempo corriendo.

## App nativa y recuperación de contraseña — 2026-12-29

- [x] Recuperar la contraseña: `/auth` envía el enlace y `/restablecer` guarda la nueva. También sirve a quien entró con Google y quiere una contraseña.
- [x] App nativa en `app-movil/` (Expo): entrar, leer, biblioteca, oráculo, sagas, refugio, deseos y ajustes. Usa las mismas RPC y límites; no escribe historial por su cuenta.
- [x] `/api/movil/<acción>` y `/auth/movil`: solo puertas a funciones y acceso que ya existían.
- [x] Recorrido completo en Chromium contra la base de pruebas con las migraciones reales, incluido el uso sin conexión.
- [ ] Publicar la web: sin eso la app no encuentra `/api/movil`, `/auth/movil` ni `/restablecer`.
- [ ] Probar en un iPhone y un Android reales: cámara, notificaciones, accesos rápidos y acceso con Google.
- [ ] Agregar la app en Lovable, compilar, firmar y enviar a las tiendas.
- [ ] Iniciar sesión con Apple y revocación al eliminar la cuenta: esperan la cuenta de Apple.
