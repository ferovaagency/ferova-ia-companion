# App de Lee con Koa para iPhone y Android

Estado: **programada en [`app-movil/`](../../app-movil), sin subir a las tiendas.** Todavía no se le ha pedido nada a Lovable.

| Archivo | Para qué sirve |
|---|---|
| Este | Estado, reparto del trabajo y pruebas |
| [mensajes-lovable.md](mensajes-lovable.md) | Los dos mensajes que necesita Lovable |
| [contrato.md](contrato.md) | Qué funciones y tablas usa la app y no se pueden romper |
| [ficha-tiendas.md](ficha-tiendas.md) | Textos, formularios de privacidad y notas para los revisores |
| [graficos/](graficos/) | Ícono e imagen destacada |

La versión anterior con Capacitor sigue descrita en [../tiendas.md](../tiendas.md) y queda como respaldo. Solo una de las dos se publica con el identificador `co.com.ferova.leeconkoa`.

## Quién hace qué

**Ya está hecho**

- Entrar con correo y con Google, crear cuenta, recuperar la contraseña y eliminar la cuenta.
- Leer ahora, Biblioteca (con código de barras), Oráculo, Sagas, Mi refugio, Lista de deseos y Ajustes.
- Uso sin conexión, recordatorio diario y accesos rápidos del ícono.
- En la web: `/restablecer`, la puerta de la app (`/api/movil/…`) y la página de acceso con Google (`/auth/movil`).

**Solo Lovable**

1. Agregar la app al proyecto ([mensaje 1](mensajes-lovable.md)).
2. Compilarla y firmarla en la nube.
3. Habilitar «Iniciar sesión con Apple» (mensaje 2).

**Solo la persona dueña**

1. Abrir [Apple Developer](https://developer.apple.com/programs/enroll/) (99 USD al año) y [Google Play Console](https://play.google.com/console/signup) (25 USD una vez).
2. Publicar la web, para que la app encuentre las páginas nuevas.
3. Reunir a unas 15 personas con Android: Google pide [12 durante 14 días seguidos](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) si la cuenta es personal y nueva.
4. Crear la cuenta de prueba para los revisores, completar las fichas y enviar.

La [promoción de Lovable](https://docs.lovable.dev/promotions/mobile-app-promo-december) cubre hasta 20 créditos del mensaje que agrega la app. Termina el 31 de diciembre de 2026 a las 23:59 CET (5:59 p. m. en Colombia). No vale para proyectos importados, remezclados o creados desde una plantilla. Se gasta al agregar la app, aunque se detenga el mensaje.

**Persona o empresa.** Una cuenta personal muestra tu nombre legal como vendedor en Apple. Una de organización exige una entidad legal y un número D-U-N-S. La política de datos nombra hoy a una persona con NIT; si no hay una empresa constituida, corresponde la cuenta personal.

## Trabajar en la app

```sh
cd app-movil
npm install
npm start            # abre la app en un teléfono con Expo
npm run typecheck
npm run compartido   # vuelve a copiar las reglas de src/lib después de cambiarlas
```

`src/compartido/` es una copia de las reglas de la web: no se edita a mano. `npm run test:rules` en la raíz falla si queda desactualizada.

Cuando exista `expo/`, el código vivo pasa a esa carpeta y `app-movil/` se elimina en el mismo cambio, para no mantener dos copias. Hay que actualizar entonces las rutas de `tests/app-movil.test.ts` y `scripts/compartido.mjs`.

### Entrar con Google

El proveedor de acceso es el de Lovable, que solo devuelve la sesión a la web. La app abre `/auth/movil`, que entra con Google, cifra la sesión con una clave de un solo uso creada en el teléfono y vuelve a la app por `leeconkoa://entrar`. La clave viaja en la parte de la dirección que no llega al servidor.

## Decisiones de la versión 1

| Tema | Decisión | Motivo |
|---|---|---|
| Identificador | `co.com.ferova.leeconkoa` en las dos tiendas | No se puede cambiar después de crear la app en cada tienda |
| Pantallas | Leer ahora, Biblioteca, Oráculo, Sagas y Mi refugio | Es lo que se usa a diario |
| Pro | No se vende ni se menciona | Las tiendas no aceptan el pago de Whop dentro de la app |
| Comunidad | Sin amistades, clubes ni reseñas públicas | Apple exige moderación completa del contenido de usuarios |
| Entrar | Correo y Google; con Apple antes de enviar a la App Store | Con Google, Apple exige una alternativa con más privacidad |
| Widgets | No | Lovable no los construye. Los reemplazan los accesos rápidos del ícono |

También quedan para después: cuaderno, bingos, calendarios, Adviento, foto de portada e importar de Goodreads. Siguen en la web con la misma cuenta.

### El riesgo que queda con Pro

Quien paga Pro en la web tendrá en la app el Oráculo sin tope y más de 50 libros, porque los límites los aplica el servidor. [Apple 3.1.3(b)](https://developer.apple.com/app-store/review/guidelines/) permite usar en la app lo comprado fuera **si también se ofrece como compra dentro de la app**. Lanzar sin mencionar Pro reduce el problema, pero no lo elimina. Las notas para el revisor lo dicen abiertamente: ocultarlo sería peor. La solución completa es vender Pro con las compras de Apple y Google y conciliarlas con `memberships`; se haría en la versión 1.1, o antes si Apple lo pide.

## Falta

- [ ] Revocar el acceso de Apple al eliminar la cuenta. [Apple lo pide](https://developer.apple.com/support/offering-account-deletion-in-your-app/) si se ofrece «Iniciar sesión con Apple». Necesita las claves de Apple: va en el mensaje 2.
- [ ] Probar en teléfonos reales la lista de abajo. Aquí se probó en un navegador, con datos simulados y las reglas reales de la base.

## Pruebas antes de enviar

Con una cuenta de prueba, nunca con la tuya: **las versiones de prueba escriben en la base de datos real.**

- [ ] Crear cuenta, confirmar el correo, entrar, cerrar sesión y volver a entrar.
- [ ] Entrar con una cuenta de la web y ver los mismos libros, metas y sagas.
- [ ] Iniciar el cronómetro en la app, pausarlo en la web y verlo pausado en la app.
- [ ] Cerrar la app con el cronómetro andando: al volver, el tiempo es correcto.
- [ ] Modo avión: iniciar, pausar, recuperar la conexión y ver el tiempo guardado una sola vez.
- [ ] Tocar «Guardar» dos veces al terminar: queda una sola sesión.
- [ ] Terminar un libro abre las estrellas y la opinión; cuenta en el mes y en la meta.
- [ ] Rechazar el permiso de IA: el Oráculo no envía nada y el resto funciona.
- [ ] Rechazar cámara y notificaciones: se puede seguir sin ellas.
- [ ] Agotar las 3 consultas gratis: el mensaje no menciona Pro ni precios.
- [ ] Ninguna pantalla muestra Pro, precios, Whop o un enlace a `/pro`.
- [ ] Eliminar la cuenta de prueba borra los datos y cierra la sesión.
- [ ] Texto grande del sistema, lector de pantalla y una pantalla pequeña.

## Reglas para no romper apps instaladas

- Las apps instaladas pueden tardar meses en actualizarse. No renombrar, mover ni quitar funciones de servidor, RPC, tablas o columnas que usen.
- Los cambios de servidor llegan al publicar la web; los de base de datos, de inmediato; los de pantallas necesitan una versión nueva en las tiendas.
