// =============================================================
// test/horario.test.js · ¿Acierta la web con el horario?
// Ejecutar: npm test   (desde la carpeta backend)
//
// Los instantes llevan su zona horaria escrita: +01:00 en invierno
// (hora de Madrid en invierno) y +02:00 en verano.
// =============================================================

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  estadoTienda,
  horarioDelDia,
  proximosDiasEspeciales,
  temporadaDe,
  fechaBonita,
} from "../src/utils/horario.js";
import { TIENDA } from "../src/data/tienda.js";

const madridInvierno = (fechaHora) => new Date(`${fechaHora}:00+01:00`);
const madridVerano = (fechaHora) => new Date(`${fechaHora}:00+02:00`);

// ---------------------------------------------------------------
// Temporadas
// ---------------------------------------------------------------

test("el verano va del 1 de julio al 31 de agosto, ambos incluidos", () => {
  assert.equal(temporadaDe("2027-06-30"), "invierno");
  assert.equal(temporadaDe("2027-07-01"), "verano");
  assert.equal(temporadaDe("2027-08-31"), "verano");
  assert.equal(temporadaDe("2027-09-01"), "invierno");
});

test("en verano el sábado está cerrado", () => {
  assert.deepEqual(horarioDelDia("2027-07-03").tramos, []); // sábado
  assert.deepEqual(horarioDelDia("2027-07-05").tramos, [{ abre: "09:00", cierra: "14:00" }]); // lunes
});

// ---------------------------------------------------------------
// Un día normal de invierno (jueves 10 de diciembre de 2026)
// ---------------------------------------------------------------

test("jueves a las 10:00: abierta hasta las 14:00", () => {
  const e = estadoTienda(madridInvierno("2026-12-10T10:00"));
  assert.equal(e.abierta, true);
  assert.equal(e.cierraA, "14:00");
  assert.equal(e.temporada, "invierno");
  assert.equal(e.mensaje, "Abrimos hasta las 14:00");
});

test("jueves a las 15:00: cerrada, hoy abre a las 18:00", () => {
  const e = estadoTienda(madridInvierno("2026-12-10T15:00"));
  assert.equal(e.abierta, false);
  assert.equal(e.abreHoy, true);
  assert.equal(e.mensaje, "Hoy abrimos a las 18:00");
});

test("jueves a las 20:30: mañana abre a las 09:00", () => {
  const e = estadoTienda(madridInvierno("2026-12-10T20:30"));
  assert.equal(e.abierta, false);
  assert.equal(e.mensaje, "Mañana abrimos a las 09:00");
});

test("a las 14:00 en punto ya está cerrada (el cierre no cuenta)", () => {
  assert.equal(estadoTienda(madridInvierno("2026-12-10T14:00")).abierta, false);
});

test("sábado por la tarde: abre el lunes", () => {
  const e = estadoTienda(madridInvierno("2026-12-12T15:00"));
  assert.equal(e.mensaje, "El lunes abrimos a las 09:00");
});

test("usa la hora de Madrid aunque el servidor esté en otra zona", () => {
  // 22:30 en Londres (UTC) = 23:30 en Madrid: cerrada
  const e = estadoTienda(new Date("2026-12-10T22:30:00Z"));
  assert.equal(e.abierta, false);
  assert.equal(e.mensaje, "Mañana abrimos a las 09:00");
});

// ---------------------------------------------------------------
// El fallo arreglado: cambio de verano a invierno
// ---------------------------------------------------------------

test("viernes 31 de agosto por la tarde: abre el sábado 1 de septiembre (ya es invierno)", () => {
  // Antes decía "el lunes", porque miraba el sábado con horario de verano.
  const e = estadoTienda(madridVerano("2029-08-31T15:00"));
  assert.equal(e.temporada, "verano");
  assert.equal(e.mensaje, "Mañana abrimos a las 09:00");
});

// ---------------------------------------------------------------
// Días especiales
// ---------------------------------------------------------------

test("Nochebuena por la mañana: abierta hasta las 14:00 y se nombra el día", () => {
  const e = estadoTienda(madridInvierno("2026-12-24T10:00"));
  assert.equal(e.abierta, true);
  assert.equal(e.especial, "Nochebuena");
  assert.equal(e.cierraA, "14:00");
});

test("Nochebuena por la tarde: no abre (Navidad cerrado), abre el sábado 26", () => {
  const e = estadoTienda(madridInvierno("2026-12-24T18:30"));
  assert.equal(e.abierta, false);
  assert.equal(e.mensaje, "El sábado abrimos a las 09:00");
});

test("Navidad: cerrado todo el día y lo dice", () => {
  const e = estadoTienda(madridInvierno("2026-12-25T11:00"));
  assert.equal(e.abierta, false);
  assert.equal(e.especial, "Navidad");
  assert.equal(e.mensaje, "Hoy cerrado por Navidad. Mañana abrimos a las 09:00");
});

test("un festivo oficial cierra aunque sea jueves", () => {
  const dia = horarioDelDia("2027-03-25");
  assert.equal(dia.especial, "Jueves Santo");
  assert.deepEqual(dia.tramos, []);
});

test("próximos días especiales: los de las dos semanas siguientes, en orden", () => {
  const lista = proximosDiasEspeciales(madridInvierno("2026-12-20T12:00"), 14);
  assert.deepEqual(
    lista.map((d) => d.nombre),
    ["Nochebuena", "Navidad", "Nochevieja", "Año Nuevo"] // Reyes (6 ene) queda fuera
  );
  assert.equal(lista[0].fechaBonita, "jueves 24 de diciembre");
});

test("fechaBonita escribe la fecha como se dice", () => {
  assert.equal(fechaBonita("2027-01-01"), "viernes 1 de enero");
});

// ---------------------------------------------------------------
// La ficha está bien escrita
// ---------------------------------------------------------------

test("la ficha: fechas válidas, sin repetir y tramos que abren antes de cerrar", () => {
  const vistas = new Set();
  for (const d of TIENDA.diasEspeciales) {
    assert.match(d.fecha, /^\d{4}-\d{2}-\d{2}$/, `fecha mal escrita: ${d.fecha}`);
    assert.ok(!Number.isNaN(Date.parse(d.fecha)), `fecha que no existe: ${d.fecha}`);
    assert.ok(!vistas.has(d.fecha), `fecha repetida: ${d.fecha}`);
    vistas.add(d.fecha);
    assert.ok(d.nombre, `día especial sin nombre: ${d.fecha}`);
  }
  const todosLosTramos = [
    ...Object.values(TIENDA.horario.invierno).flat(),
    ...Object.values(TIENDA.horario.verano).flat(),
    ...TIENDA.diasEspeciales.flatMap((d) => d.tramos),
  ];
  for (const [abre, cierra] of todosLosTramos) {
    assert.match(abre, /^\d{2}:\d{2}$/);
    assert.match(cierra, /^\d{2}:\d{2}$/);
    assert.ok(abre < cierra, `tramo al revés: ${abre}–${cierra}`);
  }
});
