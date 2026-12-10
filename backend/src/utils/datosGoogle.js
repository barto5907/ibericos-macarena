// =============================================================
// src/utils/datosGoogle.js · LO QUE LEE GOOGLE DE LA TIENDA
// -------------------------------------------------------------
// Genera el bloque JSON-LD (schema.org "LocalBusiness") que va
// escondido en la portada. Google lo usa para entender el negocio:
// dirección, teléfonos, horario de la temporada actual, días
// especiales que se acercan y, si hay opiniones, la nota media.
//
// Todo sale de la ficha (src/data/tienda.js) y del horario
// (utils/horario.js). No hay nada escrito a mano aquí.
// =============================================================

import { TIENDA } from "../data/tienda.js";
import { momentoEnMadrid, proximosDiasEspeciales, semanaTipo, temporadaDe } from "./horario.js";

const DIAS_SCHEMA = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Cuántos días por delante se anuncian los días especiales a Google
const DIAS_ESPECIALES_ANUNCIADOS = 60;

/**
 * Horario semanal de la temporada actual en formato schema.org.
 * Agrupa los días con el mismo tramo: "lunes a viernes 9–14" es una entrada.
 */
function horarioSemanal(temporada, anio, ficha) {
  const grupos = new Map(); // "09:00-14:00" → ["Monday", …]
  for (const dia of semanaTipo(temporada, ficha)) {
    for (const t of dia.tramos) {
      const clave = `${t.abre}-${t.cierra}`;
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(DIAS_SCHEMA[dia.diaSemana]);
    }
  }

  // El horario de verano solo vale entre sus fechas: se lo decimos a Google.
  const { desde, hasta } = ficha.horario.fechasDeVerano;
  const vigencia = temporada === "verano"
    ? { validFrom: `${anio}-${desde}`, validThrough: `${anio}-${hasta}` }
    : {};

  return [...grupos].map(([clave, dias]) => {
    const [opens, closes] = clave.split("-");
    return {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: dias.length === 1 ? dias[0] : dias,
      opens,
      closes,
      ...vigencia,
    };
  });
}

/**
 * Días especiales como horario de un solo día.
 * Cerrado todo el día se escribe 00:00–00:00 (convención de schema.org).
 */
function horarioEspecial(instante, ficha) {
  return proximosDiasEspeciales(instante, DIAS_ESPECIALES_ANUNCIADOS, ficha).flatMap((d) => {
    const tramos = d.tramos.length ? d.tramos : [{ abre: "00:00", cierra: "00:00" }];
    return tramos.map((t) => ({
      "@type": "OpeningHoursSpecification",
      name: d.nombre,
      validFrom: d.fecha,
      validThrough: d.fecha,
      opens: t.abre,
      closes: t.cierra,
    }));
  });
}

/**
 * El bloque completo, como objeto.
 * @param {object}  opciones
 * @param {Date}    [opciones.instante]     el momento (por defecto, ahora)
 * @param {{average:number, count:number}} [opciones.valoraciones] nota media real
 */
export function datosParaGoogle({ instante = new Date(), valoraciones, ficha = TIENDA } = {}) {
  const { fecha } = momentoEnMadrid(instante);
  const temporada = temporadaDe(fecha, ficha);
  const { direccion: dir, coordenadas: geo } = ficha;

  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "Store", "FoodEstablishment"],
    "@id": `${ficha.web}/#localbusiness`,
    name: ficha.nombre,
    alternateName: ficha.nombreAlternativo,
    description: ficha.descripcion,
    slogan: ficha.lema,
    url: `${ficha.web}/`,
    logo: `${ficha.web}/static/marca/favicon-180.png`,
    image: `${ficha.web}/static/marca/og-image.jpg`,
    telephone: ficha.telefonos,
    email: ficha.email,
    priceRange: "€€",
    currenciesAccepted: "EUR",
    paymentAccepted: "Cash, Credit Card, Debit Card",
    foundingDate: String(ficha.fundada),
    founder: { "@type": "Person", name: ficha.fundadora },
    address: {
      "@type": "PostalAddress",
      streetAddress: dir.calle,
      addressLocality: dir.localidad,
      addressRegion: dir.provincia,
      postalCode: dir.codigoPostal,
      addressCountry: dir.pais,
    },
    geo: { "@type": "GeoCoordinates", latitude: geo.latitud, longitude: geo.longitud },
    hasMap: `https://www.google.com/maps?q=${geo.latitud},${geo.longitud}`,
    areaServed: [
      { "@type": "City", name: dir.localidad },
      { "@type": "AdministrativeArea", name: dir.provincia },
      { "@type": "AdministrativeArea", name: "Condado de Huelva" },
    ],
    openingHoursSpecification: horarioSemanal(temporada, fecha.slice(0, 4), ficha),
    specialOpeningHoursSpecification: horarioEspecial(instante, ficha),
    ...(valoraciones?.count > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: valoraciones.average,
        reviewCount: valoraciones.count,
        bestRating: 5,
        worstRating: 1,
      },
    }),
  };
}

/**
 * El bloque listo para pegar en el <head> de una página.
 * Se escapa "<" para que ningún texto pueda cerrar la etiqueta <script>.
 */
export function etiquetaDatosGoogle(opciones) {
  const json = JSON.stringify(datosParaGoogle(opciones), null, 2).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">\n${json}\n</script>`;
}
