# Mensajes para Lovable

Se pegan en el chat principal del proyecto **Lee Con Kkoa**, no en un borrador. Van uno por uno, y se prueba antes de enviar el siguiente.

El mensaje 1 ya responde lo que Lovable suele preguntar, porque la promoción cubre **un solo mensaje**: el que agrega la app. El trabajo va en orden de importancia por si se detiene en 20 créditos.

## Mensaje 1. Agregar la app, entrar, Leer ahora y Biblioteca

```text
Agrega a este proyecto una app nativa para iPhone y Android. Comparte con la web los datos, las cuentas y el servidor; no es una app independiente. Quiero pantallas propias para teléfono, no la web dentro de una ventana.

Antes de programar lee docs/app-movil/contrato.md y AGENTS.md y cúmplelos. Ahí están las funciones, tablas, reglas, colores y textos. No necesitas preguntarme nada para empezar: si algo no está definido, elige lo más simple y dímelo al final.

Datos fijos:
- Nombre: Lee con Koa
- Bundle ID de iOS y package name de Android: co.com.ferova.leeconkoa
- Idioma: español. Solo teléfono y vertical. Tema oscuro.
- Ícono: assets/icon-only.png

No cambies la web, las funciones de servidor, las RPC, las políticas ni las tablas existentes.

Constrúyelo en este orden y deja cada parte funcionando antes de seguir:
1. Entrar, crear cuenta y cerrar sesión con correo y contraseña y con Google, usando las cuentas actuales. Incluye la aceptación de la política de datos.
2. Navegación inferior con cinco secciones: Leer, Biblioteca, Oráculo, Sagas y Mi refugio. No dejes pantallas de relleno: por ahora muestra solo las secciones terminadas.
3. Leer: el cronómetro con iniciar, pausar, continuar, terminar, guardar la página y descartar. Debe ser la misma sesión que en la web y resistir que se cierre la app o se pierda la conexión.
4. Biblioteca: ver y filtrar por estado, buscar, agregar por ISBN con la cámara o escribiéndolo, agregar a mano, cambiar de estado, editar y eliminar.
5. Al terminar un libro, abrir sola la ventana de estrellas y opinión, con «Ahora no».

Pide el permiso de cámara solo al tocar escanear, explica para qué es y permite escribir el ISBN si lo rechazan.

La app no vende nada. No muestres Pro, precios, Whop ni enlaces de pago, y usa los textos del contrato cuando el servidor avise de un límite.

Al terminar dime qué quedó hecho, qué falta y si agregaste algo en el servidor.
```

## Mensaje 2. Oráculo y Sagas

```text
Agrega a la app móvil las secciones Oráculo y Sagas, según docs/app-movil/contrato.md. No cambies la web ni las funciones existentes.

Permiso de IA, antes del primer uso de cualquier función con IA (Oráculo, buscar sagas y completar libros por título). Muestra una pantalla con este texto:
Título: «Antes de consultar a Koa»
Texto: «Para recomendarte libros, enviamos lo que escribes y datos de tu lectura (libros, calificaciones, reseñas, sensaciones, preferencias, lista de deseos y sugerencias anteriores) a modelos de inteligencia artificial de Google, a través de Lovable. No enviamos tu correo. Puedes retirar este permiso en Ajustes.»
Botones: «Permitir» y «Ahora no». Enlace a la política de datos.
Sin permiso no se envía nada a la IA y el resto de la app sigue funcionando.

Oráculo:
- Un campo amplio para contar el momento, que crece con el texto y permite saltos de línea.
- «Parecido a lo último» y «Algo diferente» son opcionales y empiezan sin elegir.
- Cada resultado muestra portada, título, autor, motivo y las acciones «Leer ahora», «Guardar como deseo» y «Reportar esta recomendación».
- «Buscar otras» no repite lo ya propuesto.

Sagas:
- Mis sagas, sagas populares y búsqueda. Cada saga muestra el orden de lectura y lo leído, lo guardado y lo que falta.
- Una sola tarjeta por saga, y agrupadas las que comparten universo.

Al terminar dime qué quedó hecho y qué falta.
```

## Mensaje 3. Mi refugio y Ajustes

```text
Agrega a la app móvil Mi refugio y Ajustes, según docs/app-movil/contrato.md. No cambies la web ni las funciones existentes.

Mi refugio:
- Racha, meta del año y progreso. En enero, proponer la meta nueva.
- Libros leídos por mes, comparados con el año anterior, y los géneros que más leo.
- Lista de deseos, y un enlace para compartirla con la hoja del teléfono, que se puede apagar.

Ajustes:
- Permiso de IA y permiso de contacto por correo, los dos revocables.
- Política de datos, y sugerencias y ayuda con submitFeedback.
- Cerrar sesión.
- Eliminar mi cuenta: explica qué se borra y pide escribir ELIMINAR. Debe encontrarse fácil y completarse dentro de la app.

No incluyas amistades, clubes, reseñas públicas, cuaderno, bingos, calendarios ni Adviento, y no pongas avisos de «próximamente».

Al terminar dime qué quedó hecho y qué falta.
```

## Mensaje 4. Funciones del teléfono y calidad

```text
Mejora la app móvil. No cambies la web ni las funciones existentes.

1. Recordatorio diario de lectura: apagado al inicio, con hora elegida por la persona. Pide el permiso solo al activarlo. Si ya leyó hoy, no lo envíes.
2. Accesos rápidos al mantener presionado el ícono: Empezar a leer, Pausar y Agregar libro.
3. Vibración suave al iniciar, pausar y guardar.
4. Sin conexión: ver la última biblioteca cargada y usar el cronómetro, con un aviso claro. Borra esos datos al cerrar sesión.
5. Accesibilidad: lector de pantalla en todos los botones, texto grande del sistema sin cortes, contraste AA y zonas táctiles de 44 puntos.
6. Estados de carga, vacío y error con reintento en todas las pantallas.

Pruébala en los simuladores de iPhone y Android, incluida una pantalla pequeña, y dime qué revisaste y qué falló.
```

## Mensaje 5. Iniciar sesión con Apple

Solo cuando la cuenta de Apple esté activa y configurada con la [guía de Lovable](https://docs.lovable.dev/features/apple-auth). Las claves se escriben en el formulario seguro de Lovable, nunca en el chat.

```text
Agrega «Iniciar sesión con Apple» a la app móvil con mis credenciales de Apple, al mismo nivel que Google. No cambies el inicio con Google ni con correo.

Al eliminar una cuenta que entró con Apple, revoca también sus tokens con la API de Apple, como pide su guía de eliminación de cuentas. Hazlo en el servidor sin cambiar el nombre, la ruta ni la entrada de deleteMyAccount. Si Apple no responde, la cuenta debe poder eliminarse igual y el fallo debe quedar registrado sin datos personales.

Dime cómo probar las dos cosas.
```

## Mensaje 6. Revisión antes de las tiendas

```text
Revisa la app móvil contra docs/app-movil/contrato.md y docs/app-movil/README.md, sin cambiar nada todavía. Dame una lista de lo que falla, ordenada por riesgo de rechazo.

Comprueba en especial: ninguna mención de Pro, precios o Whop; permiso de IA antes de enviar datos; reportar recomendaciones; eliminar cuenta; textos de permisos de cámara y notificaciones; permisos que se piden y no se usan; pantallas de relleno; identificador co.com.ferova.leeconkoa en iOS y Android; y que no haya claves privadas en el código de la app.
```
