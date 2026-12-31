# Avisos por correo de solicitudes nuevas

Cuando alguien escribe en Lee con Koa, Ferova One, seoparaecommerce.co o
ferova.com.co, llega un correo a gerencia@seoparaecommerce.co con los datos y el
enlace al panel. Al responder ese correo, la respuesta va a la persona que
escribió (encabezado Reply-To) y su contestación llega al mismo Gmail.

## Cómo funciona

1. La solicitud se guarda en su tabla de siempre.
2. Un disparador de esa base guarda un aviso en `avisos_correo` y llama a
   `POST /api/public/aviso` de esta app con `{ sitio, id, token }`.
3. Esta app lee el aviso con ese token (`aviso_correo_tomar`), envía el correo por
   Lovable y lo marca (`aviso_correo_marcar`). Al salir, se borra la copia de los datos.

El destinatario es fijo y el contenido sale solo de la base, así que una llamada
inventada no envía nada. No hay claves compartidas que guardar.

| Sitio | Tablas que avisan | Migración |
| --- | --- | --- |
| Lee con Koa | `feedback`, `reader_reports` | `drizzle/migrations/0028_avisos_correo.sql` |
| Ferova One | `product_feedback`, `trabajo_puestos`, `trabajo_solicitudes` | `golden-access/supabase/migrations/20261229210000_avisos_correo.sql` |
| Las dos webs | `admin_inbox`, `kr_contactos` (solo formulario) | `ferova-shine/supabase/migrations/20261229210000_avisos_correo.sql` |

## Por qué sale todo desde aquí

El envío va incluido en el plan de Lovable y el dominio
`notify.librero-ia.ferova.com.co` ya estaba verificado en este proyecto. Aquí el
código del servidor se publica con el botón Publish; en Ferova One y en
seoparaecommerce habría que desplegar funciones por el chat de Lovable, que gasta créditos.

## Filtro de spam

Antes de enviar, `avisoApartado` (`src/lib/avisos.ts`) revisa el mensaje con
`motivoSpam` (`src/lib/spam.ts`), que suma señales: promesa de premio, enlace con
flechas, código de enlace, letras al azar, campo oculto lleno, envío instantáneo.
Con 3 puntos o más no sale correo. Un enlace solo vale 1, para no perder a quien pega
la dirección de su tienda.

- No se borra nada: la solicitud sigue en su tabla y cada panel la muestra en «Posible spam».
- El motivo queda en `avisos_correo.ultimo_error`, que empieza por `posible spam:`.
- Ferova One no se filtra: todos sus envíos piden cuenta. Los reportes de perfil tampoco.
- `src/lib/spam.ts` está copiado en ferova-shine y ferova-core-platform para sus paneles.
  Si cambia una regla, se copia a los tres.

## Límites

- Más de 20 avisos en una hora en una misma base: se guardan, pero no sale correo.
- Si un envío falla se reintenta con la siguiente solicitud (hasta 3 veces, 3 días).
- Lovable agrega un enlace para darse de baja. Si se pulsa, dejan de llegar los avisos.
- Para apagar los de una tabla: `DROP TRIGGER aviso_correo ON public.<tabla>;`

Para ver qué pasó con un aviso: `select creado_at, enviado_at, intentos, ultimo_error from avisos_correo order by creado_at desc;`
