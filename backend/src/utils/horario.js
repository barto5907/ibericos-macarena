// =============================================================
// src/utils/horario.js · EL HORARIO DE LA TIENDA
// -------------------------------------------------------------
// Responde a tres preguntas, siempre con la hora de Madrid:
//   1. ¿Qué horario tiene tal día?            → horarioDelDia(fecha)
//   2. ¿Está abierta ahora? ¿Cuándo abre?     → estadoTienda(instante)
//   3. ¿Qué días especiales vienen pronto?    → proximosDiasEspeciales(instante)
// Y da la semana tipo de cada temporada      → semanaTipo(temporada)
//
// Los datos (horario de verano/invierno y días especiales) salen de
// la ficha de la tienda (src/data/tienda.js). Aquí solo hay lógica.
//
// Todas las funciones aceptan el instante o la fecha como parámetro
// (por defecto, "ahora"). Así los tests pueden preguntar por
// cualquier día del año sin esperar a que llegue.
// =============================================================

import { TIENDA } from "../data/tienda.js";

const ZONA_HORARIA = "Europe/Madrid";

// El orden de JavaScript: 0 = domingo … 6 = sábado
const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const DIAS_BONITOS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

// ---------------------------------------------------------------
// Fechas: trabajamos con texto "AAAA-MM-DD" (sin horas ni zonas),
// que es lo que se escribe en la ficha y lo más difícil de liar.
// ---------------------------------------------------------------

/** Fecha y minutos del día en Madrid para un instante cualquiera. */
export function momentoEnMadrid(instante = new Date()) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: ZONA_HORARIA,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    })
      .formatToParts(instante)
      .map((p) => [p.type, p.value])
  );
  return {
    fecha: `${partes.year}-${partes.month}-${partes.day}`,
    minutos: Number(partes.hour) * 60 + Number(partes.minute),
  };
}

