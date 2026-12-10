// =============================================================
// test/paginas.test.js · Las páginas y lo que lee Google
// Ejecutar: npm test   (desde la carpeta backend)
// =============================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { crearPaginas, rellenar, escaparHtml } from "../src/utils/paginas.js";
import { datosParaGoogle, etiquetaDatosGoogle } from "../src/utils/datosGoogle.js";

const CARPETA_HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "HTML");
const PAGINAS = ["index", "galeria", "cookies", "privacidad", "aviso-legal"];
const JUEVES_DICIEMBRE = new Date("2026-12-10T10:00:00+01:00");

// ---------------------------------------------------------------
// Las 5 páginas
// ---------------------------------------------------------------

test("ninguna página deja un hueco {{...}} sin rellenar", async () => {
  const avisos = [];
  const paginas = crearPaginas({ carpeta: CARPETA_HTML, avisar: (m) => avisos.push(m) });

  for (const nombre of PAGINAS) {
    const html = await paginas.renderizar(nombre, { instante: JUEVES_DICIEMBRE });
    assert.ok(html, `no se encuentra ${nombre}.html`);
    assert.doesNotMatch(html, /\{\{/, `${nombre}.html tiene huecos sin rellenar`);
  }
  assert.deepEqual(avisos, []);
});

test("los datos de la ficha llegan a las páginas", async () => {
  const paginas = crearPaginas({ carpeta: CARPETA_HTML });
  const index = await paginas.renderizar("index", { instante: JUEVES_DICIEMBRE });
  const aviso = await paginas.renderizar("aviso-legal", { instante: JUEVES_DICIEMBRE });

  assert.match(index, /href="tel:\+34616778900"/);
  assert.match(index, /642 914 308/);
  assert.match(index, /Av\. Constitución, 15/);
  assert.match(index, /Abrimos hasta las 14:00/); // estado de ese momento
  assert.match(aviso, /75551154H/);
});

test("el bloque fijo con el horario equivocado ha desaparecido", async () => {
  const paginas = crearPaginas({ carpeta: CARPETA_HTML });
  const index = await paginas.renderizar("index", { instante: JUEVES_DICIEMBRE });
  assert.doesNotMatch(index, /17:30/);
  assert.equal(index.match(/application\/ld\+json/g).length, 1, "debe haber un solo bloque para Google");
});

test("si la nota media falla, la página sale igual", async () => {
  const paginas = crearPaginas({
    carpeta: CARPETA_HTML,
    valoraciones: async () => { throw new Error("base de datos caída"); },
  });
  const html = await paginas.renderizar("index", { instante: JUEVES_DICIEMBRE });
  assert.ok(html.includes("application/ld+json"));
});

test("no se puede pedir un archivo fuera de HTML/", async () => {
  const paginas = crearPaginas({ carpeta: CARPETA_HTML });
  assert.equal(await paginas.renderizar("../backend/package"), null);
  assert.equal(await paginas.renderizar("no-existe"), null);
  assert.equal(paginas.existe("index"), true);
});

// ---------------------------------------------------------------
// Rellenar huecos
// ---------------------------------------------------------------

test("rellenar escapa el texto y avisa de los huecos que no existen", () => {
  const { html, faltan } = rellenar("<p>{{a}} {{{b}}} {{nada}}</p>", {
    texto: { a: "<script>" },
    html: { b: "<em>ok</em>" },
  });
  assert.equal(html, "<p>&lt;script&gt; <em>ok</em> {{nada}}</p>");
  assert.deepEqual(faltan, ["nada"]);
  assert.equal(escaparHtml(`"a" & 'b'`), "&quot;a&quot; &amp; &#39;b&#39;");
});

// ---------------------------------------------------------------
// Lo que lee Google
// ---------------------------------------------------------------

test("Google recibe los dos teléfonos y el horario de invierno real", () => {
  const datos = datosParaGoogle({ instante: JUEVES_DICIEMBRE });
  assert.deepEqual(datos.telephone, ["+34 616 778 900", "+34 642 914 308"]);

  const tardes = datos.openingHoursSpecification.find((h) => h.opens === "18:00");
  assert.equal(tardes.closes, "20:00");
  assert.deepEqual(tardes.dayOfWeek, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);

  const mananas = datos.openingHoursSpecification.find((h) => h.opens === "09:00");
  assert.ok(mananas.dayOfWeek.includes("Saturday"));
});

test("en verano Google sabe hasta cuándo vale el horario", () => {
  const datos = datosParaGoogle({ instante: new Date("2027-07-14T10:00:00+02:00") });
  assert.equal(datos.openingHoursSpecification.length, 1);
  assert.equal(datos.openingHoursSpecification[0].validFrom, "2027-07-01");
  assert.equal(datos.openingHoursSpecification[0].validThrough, "2027-08-31");
});

test("Google recibe los días especiales que se acercan", () => {
  const datos = datosParaGoogle({ instante: JUEVES_DICIEMBRE });
  const nochebuena = datos.specialOpeningHoursSpecification.find((d) => d.validFrom === "2026-12-24");
  const navidad = datos.specialOpeningHoursSpecification.find((d) => d.validFrom === "2026-12-25");
  assert.equal(nochebuena.closes, "14:00");
  assert.equal(navidad.opens, "00:00"); // cerrado todo el día
  assert.equal(navidad.closes, "00:00");
});

test("la nota media solo aparece si hay opiniones", () => {
  assert.equal(datosParaGoogle({ instante: JUEVES_DICIEMBRE }).aggregateRating, undefined);
  const conNota = datosParaGoogle({ instante: JUEVES_DICIEMBRE, valoraciones: { average: 5, count: 1 } });
  assert.equal(conNota.aggregateRating.ratingValue, 5);
});

test("el bloque para Google no puede romper la etiqueta <script>", () => {
  const etiqueta = etiquetaDatosGoogle({ instante: JUEVES_DICIEMBRE });
  const dentro = etiqueta.slice(etiqueta.indexOf(">") + 1, etiqueta.lastIndexOf("</script>"));
  assert.doesNotMatch(dentro, /</);
  assert.doesNotThrow(() => JSON.parse(dentro));
});
