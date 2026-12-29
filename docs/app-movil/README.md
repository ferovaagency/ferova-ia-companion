# App de Lee con Koa para iPhone y Android, hecha en Lovable

Estado: **preparada, sin empezar.** Todavía no se le ha pedido nada a Lovable.

| Archivo | Para qué sirve |
|---|---|
| Este | Decisiones, orden de trabajo y pruebas |
| [mensajes-lovable.md](mensajes-lovable.md) | Los mensajes listos para pegar, en orden |
| [contrato.md](contrato.md) | Qué funciones y tablas debe usar la app. Lovable lo lee desde el repositorio |
| [ficha-tiendas.md](ficha-tiendas.md) | Textos, formularios de privacidad y notas para los revisores |
| [graficos/](graficos/) | Ícono e imagen destacada |

La versión anterior con Capacitor sigue descrita en [../tiendas.md](../tiendas.md) y queda como respaldo. Solo una de las dos se publica con el identificador `co.com.ferova.leeconkoa`.

## Antes del primer mensaje

- [ ] Esta carpeta está en `main`, para que Lovable pueda leer `contrato.md`.
- [ ] La web está publicada. La app instalada usa la web publicada como servidor.
- [ ] Hay algunos créditos disponibles: la promoción los usa primero y después los devuelve.
- [ ] Aceptas que la app **no se puede quitar** del proyecto después de agregarla.

La [promoción de Lovable](https://docs.lovable.dev/promotions/mobile-app-promo-december) cubre hasta 20 créditos del mensaje que agrega la app. Termina el 31 de diciembre de 2026 a las 23:59 CET (5:59 p. m. en Colombia). No vale para proyectos importados, remezclados o creados desde una plantilla. Se gasta al agregar la app, aunque se detenga el mensaje.

## Decisiones propuestas para la versión 1

| Tema | Propuesta | Motivo |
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

## Falta en el servidor

1. **«Olvidé mi contraseña» no existe**, ni en la web ni en la app. Hace falta una página web `/restablecer` para elegir la contraseña nueva. Sin eso, quien la olvide no puede entrar.
2. **Revocar el acceso de Apple al eliminar la cuenta.** [Apple lo pide](https://developer.apple.com/support/offering-account-deletion-in-your-app/) si se ofrece «Iniciar sesión con Apple». Hoy `deleteMyAccount` no lo hace. Va en el mensaje 5.
3. **Política de datos.** Antes de enviar, agregar la app móvil, los recordatorios y «Iniciar sesión con Apple», y subir `PRIVACY_VERSION`.

## Orden de trabajo

| Paso | Quién | Qué |
|---|---|---|
| 1 | Tú | Abrir [Apple Developer](https://developer.apple.com/programs/enroll/) (99 USD al año) y [Google Play Console](https://play.google.com/console/signup) (25 USD una vez) |
| 2 | Tú o Claude | Enviar el mensaje 1 a Lovable y elegir «Stop here» o «Continue» si se detiene en 20 créditos |
| 3 | Tú | Probar en Android con «Try on Android»: no necesita cuenta |
| 4 | Tú o Claude | Mensajes 2, 3 y 4, probando después de cada uno |
| 5 | Claude | Revisar el código que Lovable deje en `main` contra `contrato.md` |
| 6 | Tú o Claude | Mensaje 5 cuando Apple active la cuenta |
| 7 | Tú | Publicar la web, subir a TestFlight y descargar el `.aab` |
| 8 | Tú | Prueba cerrada de Google: [12 personas durante 14 días seguidos](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) si la cuenta es personal y nueva |
| 9 | Tú | Completar la ficha y enviar a revisión |

Conviene reunir desde ya a 15 personas con Android para la prueba cerrada: si alguna se sale, sigues teniendo 12.

**Persona o empresa.** Una cuenta personal muestra tu nombre legal como vendedor en Apple. Una de organización exige una entidad legal y un número D-U-N-S. La política de datos nombra hoy a una persona con NIT; si no hay una empresa constituida, corresponde la cuenta personal.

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
