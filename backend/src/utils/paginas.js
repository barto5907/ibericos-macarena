// =============================================================
// src/utils/paginas.js · RELLENAR LAS PÁGINAS CON LA FICHA
// -------------------------------------------------------------
// Las páginas de HTML/ no llevan teléfonos, direcciones ni horarios
// escritos a mano: llevan huecos que el servidor rellena con la
// ficha de la tienda (src/data/tienda.js) antes de enviarlas.
//
//   {{telefono}}      → texto normal (se escapa: seguro en HTML)
//   {{{datosGoogle}}} → HTML ya preparado (solo para piezas generadas aquí)
//
// La lista de huecos disponibles está en `valoresParaPaginas`.
// Si una página pide un hueco que no existe, se avisa en el log
// y el test de páginas falla: nunca llega un "{{...}}" a la web.
// =============================================================

import fs from "node:fs";
import path from "node:path";

import { TIENDA } from "../data/tienda.js";
import { estadoTienda, semanaTipo } from "./horario.js";
import { etiquetaDatosGoogle } from "./datosGoogle.js";

// ---------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------

/** Escapa texto para meterlo en HTML (contenido o atributos). */
export function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** "+34 616 778 900" → "616 778 900" (como se escribe en España) */
const telefonoVisible = (t) => t.replace(/^\+34\s*/, "");
/** "+34 616 778 900" → "+34616778900" (para enlaces tel:) */
const telefonoEnlace = (t) => t.replace(/\s+/g, "");

// ---------------------------------------------------------------
// Los valores de los huecos
// ---------------------------------------------------------------

/**
 * Todos los huecos que puede usar una página.
 * - `texto`: se escapan al rellenar ({{clave}})
 * - `html`:  ya vienen preparados ({{{clave}}})
 * @param {object} [opciones]
 * @param {Date}   [opciones.instante]     momento para el horario (por defecto, ahora)
 * @param {object} [opciones.valoraciones] nota media para Google ({average, count})
 */
export function valoresParaPaginas({ instante = new Date(), valoraciones, ficha = TIENDA } = {}) {
  const { direccion: dir, coordenadas: geo } = ficha;
  const [tel1, tel2] = ficha.telefonos;
  const lugar = `${geo.latitud},${geo.longitud}`;
  const estado = estadoTienda(instante, ficha);

  const texto = {
    // Identidad
    nombre: ficha.nombre,
    lema: ficha.lema,
    fundada: ficha.fundada,
    web: ficha.web,

    // Contacto
    telefono: telefonoVisible(tel1),
    telefonoEnlace: telefonoEnlace(tel1),
    telefono2: telefonoVisible(tel2),
    telefono2Enlace: telefonoEnlace(tel2),
    email: ficha.email,

    // Dirección
    calle: dir.calle,
    codigoPostal: dir.codigoPostal,
    localidad: dir.localidad,
    provincia: dir.provincia,
    direccionCompleta: `${dir.calle}, ${dir.codigoPostal} ${dir.localidad}, ${dir.provincia}`,
    latitud: geo.latitud,
    longitud: geo.longitud,

    // Enlaces de Google Maps (todos apuntan al punto exacto de la puerta)
    mapaVer: `https://www.google.com/maps?q=${lugar}`,
    mapaIncrustado: `https://www.google.com/maps?q=${lugar}&z=18&output=embed`,
    mapaComoLlegar: `https://www.google.com/maps/dir/?api=1&destination=${lugar}`,
    mapaResenas: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ficha.nombre} ${dir.localidad}`)}`,

    // Legal
    titular: ficha.titular,
    nif: ficha.nif,

    // Horario de hoy (la web lo vuelve a pedir y lo actualiza cada minuto;
    // esto es lo que se ve nada más cargar y lo que lee Google)
    estadoHoy: estado.mensaje,
    temporada: estado.temporada === "verano" ? "Verano" : "Invierno",
  };

  const html = {
    datosGoogle: etiquetaDatosGoogle({ instante, valoraciones, ficha }),
    tablaHorario: tablaHorario(estado.temporada, ficha),
  };

  return { texto, html };
}

