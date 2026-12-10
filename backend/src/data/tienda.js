// =============================================================
// src/data/tienda.js · LA FICHA DE LA TIENDA
// -------------------------------------------------------------
// Único sitio donde se escriben los datos de Ibéricos Macarena.
// Todo lo demás los lee de aquí:
//   · las páginas (el servidor rellena los huecos {{...}} del HTML)
//   · el bloque de datos que lee Google (JSON-LD)
//   · el horario: "abierto / cerrado", la tabla del ticket, los avisos
//
// ¿Cambia un teléfono, el horario o hay un día especial?
// Se cambia AQUÍ, se hace commit y `git push`. Nada más.
// =============================================================

export const TIENDA = {
  // ---------------------------------------------------------
  // Identidad
  // ---------------------------------------------------------
  nombre: "Ibéricos Macarena",
  nombreAlternativo: "Charcutería Ibéricos Macarena",
  lema: "¡Todo un placer!",
  descripcion:
    "Charcutería en Bollullos Par del Condado (Huelva). Jamones, paletas, quesos y embutidos ibéricos, cortados a cuchillo en el mostrador.",
  web: "https://ibericosmacarena.com",
  fundada: 2024,
  fundadora: "Macarena",

  // ---------------------------------------------------------
  // Contacto · el primer teléfono es el principal (botón "Llamar")
  // ---------------------------------------------------------
  telefonos: ["+34 616 778 900", "+34 642 914 308"],
  email: "macarenapadillahiguera@gmail.com",

  direccion: {
    calle: "Av. Constitución, 15",
    codigoPostal: "21710",
    localidad: "Bollullos Par del Condado",
    provincia: "Huelva",
    pais: "ES",
  },

  // Punto exacto de la puerta (lo usan el mapa y Google)
  coordenadas: { latitud: 37.33956, longitud: -6.53744 },

  // ---------------------------------------------------------
  // Datos legales (aviso legal, privacidad, cookies)
  // ---------------------------------------------------------
  titular: "Macarena Padilla Higuera",
  nif: "75551154H",

  // ---------------------------------------------------------
  // HORARIO
  // ---------------------------------------------------------
  // Formato de cada tramo: ["09:00", "14:00"] = abre a las 9, cierra a las 14.
  // Días de la semana: lunes … domingo. Un día sin tramos = cerrado.
  horario: {
    // Fechas del verano, todos los años ("MM-DD", ambas incluidas).
    // El resto del año es invierno.
    fechasDeVerano: { desde: "07-01", hasta: "08-31" },

    invierno: {
      lunes:     [["09:00", "14:00"], ["18:00", "20:00"]],
      martes:    [["09:00", "14:00"], ["18:00", "20:00"]],
      miercoles: [["09:00", "14:00"], ["18:00", "20:00"]],
      jueves:    [["09:00", "14:00"], ["18:00", "20:00"]],
      viernes:   [["09:00", "14:00"], ["18:00", "20:00"]],
      sabado:    [["09:00", "14:00"]],
      domingo:   [],
    },

    verano: {
      lunes:     [["09:00", "14:00"]],
      martes:    [["09:00", "14:00"]],
      miercoles: [["09:00", "14:00"]],
      jueves:    [["09:00", "14:00"]],
      viernes:   [["09:00", "14:00"]],
      sabado:    [],
      domingo:   [],
    },
  },

  // ---------------------------------------------------------
  // DÍAS ESPECIALES
  // ---------------------------------------------------------
  // Mandan sobre el horario normal ese día concreto.
  //   fecha:  "AAAA-MM-DD"
  //   nombre: lo que verá la gente ("Nochebuena")
  //   tramos: [] = cerrado todo el día
  // Para añadir un festivo local de Bollullos: copiar una línea,
  // cambiar fecha y nombre. El orden da igual.
  diasEspeciales: [
    // --- Navidad 2026 (provisional hasta confirmar) ---
    { fecha: "2026-12-24", nombre: "Nochebuena",   tramos: [["09:00", "14:00"]] },
    { fecha: "2026-12-25", nombre: "Navidad",      tramos: [] },
    { fecha: "2026-12-31", nombre: "Nochevieja",   tramos: [["09:00", "14:00"]] },

    // --- Festivos oficiales de Andalucía 2027 (Decreto 84/2026, BOJA) ---
    { fecha: "2027-01-01", nombre: "Año Nuevo",                tramos: [] },
    { fecha: "2027-01-06", nombre: "Reyes",                    tramos: [] },
    { fecha: "2027-03-01", nombre: "Día de Andalucía",         tramos: [] }, // el 28-F cae en domingo
    { fecha: "2027-03-25", nombre: "Jueves Santo",             tramos: [] },
    { fecha: "2027-03-26", nombre: "Viernes Santo",            tramos: [] },
    { fecha: "2027-05-01", nombre: "Día del Trabajo",          tramos: [] },
    { fecha: "2027-08-16", nombre: "Asunción",                 tramos: [] }, // el 15 cae en domingo
    { fecha: "2027-10-12", nombre: "Fiesta Nacional",          tramos: [] },
    { fecha: "2027-11-01", nombre: "Todos los Santos",         tramos: [] },
    { fecha: "2027-12-06", nombre: "Día de la Constitución",   tramos: [] },
    { fecha: "2027-12-08", nombre: "Inmaculada",               tramos: [] },
    { fecha: "2027-12-25", nombre: "Navidad",                  tramos: [] },
  ],
};
