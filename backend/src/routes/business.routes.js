// =============================================================
// src/routes/business.routes.js
// GET /api/business/status · horario y estado abierto/cerrado.
// -------------------------------------------------------------
// Toda la lógica está en utils/horario.js; aquí solo se traduce
// al formato que espera la web (JS/script.js).
//
// Los nombres en inglés (status, schedule, opens…) se mantienen a
// propósito: los navegadores guardan script.js hasta un día, y una
// versión antigua del script tiene que seguir entendiendo esta
// respuesta. Lo nuevo (días especiales) va en campos añadidos.
// =============================================================

import { Router } from "express";
import {
  estadoTienda,
  proximosDiasEspeciales,
  semanaTipo,
} from "../utils/horario.js";

export const businessRouter = Router();

const aSlots = (tramos) => tramos.map((t) => ({ opens: t.abre, closes: t.cierra }));

businessRouter.get("/status", (_req, res) => {
  const ahora = new Date();
  const estado = estadoTienda(ahora);
  const verano = estado.temporada === "verano";

  res.set("Cache-Control", "no-store"); // el estado cambia minuto a minuto
  res.json({
    status: {
      open: estado.abierta,
      season: verano ? "summer" : "winter",
      closesAt: estado.cierraA,
      opensAt: estado.abreA,
      opensDay: estado.abreHoy ? "today" : estado.abreEl,
      message: estado.mensaje,
      special: estado.especial, // "Nochebuena", "Navidad"… o null
    },
    schedule: semanaTipo(estado.temporada).map((d) => ({
      weekday: d.diaSemana,
      label: d.nombre,
      slots: aSlots(d.tramos),
    })),
    season: verano ? "summer" : "winter",
    seasonLabel: verano ? "Horario de verano" : "Horario de invierno",
    timezone: "Europe/Madrid",
    // Días especiales de las próximas dos semanas (para avisar en el ticket)
    upcoming: proximosDiasEspeciales(ahora, 14).map((d) => ({
      date: d.fecha,
      name: d.nombre,
      label: d.fechaBonita,
      slots: aSlots(d.tramos),
    })),
  });
});
