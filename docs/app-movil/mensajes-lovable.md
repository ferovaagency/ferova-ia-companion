# Lo único que hace Lovable

La app ya está programada en [`app-movil/`](../../app-movil). Lovable solo hace lo que no se puede hacer desde fuera: crear la app dentro del proyecto, compilarla en la nube y firmarla.

Los mensajes se pegan en el chat principal del proyecto **Lee Con Kkoa**, no en un borrador.

## Mensaje 1. Agregar la app con nuestro código

Antes de enviarlo: `app-movil/` está en `main` y la web está publicada. **Agregar la app no se puede deshacer.**

```text
Agrega a este proyecto una app nativa para iPhone y Android. Comparte con la web los datos, las cuentas y el servidor; no es una app independiente.

La app ya está programada en la carpeta app-movil/ de este repositorio, con Expo. No diseñes ni programes pantallas nuevas. Crea la carpeta de la app como la necesites y copia dentro el contenido de app-movil/ (app, src, assets, scripts, app.json, tsconfig.json y dependencias de package.json), en lugar de la plantilla.

Conserva exactamente:
- Nombre: Lee con Koa
- Bundle ID de iOS y package name de Android: co.com.ferova.leeconkoa
- Esquema de enlaces: leeconkoa
- Solo teléfono, vertical y tema oscuro
- Íconos de app-movil/assets y los textos de permisos de app.json

Si tu versión de Expo es distinta, ajusta solo las versiones de las dependencias. No cambies la web, el servidor, la base de datos ni las políticas. No borres app-movil/. No agregues compras, precios ni menciones de Pro.

Comprueba que compila en iPhone y Android y que se abre la pantalla de entrar. Al terminar dime qué archivos cambiaste respecto a app-movil/ y por qué.
```

Si Lovable no copia bien el código o se detiene en 20 créditos, basta con que exista la carpeta `expo/`: Claude pone el código ahí por GitHub, sin más mensajes.

## Mensaje 2. Iniciar sesión con Apple

Solo cuando la cuenta de Apple esté activa. Las claves se escriben en el formulario seguro de Lovable, nunca en el chat. Hoy el servicio de acceso de Lovable responde que Apple no está habilitado para este proyecto.

```text
Activa «Iniciar sesión con Apple» en este proyecto con mis credenciales de Apple, para que /~oauth/initiate acepte provider=apple igual que google. El botón de la app y la página /auth/movil ya están programados: no los cambies.

Al eliminar una cuenta que entró con Apple, revoca también sus tokens con la API de Apple, dentro de deleteMyAccount y sin cambiar su nombre, ruta ni entrada. Si Apple no responde, la cuenta debe eliminarse igual.

Dime cómo probar las dos cosas.
```

Después, Claude enciende el botón con `EXPO_PUBLIC_APPLE=1`.

## Botones, no mensajes

- Conectar las cuentas de Apple y Google Play.
- Compilar y subir a TestFlight; descargar el `.aab` para Google Play.
