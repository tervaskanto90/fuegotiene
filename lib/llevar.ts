// Llevar lo visto a otro dispositivo sin base de datos: el progreso viaja en
// el fragmento (#) de un link. El fragmento no llega nunca al servidor —ni a
// Vercel ni a los logs—, así que no hay nada que guardar ni que cobrar. Del
// otro lado se suma a lo que ya había: nunca borra un visto ni retrocede un
// capítulo que allá iba más adelantado.
//
// Formato (versión 1): "1" + entradas separadas por ".". Cada entrada es el
// índice del capítulo en orden de emisión (base 36), "v" si está visto o "m" +
// segundos (base 36) si quedó a medias, y "~" + minutos desde 1970 (base 36)
// de la última vez que se miró. Todo con caracteres que no hay que escapar.
// Las duraciones no viajan: salen de data/episodes.json del otro lado.

import { reanudable, UMBRAL_VISTO, type MapaProgreso, type Progreso } from "./progress.ts";

export const MARCA = "lleva=";
const VERSION = "1";

type Capitulo = { id: string; duracion: number };

function estaVisto(p: Progreso | undefined): boolean {
  if (!p) return false;
  return p.visto || (p.d > 0 && p.t / p.d >= UMBRAL_VISTO);
}

/** Lo que se lleva: los vistos y los que quedaron a medias. "" si no hay nada. */
export function empacar(capitulos: Capitulo[], mapa: MapaProgreso): string {
  const partes: string[] = [];
  capitulos.forEach((c, i) => {
    const p = mapa[c.id];
    if (!p) return;
    const visto = estaVisto(p);
    if (!visto && !reanudable(p)) return;
    const en = Number.isFinite(p.en) && p.en > 0 ? Math.floor(p.en / 60000).toString(36) : "0";
    partes.push(`${i.toString(36)}${visto ? "v" : "m" + Math.floor(p.t).toString(36)}~${en}`);
  });
  return partes.length ? VERSION + partes.join(".") : "";
}

/** El mapa que trae un link, o null si no se entiende. Lo que no cuadra se descarta. */
export function desempacar(texto: string, capitulos: Capitulo[]): MapaProgreso | null {
  if (!texto.startsWith(VERSION) || texto.length > 2000) return null;
  const mapa: MapaProgreso = {};
  for (const parte of texto.slice(VERSION.length).split(".")) {
    const m = /^([0-9a-z]{1,2})(v|m([0-9a-z]{1,4}))~([0-9a-z]{1,8})$/.exec(parte);
    if (!m) continue;
    const c = capitulos[parseInt(m[1], 36)];
    if (!c || mapa[c.id]) continue;
    const d = c.duracion > 0 ? c.duracion : 0;
    const en = parseInt(m[4], 36) * 60000;
    if (m[2] === "v") {
      mapa[c.id] = { t: d, d, en, visto: true };
    } else {
      let t = parseInt(m[3], 36);
      if (d > 0) t = Math.min(t, d);
      mapa[c.id] = { t, d, en, visto: d > 0 && t / d >= UMBRAL_VISTO };
    }
  }
  return Object.keys(mapa).length ? mapa : null;
}

/**
 * Suma lo traído a lo que había. Gana lo que esté más adelante: un visto le
 * gana a un a medias, y entre dos a medias el que va más lejos. `cambiados`
 * cuenta los capítulos que quedaron distintos.
 */
export function juntar(local: MapaProgreso, traido: MapaProgreso): { mapa: MapaProgreso; cambiados: number } {
  const mapa: MapaProgreso = { ...local };
  let cambiados = 0;
  for (const [id, p] of Object.entries(traido)) {
    const aca = local[id];
    let gana: Progreso | null = null;
    if (!aca) gana = p;
    else if (estaVisto(aca)) gana = null;
    else if (estaVisto(p) || p.t > aca.t) gana = { ...p, d: p.d || aca.d };
    if (gana) {
      mapa[id] = gana;
      cambiados++;
    }
  }
  return { mapa, cambiados };
}

/** Cuántos vistos y cuántos a medias hay en un mapa: para decirlo en pantalla. */
export function contar(mapa: MapaProgreso): { vistos: number; medias: number } {
  let vistos = 0;
  let medias = 0;
  for (const p of Object.values(mapa)) {
    if (estaVisto(p)) vistos++;
    else if (reanudable(p)) medias++;
  }
  return { vistos, medias };
}

/** "11 vistos y 2 a medias", "1 visto", "3 a medias". */
export function contarTexto({ vistos, medias }: { vistos: number; medias: number }): string {
  const v = vistos ? `${vistos} ${vistos === 1 ? "visto" : "vistos"}` : "";
  const m = medias ? `${medias} a medias` : "";
  return v && m ? `${v} y ${m}` : v || m;
}
