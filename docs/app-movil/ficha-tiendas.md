# Ficha para App Store y Google Play

Los textos describen solo la versión 1. Si una función no llega a tiempo, se quita de aquí. No mencionan precios ni Pro.

## Textos

| Campo | Máximo | Texto |
|---|---|---|
| Nombre (las dos) | 30 | Lee con Koa |
| Subtítulo (Apple) | 30 | Tu diario y oráculo de libros |
| Descripción corta (Google) | 80 | Organiza tus libros, mide tu lectura y descubre qué leer según tu momento. |
| Texto promocional (Apple) | 170 | Cuéntale a Koa cómo te sientes y encuentra tu próxima lectura. Lleva tu biblioteca, tu cronómetro y tus sagas en un solo lugar. |
| Palabras clave (Apple) | 100 bytes | lectura,biblioteca,lector,cronometro,sagas,novelas,recomendaciones,isbn,racha,habito,resenas,autor |

### Descripción (las dos, máximo 4000)

```text
Lee con Koa es tu refugio lector: un lugar tranquilo para organizar tus libros, sostener el hábito y encontrar la historia que va con tu momento.

LEE A TU RITMO
Inicia, pausa y termina tu sesión con un toque. Guarda la página en la que vas y retoma en otro equipo con tu misma cuenta.

TU BIBLIOTECA EN ORDEN
Agrega libros escaneando el código ISBN o escribiendo sus datos. Sepáralos entre por leer, leyendo, leídos, en pausa y abandonados.

UN ORÁCULO QUE TE CONOCE
Cuéntale a Koa cómo te sientes y qué te apetece. Te propone lecturas teniendo en cuenta lo que ya leíste y lo que te gustó. Las recomendaciones se crean con inteligencia artificial y tú decides si das permiso para usarla.

SAGAS SIN PERDERTE
Consulta el orden de lectura de sagas y universos, mira qué tomos tienes y cuál sigue.

TU AÑO EN LIBROS
Ponte una meta, cuida tu racha, mira cuántos libros leíste cada mes y descubre qué géneros te llaman más.

REGALOS QUE SÍ QUIERES
Guarda tu lista de deseos y compártela con un enlace para que tus allegados sepan qué libro regalarte.

TUS DATOS SON TUYOS
Tu biblioteca y tus opiniones son privadas. Puedes eliminar tu cuenta y tus datos desde la app cuando quieras.
```

## Datos generales

| Campo | Valor |
|---|---|
| Identificador | `co.com.ferova.leeconkoa` |
| SKU (Apple) | `leeconkoa-001` |
| Idioma principal | Español (Latinoamérica); en Apple, Español (México) |
| Categoría | Google: Libros y obras de consulta. Apple: Libros; secundaria, Estilo de vida |
| Precio | Gratis, sin compras dentro de la app |
| Anuncios | No |
| Público | 13 años o más. No dirigida a niños |
| Web y soporte | https://librero-ia.ferova.com.co y https://librero-ia.ferova.com.co/faq |
| Privacidad | https://librero-ia.ferova.com.co/privacidad |
| Eliminar cuenta | https://librero-ia.ferova.com.co/privacidad#borrar-cuenta |

## Imágenes

| Pieza | Medida | Estado |
|---|---|---|
| Ícono Apple | 1024 × 1024, sin transparencia | `assets/icon-only.png` |
| Ícono Google | 512 × 512, PNG, máximo 1 MB | `graficos/icono-google-512.png` |
| Imagen destacada Google | 1024 × 500, sin transparencia | `graficos/destacada-google-1024x500.png` |
| Capturas | Apple: las genera Lovable. Google: verticales 9:16, mínimo 1080 px | Con la app terminada y la cuenta de prueba |

Capturas en este orden:

1. «Empieza a leer con un toque»: cronómetro en marcha
2. «Cuéntale a Koa cómo te sientes»: respuesta del Oráculo
3. «Toda tu biblioteca, en orden»: Leyendo
4. «Nunca pierdas el hilo de una saga»: orden de lectura
5. «Tu año en libros»: meta y meses

Usar libros de prueba, nunca datos de personas reales.

## Privacidad

Borrador según la política actual. Se confirma con la versión final, porque una biblioteca agregada por Lovable podría recoger algo más.

| Dato | Para qué | Apple | Google |
|---|---|---|---|
| Correo | Cuenta | Información de contacto | Información personal |
| Nombre | Cuenta y enlace de deseos | Información de contacto | Información personal |
| Identificador de usuario | Cuenta | Identificadores | Información personal |
| Libros, sesiones, calificaciones y reseñas | Servicio y recomendaciones | Contenido del usuario | Actividad en la app |
| Texto enviado al Oráculo | Recomendar; no se guarda | Contenido del usuario | Actividad en la app |
| Mensajes de ayuda | Soporte | Atención al cliente | Actividad en la app |

- Vinculados a la persona: sí. Rastreo entre apps o publicidad: no.
- Cifrados en tránsito: sí. Se pueden eliminar: sí.
- Terceros con IA: modelos de Google a través de Lovable, con permiso previo.
- La cámara lee el código ISBN en el teléfono: la imagen no se guarda ni se envía.

## Clasificación por edad

- Violencia, sexo, drogas, apuestas y terror en la app: ninguno. Los libros se muestran con portada y descripción.
- Contenido generado por IA: sí, recomendaciones en texto. Se puede reportar dentro de la app, como [exige Google](https://support.google.com/googleplay/android-developer/answer/13985936?hl=en).
- Mensajes entre personas y contenido público de usuarios: no en la versión 1. El enlace de deseos sí muestra a quien lo tenga lo que la persona escribió.
- Acceso libre a internet: no.

## Notas para los revisores

El correo y la contraseña de prueba se escriben **solo** en el formulario de cada tienda, nunca en este repositorio. La cuenta debe tener el correo confirmado, unos 12 libros en distintos estados, una saga empezada y consultas disponibles del Oráculo.

```text
Lee con Koa is a personal reading journal. The interface is in Spanish.

HOW TO TEST
1. Sign in with the demo account (email and password).
2. "Leer": start, pause and finish a reading session.
3. "Biblioteca": add a book by scanning or typing an ISBN, for example 9780307474728.
4. "Oráculo": the app asks for explicit permission before sending any data to third-party AI (Google models through Lovable). Accept it, type how you feel, and get recommendations. Each result has a "Reportar esta recomendación" button.
5. "Mi refugio" > "Ajustes" > "Eliminar mi cuenta": deletes the account and its data in the app. Please use a new account for this test.

PURCHASES
The app is free and sells nothing. It has no prices, purchase buttons or links to external payment. Lee con Koa also has a website with an optional subscription. The app does not promote it, but readers who already subscribed on the website keep their higher usage limits when they sign in.

USER CONTENT
This version has no public user content, chat or social features. Users can create an optional private link to share their own wish list.
```