/** Suma (o resta) días a una fecha "AAAA-MM-DD". */
function sumarDias(fecha, dias) {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** 0 = domingo … 6 = sábado, para una fecha "AAAA-MM-DD". */
function diaDeLaSemana(fecha) {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

/** "jueves 24 de diciembre" */
export function fechaBonita(fecha) {
  const [, m, d] = fecha.split("-").map(Number);
  return `${DIAS_BONITOS[diaDeLaSemana(fecha)]} ${d} de ${MESES[m - 1]}`;
}

/** "18:00" → 1080 */
function aMinutos(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// ---------------------------------------------------------------
// 1 · El horario de un día concreto
// ---------------------------------------------------------------

/** "verano" o "invierno" según las fechas de verano de la ficha. */
export function temporadaDe(fecha, ficha = TIENDA) {
  const mesDia = fecha.slice(5); // "MM-DD"
  const { desde, hasta } = ficha.horario.fechasDeVerano;
  return mesDia >= desde && mesDia <= hasta ? "verano" : "invierno";
}

/**
 * Horario de una fecha "AAAA-MM-DD".
 * Un día especial de la ficha manda sobre el horario normal.
 * @returns {{ fecha, temporada, tramos: {abre, cierra}[], especial: string|null }}
 *          tramos vacío = cerrado todo el día.
 */
export function horarioDelDia(fecha, ficha = TIENDA) {
  const temporada = temporadaDe(fecha, ficha);
  const especial = ficha.diasEspeciales.find((d) => d.fecha === fecha);
  const tramos = especial
    ? especial.tramos
    : ficha.horario[temporada][DIAS[diaDeLaSemana(fecha)]];

  return {
    fecha,
    temporada,
    tramos: tramos.map(([abre, cierra]) => ({ abre, cierra })),
    especial: especial ? especial.nombre : null,
  };
}

// ---------------------------------------------------------------
// 2 · ¿Abierta ahora? ¿Cuándo abre?
// ---------------------------------------------------------------

// Cuántos días hacia delante buscamos la próxima apertura
// (de sobra para Navidad o unas vacaciones).
const DIAS_DE_BUSQUEDA = 21;

/**
 * Estado de la tienda en un instante.
 * @returns {{
 *   abierta: boolean,
 *   temporada: "verano"|"invierno",
 *   especial: string|null,        // nombre del día especial de hoy, si lo es
 *   cierraA?: string,             // si está abierta
 *   abreA?: string, abreEl?: string, abreHoy?: boolean, // si está cerrada
 *   mensaje: string               // frase lista para enseñar
 * }}
 */
export function estadoTienda(instante = new Date(), ficha = TIENDA) {
  const { fecha, minutos } = momentoEnMadrid(instante);
  const hoy = horarioDelDia(fecha, ficha);
  const base = { temporada: hoy.temporada, especial: hoy.especial };

  // ¿Dentro de algún tramo de hoy?
  const tramoActual = hoy.tramos.find(
    (t) => minutos >= aMinutos(t.abre) && minutos < aMinutos(t.cierra)
  );
  if (tramoActual) {
    return {
      ...base,
      abierta: true,
      cierraA: tramoActual.cierra,
      mensaje: `Abrimos hasta las ${tramoActual.cierra}`,
    };
  }

  // ¿Abre más tarde hoy?
  const tramoLuego = hoy.tramos.find((t) => minutos < aMinutos(t.abre));
  if (tramoLuego) {
    return {
      ...base,
      abierta: false,
      abreA: tramoLuego.abre,
      abreEl: "hoy",
      abreHoy: true,
      mensaje: `Hoy abrimos a las ${tramoLuego.abre}`,
    };
  }

  // Próximo día con horario. Cada día se mira con SU temporada y
  // SUS días especiales (así el 31 de agosto ya sabe que el 1 de
  // septiembre es invierno y abre el sábado).
  for (let i = 1; i <= DIAS_DE_BUSQUEDA; i++) {
    const dia = horarioDelDia(sumarDias(fecha, i), ficha);
    if (dia.tramos.length === 0) continue;

    const cuando = i === 1 ? "mañana" : `el ${DIAS_BONITOS[diaDeLaSemana(dia.fecha)]}`;
    const cerradoHoy = hoy.especial && hoy.tramos.length === 0
      ? `Hoy cerrado por ${hoy.especial}. `
      : "";
    return {
      ...base,
      abierta: false,
      abreA: dia.tramos[0].abre,
      abreEl: i === 1 ? "mañana" : DIAS_BONITOS[diaDeLaSemana(dia.fecha)],
      abreHoy: false,
      mensaje: `${cerradoHoy}${mayuscula(cuando)} abrimos a las ${dia.tramos[0].abre}`,
    };
  }

  return { ...base, abierta: false, abreHoy: false, mensaje: "Cerrado" };
}

const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------
// 3 · Días especiales que se acercan
// ---------------------------------------------------------------

/**
 * Días especiales desde hoy hasta dentro de `dias` días (incluidos).
 * @returns {{ fecha, nombre, fechaBonita, tramos: {abre, cierra}[] }[]}
 */
export function proximosDiasEspeciales(instante = new Date(), dias = 14, ficha = TIENDA) {
  const { fecha: hoy } = momentoEnMadrid(instante);
  const limite = sumarDias(hoy, dias);
  return ficha.diasEspeciales
    .filter((d) => d.fecha >= hoy && d.fecha <= limite)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((d) => ({
      fecha: d.fecha,
      nombre: d.nombre,
      fechaBonita: fechaBonita(d.fecha),
      tramos: d.tramos.map(([abre, cierra]) => ({ abre, cierra })),
    }));
}

// ---------------------------------------------------------------
// 4 · La semana tipo de una temporada (para la tabla del ticket)
// ---------------------------------------------------------------

/**
 * Lunes → domingo, con sus tramos.
 * @returns {{ diaSemana: number, nombre: string, tramos: {abre, cierra}[] }[]}
 */
export function semanaTipo(temporada, ficha = TIENDA) {
  return [1, 2, 3, 4, 5, 6, 0].map((n) => ({
    diaSemana: n,
    nombre: mayuscula(DIAS_BONITOS[n]),
    tramos: ficha.horario[temporada][DIAS[n]].map(([abre, cierra]) => ({ abre, cierra })),
  }));
}
