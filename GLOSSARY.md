# Glosario · Ibéricos Macarena

Palabras con un significado concreto en este proyecto. Si el código o una conversación usa una de estas palabras, significa exactamente esto.

## La tienda

**Ficha de la tienda**: el único sitio donde se escriben los datos de la tienda: nombre, dirección, teléfonos, correo, coordenadas, titular y NIF, horario y días especiales. Vive en `backend/src/data/tienda.js`. Cualquier otra copia de esos datos es un error.
_Evitar_: "config del negocio", "BUSINESS", "datos de contacto" (para referirse al conjunto).

**Teléfono principal**: el primero de la lista de la ficha. Es el del botón "Llamar" y el que se enseña cuando solo cabe uno.

## El horario

**Temporada**: verano o invierno. El verano va entre las fechas de verano de la ficha (hoy, del 1 de julio al 31 de agosto, ambas incluidas); el resto del año es invierno. Cada temporada tiene su semana tipo.

**Semana tipo**: el horario normal de lunes a domingo de una temporada.

**Tramo**: un periodo seguido de apertura, con hora de abrir y hora de cerrar (`09:00`–`14:00`). Un día puede tener varios tramos (mañana y tarde) o ninguno (cerrado). La hora de cierre ya cuenta como cerrado.

**Día especial**: una fecha concreta cuyo horario manda sobre la semana tipo: festivos oficiales, Navidad, vacaciones, festivos locales. Tiene un nombre que ve la gente ("Nochebuena") y sus tramos; sin tramos, la tienda está cerrada todo el día.

**Estado de la tienda**: si está abierta en un momento dado y, si no, cuándo abre. Siempre se calcula con la hora de Madrid.

## La web

**Hueco**: un dato de la ficha que una página pide con `{{nombre}}` (texto) o `{{{nombre}}}` (HTML ya preparado por el servidor). El servidor rellena los huecos antes de enviar la página.

**Datos para Google**: el bloque JSON-LD (schema.org `LocalBusiness`) que va escondido en la portada. Sale de la ficha y del horario; no se escribe a mano.

**Pizarra de la puerta**: el recuadro de tiza de la portada que dice el estado de la tienda de hoy.

**Ticket**: la sección "Dónde estamos", con forma de ticket de caja: dirección, teléfonos, semana tipo, estado y días especiales próximos.
