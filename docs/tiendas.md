# Lee con Koa en Play Store y App Store

> El plan actual es la app nativa de `app-movil/`, que Lovable compila y firma: [app-movil/README.md](app-movil/README.md). Este documento describe la versión con Capacitor, que queda como respaldo.

La app de tienda (Capacitor 8) lleva **la interfaz dentro del paquete**, como Kindle o Goodreads. Abre al instante, sin cargar la web; solo los datos (libros, Oráculo, Koa y planes) se piden a `https://librero-ia.ferova.com.co`.

- Identificador: `co.com.ferova.leeconkoa` (Android `applicationId` e iOS Bundle ID).
- Proyectos nativos: `android/` (Android Studio) e `ios/` (Xcode, solo en Mac).
- `npm run mobile:build` compila la interfaz en modo de una sola página (`KOA_MOBILE=1` → `_shell.html`), la copia a `mobile/www` y la sincroniza con los dos proyectos. `mobile/www` no se versiona: es resultado del build.

## Cómo habla la app con el servidor

- **Funciones de servidor:** `src/start.ts` usa `nativeAwareFetch` (`src/lib/platform.ts`). Dentro de la app, `/_serverFn/...` va a producción con el token del lector en `Authorization`.
- **CORS:** `src/lib/native-cors.ts` solo responde a los orígenes de Capacitor (`capacitor://localhost` en iOS, `https://localhost` en Android), solo en `/_serverFn` y `/api/`, y nunca con cookies.
- **Identificadores de funciones:** `vite.config.ts` los fija con la ruta relativa y el nombre, así coinciden entre el build de Lovable y el de la app. Renombrar o mover una función de servidor rompe las versiones de la app ya instaladas: conviene agregar funciones nuevas y retirar las viejas solo cuando nadie use versiones antiguas.
- **Orden de publicación:** primero se publica la web en Lovable (trae el CORS), después se compila y prueba la app.
- **Cambios de interfaz:** ya no llegan solos a la app. Se compila (`npm run mobile:build`) y se sube una versión nueva a las tiendas. Los cambios solo de servidor o de base de datos sí llegan sin actualizar.

## Comportamiento nativo (src/lib/native-shell.ts)

- La portada de venta no aparece: la app entra directo a Descubrir (o a iniciar sesión).
- El botón «atrás» de Android retrocede y, en la primera pantalla, cierra la app.
- Los enlaces externos (Amazon, redes, Whop) se abren fuera de la app, y los de `librero-ia.ferova.com.co` dentro.
- Se respetan la muesca, la isla dinámica y la barra de gestos (`viewport-fit=cover` y `env(safe-area-inset-*)`).
- Al compartir se abre la hoja nativa del teléfono (`@capacitor/share`).

## Ya resuelto en el código

| Requisito | Dónde |
|---|---|
| Sin compras externas dentro de la app (Apple 3.1.1, pagos de Google Play) | `src/lib/platform.ts`: en la app nativa se ocultan los banners Pro, el botón «Pasar a Pro», los precios, la página `/pro` y el enlace a Whop. Quien pagó en la web conserva Pro. |
| Eliminar la cuenta desde la app (Apple 5.1.1(v), Google Play) | Ajustes → «Eliminar mi cuenta». Usa `src/lib/account.functions.ts` y la migración `0019_delete_reader_account.sql`. |
| Inicio con Google bloqueado en vistas web | En la app nativa solo aparece correo y contraseña. Por eso tampoco se exige «Iniciar sesión con Apple» (Apple 4.8). |
| Correos de confirmación con enlace a la web, no a la app | `appUrl()` en `src/routes/auth.tsx`. |
| Cámara para el escáner de ISBN | `NSCameraUsageDescription` en `ios/App/App/Info.plist`; permiso `CAMERA` en `AndroidManifest.xml`. |
| Compartir nativo | `@capacitor/share`; `src/lib/share.ts` lo usa cuando existe. |

## Pendiente antes de enviar

1. **Publicar la web en Lovable antes de probar la app.** Trae el CORS que la app necesita. Las migraciones 0018 y 0019 ya están aplicadas.
2. ~~**Política de privacidad pública.**~~ Hecho: `https://librero-ia.ferova.com.co/privacidad` (`src/routes/privacidad.tsx`, datos del responsable en `src/lib/legal.ts`).
3. ~~**Página pública para pedir el borrado.**~~ Hecho: `https://librero-ia.ferova.com.co/privacidad#borrar-cuenta`. Es el enlace que pide Play Console en «Seguridad de los datos».
4. **Cuentas de desarrollador.**
   - Google Play Console: 25 USD, pago único.
   - Apple Developer Program: 99 USD al año. Como organización necesita número D-U-N-S.
5. ~~**Iconos y pantalla de inicio.**~~ Hecho. Las fuentes están en `assets/` (ícono de 1024×1024 sin transparencia y pantalla de inicio de 2732×2732, sacados de `public/koa/icon.webp`). Para regenerarlos:
   `npx @capacitor/assets generate --iconBackgroundColor '#0c0d21' --splashBackgroundColor '#14122b'`
   y borrar la carpeta `icons/` y `public/manifest.webmanifest` que crea para la web.
6. **Ficha de cada tienda.**
   - Nombre, subtítulo y descripción corta y larga.
   - Capturas: teléfono 6,7" y 6,5" para iOS; teléfono para Android.
   - Categoría: Libros y referencias.
   - Clasificación por edad y correo de soporte.
7. **Formularios de privacidad.** En Google es «Seguridad de los datos» y en Apple «Etiquetas de privacidad». Se declaran el correo (cuenta), el contenido del usuario (notas y fotos) y los identificadores de uso.
8. **Cuenta de prueba para la revisión de Apple y Google.** Un correo y una contraseña con libros cargados. Se entregan en el formulario de la tienda, nunca en el repositorio.
9. **Riesgo de rechazo de Apple por «solo un sitio web» (4.2).** Para mitigarlo, conviene sumar funciones nativas antes del envío: notificaciones de racha y del Adviento, y el escáner con la cámara nativa.

## Compilar

Android (Windows o Mac, con Android Studio):

```powershell
npm run mobile:build
npm run mobile:android
```

Sin Android Studio, desde la terminal (JDK 21 y SDK en la carpeta del usuario):

```powershell
cd android
.\gradlew.bat bundleRelease
```

El `.aab` queda en `android/app/build/outputs/bundle/release/`. Gradle firma con la llave de subida descrita en `~/.leeconkoa/keystore.properties` (o en la ruta de `KOA_KEYSTORE_PROPERTIES`): `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. Esa llave y su contraseña nunca van al repositorio. Antes de cada envío sube `versionCode` en `android/app/build.gradle`. Se sube a Play Console, primero a «Prueba interna».

iOS (solo en Mac, con Xcode):

```bash
npm run mobile:build
npm run mobile:ios
```

En Xcode: elige el equipo de firma, sube «Version» y «Build», y luego Product → Archive → Distribute App → App Store Connect → TestFlight.

## Más adelante

- Inicio con Google nativo (Credential Manager en Android, Google Sign-In en iOS) y, con él, «Iniciar sesión con Apple».
- Compras dentro de la app si se quiere vender Pro desde la app: StoreKit, Google Play Billing o RevenueCat, conciliado con la tabla `memberships`.
- Biblioteca y lectura sin conexión: guardar en el teléfono la caché de React Query de cada lector y borrarla al cerrar sesión.
- Notificaciones push (`@capacitor/push-notifications`) para la racha y las ventanas del Adviento.
