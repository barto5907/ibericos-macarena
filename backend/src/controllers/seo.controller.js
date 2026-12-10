// =============================================================
// src/controllers/seo.controller.js
// SEO técnico: datos para Google (JSON-LD), sitemap y robots.
// Los datos de la tienda salen de la ficha (src/data/tienda.js).
// =============================================================

import { TIENDA } from "../data/tienda.js";
import { datosParaGoogle } from "../utils/datosGoogle.js";
import { listProducts } from "../services/products.service.js";
import { getRatingSummary } from "../services/reviews.service.js";

// GET /api/seo/local-business
// El mismo bloque que va dentro de la portada, con la nota media real
// (solo cuenta reseñas aprobadas). Útil para revisarlo a mano.
export async function localBusiness(_req, res) {
  const valoraciones = await getRatingSummary();
  res.set("Cache-Control", "public, max-age=900, stale-while-revalidate=1800");
  res.json(datosParaGoogle({ valoraciones }));
}

// GET /sitemap.xml
export async function sitemap(_req, res) {
  const today = new Date().toISOString().split("T")[0];
  const products = await listProducts();

  const urls = [
    { loc: `${TIENDA.web}/`, priority: "1.0", changefreq: "weekly" },
    // La galería sí se indexa: tiene contenido propio y las fotos
    // pueden posicionar en Google Imágenes gracias a los alt.
    { loc: `${TIENDA.web}/galeria`, priority: "0.6", changefreq: "monthly" },
    // Las páginas legales (cookies, privacidad, aviso) NO se incluyen
    // porque tienen <meta name="robots" content="noindex"> — incluirlas
    // genera warnings en Search Console.
    ...products.map((p) => ({
      loc: `${TIENDA.web}/productos/${p.slug}`,
      priority: "0.7",
      changefreq: "monthly",
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  res.set("Content-Type", "application/xml; charset=utf-8");
  res.set("Cache-Control", "public, max-age=3600");
  res.send(xml);
}

// GET /robots.txt
export function robots(_req, res) {
  const txt = `User-agent: *
Allow: /
Disallow: /api/auth/
Disallow: /api/reviews$

Sitemap: ${TIENDA.web}/sitemap.xml
`;
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.set("Cache-Control", "public, max-age=86400");
  res.send(txt);
}