/** Filas <tr> de la tabla de horario del ticket, para la temporada dada. */
function tablaHorario(temporada, ficha) {
  // Agrupa días seguidos con el mismo horario: "Lun – Vie"
  const corto = { 1: "Lun", 2: "Mar", 3: "Mié", 4: "Jue", 5: "Vie", 6: "Sáb", 0: "Dom" };
  const grupos = [];
  for (const dia of semanaTipo(temporada, ficha)) {
    const clave = JSON.stringify(dia.tramos);
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.clave === clave) ultimo.hasta = dia.diaSemana;
    else grupos.push({ clave, desde: dia.diaSemana, hasta: dia.diaSemana, tramos: dia.tramos });
  }
  return grupos
    .map((g) => {
      const dias = g.desde === g.hasta ? corto[g.desde] : `${corto[g.desde]} – ${corto[g.hasta]}`;
      const horas = g.tramos.length
        ? g.tramos.map((t) => `${t.abre} – ${t.cierra}`).join("<br/>")
        : "Cerrado";
      return `<tr><th>${escaparHtml(dias)}</th><td>${horas}</td></tr>`;
    })
    .join("\n            ");
}

// ---------------------------------------------------------------
// Rellenar una plantilla
// ---------------------------------------------------------------

/**
 * Sustituye los huecos de una plantilla.
 * @returns {{ html: string, faltan: string[] }} `faltan` = huecos sin valor
 */
export function rellenar(plantilla, { texto, html }) {
  const faltan = [];
  const resultado = plantilla
    // Primero los de tres llaves (HTML preparado)…
    .replace(/\{\{\{\s*(\w+)\s*\}\}\}/g, (hueco, clave) => {
      if (clave in html) return html[clave];
      faltan.push(clave);
      return hueco;
    })
    // …luego los de dos (texto, siempre escapado)
    .replace(/\{\{\s*(\w+)\s*\}\}/g, (hueco, clave) => {
      if (clave in texto) return escaparHtml(texto[clave]);
      faltan.push(clave);
      return hueco;
    });
  return { html: resultado, faltan };
}

// ---------------------------------------------------------------
// Las páginas de la carpeta HTML/
// ---------------------------------------------------------------

/**
 * Crea el lector de páginas.
 * @param {object}   opciones
 * @param {string}   opciones.carpeta       ruta a HTML/
 * @param {boolean}  [opciones.guardarEnMemoria] true en producción: lee cada archivo una sola vez
 * @param {Function} [opciones.valoraciones]     async () => ({average, count}) para Google
 * @param {Function} [opciones.avisar]           dónde avisar de huecos sin valor (logger.warn)
 */
export function crearPaginas({ carpeta, guardarEnMemoria = false, valoraciones, avisar = console.warn }) {
  const raiz = path.resolve(carpeta);
  const plantillas = new Map();

  /** Ruta segura del archivo, o null si no existe o se sale de HTML/. */
  function rutaDe(nombre) {
    if (!/^[a-zA-Z0-9_-]+$/.test(nombre)) return null;
    const ruta = path.resolve(raiz, `${nombre}.html`);
    if (!ruta.startsWith(raiz + path.sep)) return null;
    return fs.existsSync(ruta) ? ruta : null;
  }

  function leer(ruta) {
    if (guardarEnMemoria && plantillas.has(ruta)) return plantillas.get(ruta);
    const plantilla = fs.readFileSync(ruta, "utf8");
    if (guardarEnMemoria) plantillas.set(ruta, plantilla);
    return plantilla;
  }

  return {
    /** ¿Existe la página HTML/<nombre>.html? */
    existe: (nombre) => rutaDe(nombre) !== null,

    /**
     * La página lista para enviar, o null si no existe.
     * @param {string} nombre "index", "galeria", "cookies"…
     */
    async renderizar(nombre, { instante = new Date() } = {}) {
      const ruta = rutaDe(nombre);
      if (!ruta) return null;

      // La nota media solo la necesita el bloque de Google; si la base
      // de datos falla, la página sale igual, sin nota.
      let nota;
      try {
        nota = valoraciones ? await valoraciones() : undefined;
      } catch {
        nota = undefined;
      }

      const { html, faltan } = rellenar(leer(ruta), valoresParaPaginas({ instante, valoraciones: nota }));
      if (faltan.length) avisar(`Página ${nombre}.html: huecos sin valor → ${faltan.join(", ")}`);
      return html;
    },
  };
}
