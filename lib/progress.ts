"use client";

// El progreso vive en el localStorage de cada navegador. No hay base de datos.

import { useCallback, useEffect, useState } from "react";

export type Progreso = {
  /** segundos vistos */
  t: number;
  /** duración total en segundos, si se conoce */
  d: number;
  /** última vez que se guardó, ms */
  en: number;
  visto: boolean;
};

export type MapaProgreso = Record<string, Progreso>;

export const CLAVE = "ft.progreso";
/** A partir de este porcentaje el capítulo cuenta como visto. */
export const UMBRAL_VISTO = 0.92;
/** Menos que esto no vale la pena ofrecer "seguir desde". */
export const MINIMO_REANUDAR_S = 15;

export function leerProgreso(): MapaProgreso {
  if (typeof window === "undefined") return {};
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return {};
    const datos = JSON.parse(crudo);
    return datos && typeof datos === "object" ? (datos as MapaProgreso) : {};
  } catch {
    return {};
  }
}

export function escribirProgreso(mapa: MapaProgreso) {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(mapa));
  } catch {
    // sin espacio o modo privado: se sigue sin guardar
  }
}

export function guardarProgreso(id: string, t: number, d: number): MapaProgreso {
  const mapa = leerProgreso();
  const previo = mapa[id];
  const visto = (previo?.visto ?? false) || (d > 0 && t / d >= UMBRAL_VISTO);
  mapa[id] = { t: Math.floor(t), d: Math.floor(d || previo?.d || 0), en: Date.now(), visto };
  escribirProgreso(mapa);
  return mapa;
}

export function marcarVisto(id: string, visto = true): MapaProgreso {
  const mapa = leerProgreso();
  const previo = mapa[id];
  mapa[id] = { t: visto ? previo?.d ?? previo?.t ?? 0 : 0, d: previo?.d ?? 0, en: Date.now(), visto };
  escribirProgreso(mapa);
  return mapa;
}

/**
 * Devuelve el mapa con `id` vuelto a como estaba (`previo`), o sin él si no
 * tenía nada. Es el "deshacer" de marcar como visto: recupera la posición
 * exacta, que `marcarVisto(id, false)` perdería.
 */
export function conPrevio(mapa: MapaProgreso, id: string, previo: Progreso | undefined): MapaProgreso {
  const nuevo = { ...mapa };
  if (previo) nuevo[id] = { ...previo };
  else delete nuevo[id];
  return nuevo;
}

export function reponerProgreso(id: string, previo: Progreso | undefined): MapaProgreso {
  const mapa = conPrevio(leerProgreso(), id, previo);
  escribirProgreso(mapa);
  return mapa;
}

/** Cómo estaba cada capítulo antes de marcar varios juntos (undefined: no tenía nada). */
export type Previos = Record<string, Progreso | undefined>;

/**
 * Marca como vistos, de una vez, los de `capitulos` que todavía no se vieron
 * (los mismos que cuenta `sinVer`): para quien ya vio una temporada en otro
 * lado y no quiere tocar trece tarjetas. Devuelve el mapa nuevo y cómo estaba
 * cada uno que cambió, que es lo que necesita `conPrevios` para deshacerlo
 * sin perder ninguna posición. No toca los ya vistos ni muta `mapa`.
 */
export function conVistos(
  mapa: MapaProgreso,
  capitulos: { id: string; duracion: number }[],
  ahora: number,
): { mapa: MapaProgreso; previos: Previos } {
  const faltan = new Set(sinVer(capitulos.map((c) => c.id), mapa));
  const nuevo = { ...mapa };
  const previos: Previos = {};
  for (const c of capitulos) {
    if (!faltan.has(c.id)) continue;
    const previo = mapa[c.id];
    previos[c.id] = previo ? { ...previo } : undefined;
    const d = previo?.d || c.duracion || 0;
    nuevo[c.id] = { t: d || previo?.t || 0, d, en: ahora, visto: true };
  }
  return { mapa: nuevo, previos };
}

/** El deshacer de `conVistos`: cada capítulo de `previos` vuelve a como estaba. */
export function conPrevios(mapa: MapaProgreso, previos: Previos): MapaProgreso {
  let nuevo = mapa;
  for (const [id, previo] of Object.entries(previos)) nuevo = conPrevio(nuevo, id, previo);
  return nuevo === mapa ? { ...mapa } : nuevo;
}

/** ¿Se puede ofrecer "seguir desde"? */
export function reanudable(p: Progreso | undefined): boolean {
  if (!p || p.visto) return false;
  if (p.t < MINIMO_REANUDAR_S) return false;
  if (p.d > 0 && p.t / p.d >= UMBRAL_VISTO) return false;
  return true;
}

/** Los capítulos a medias (los que se pueden seguir), del más reciente al más viejo. */
export function aMedias(mapa: MapaProgreso): { id: string; p: Progreso }[] {
  return Object.entries(mapa)
    .filter(([, p]) => reanudable(p))
    .map(([id, p]) => ({ id, p }))
    .sort((a, b) => b.p.en - a.p.en);
}

/**
 * De una lista de capítulos en orden de emisión, el primero que todavía no se
 * vio. Si quedó a medias, `desde` trae dónde seguir; si no, es `null`.
 */
export function proximoSinVer(ids: string[], mapa: MapaProgreso): { id: string; desde: number | null } | null {
  for (const id of ids) {
    const p = mapa[id];
    if (p?.visto) continue;
    if (p && p.d > 0 && p.t / p.d >= UMBRAL_VISTO) continue;
    return { id, desde: reanudable(p) ? p!.t : null };
  }
  return null;
}

/** De una lista de capítulos, los que todavía no se vieron (en el mismo orden). */
export function sinVer(ids: string[], mapa: MapaProgreso): string[] {
  return ids.filter((id) => {
    const p = mapa[id];
    if (p?.visto) return false;
    return !(p && p.d > 0 && p.t / p.d >= UMBRAL_VISTO);
  });
}

/**
 * Cuánto falta para ver todos los de `capitulos` que todavía no se vieron
 * (los mismos que cuenta `sinVer`): lo que queda de los que quedaron a medias
 * y la duración entera del resto. Si de alguno no se sabe cuánto dura ni por
 * `duracion` ni por lo que vio el navegador, devuelve null: un total al que le
 * falta un capítulo diría menos de lo que es.
 */
export function cuantoFalta(capitulos: { id: string; duracion: number }[], mapa: MapaProgreso): number | null {
  const faltan = new Set(sinVer(capitulos.map((c) => c.id), mapa));
  let total = 0;
  for (const c of capitulos) {
    if (!faltan.has(c.id)) continue;
    const p = mapa[c.id];
    const d = c.duracion || p?.d || 0;
    if (d <= 0) return null;
    total += Math.max(0, d - (p && !p.visto ? Math.min(p.t, d) : 0));
  }
  return total;
}

/**
 * El primer capítulo sin ver que viene después de `actual` (sin contar a
 * `actual` ni a los de `salvo`); si no queda ninguno después, vuelve a
 * empezar por el principio. Para la capa de fin de capítulo cuando el que
 * sigue ya se vio: quien está repasando saltos se entera de dónde retomar.
 */
export function proximoDespues(
  ids: string[],
  actual: string,
  mapa: MapaProgreso,
  salvo: string[] = [],
): string | null {
  const i = ids.indexOf(actual);
  const orden = i < 0 ? ids : [...ids.slice(i + 1), ...ids.slice(0, i)];
  const faltan = sinVer(orden, mapa).filter((id) => id !== actual && !salvo.includes(id));
  return faltan[0] ?? null;
}

/**
 * Uno cualquiera de la lista, salvo `excepto` (el que se acaba de ver): para
 * quien ya vio los 24 y quiere volver a alguno sin elegir. `azar` va de 0 a 1
 * y se pasa en los tests; en el sitio es `Math.random()`.
 */
export function unoCualquiera(ids: string[], excepto: string | null = null, azar: number = Math.random()): string | null {
  const opciones = ids.filter((id) => id !== excepto);
  if (opciones.length === 0) return null;
  const i = Math.min(opciones.length - 1, Math.max(0, Math.floor(azar * opciones.length)));
  return opciones[i];
}

/** El capítulo empezado más recientemente que no está terminado. */
export function ultimoEmpezado(mapa: MapaProgreso): { id: string; p: Progreso } | null {
  let mejor: { id: string; p: Progreso } | null = null;
  for (const [id, p] of Object.entries(mapa)) {
    if (!reanudable(p)) continue;
    if (!mejor || p.en > mejor.p.en) mejor = { id, p };
  }
  return mejor;
}

export function useProgreso() {
  const [mapa, setMapa] = useState<MapaProgreso>({});
  const [listo, setListo] = useState(false);

  useEffect(() => {
    setMapa(leerProgreso());
    setListo(true);
    const alCambiar = (e: StorageEvent) => {
      if (e.key === null || e.key === CLAVE) setMapa(leerProgreso());
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, []);

  const guardar = useCallback((id: string, t: number, d: number) => {
    setMapa(guardarProgreso(id, t, d));
  }, []);

  const marcar = useCallback((id: string, visto = true) => {
    setMapa(marcarVisto(id, visto));
  }, []);

  const reponer = useCallback((id: string, previo: Progreso | undefined) => {
    setMapa(reponerProgreso(id, previo));
  }, []);

  // Varios juntos (una temporada): se escribe una sola vez. Devuelve cómo
  // estaba cada uno, para el deshacer.
  const marcarVarios = useCallback((capitulos: { id: string; duracion: number }[]): Previos => {
    const r = conVistos(leerProgreso(), capitulos, Date.now());
    escribirProgreso(r.mapa);
    setMapa(r.mapa);
    return r.previos;
  }, []);

  const reponerVarios = useCallback((previos: Previos) => {
    const m = conPrevios(leerProgreso(), previos);
    escribirProgreso(m);
    setMapa(m);
  }, []);

  return { mapa, listo, guardar, marcar, reponer, marcarVarios, reponerVarios };
}

/**
 * La grilla de la portada puede mostrar todos los capítulos o sólo los que
 * faltan en ese navegador. La preferencia vive en `ft.filtro`; no decide
 * nada más que qué tarjetas se dibujan.
 */
export const CLAVE_FILTRO = "ft.filtro";

export type Filtro = "todos" | "faltan";

export function leerFiltro(): Filtro {
  if (typeof window === "undefined") return "todos";
  try {
    return window.localStorage.getItem(CLAVE_FILTRO) === "faltan" ? "faltan" : "todos";
  } catch {
    return "todos";
  }
}

export function guardarFiltro(f: Filtro) {
  try {
    if (f === "faltan") window.localStorage.setItem(CLAVE_FILTRO, "faltan");
    else window.localStorage.removeItem(CLAVE_FILTRO);
  } catch {
    // modo privado: el filtro dura lo que dura la página
  }
}

/**
 * El filtro sólo tiene sentido si ya se vio alguno y todavía falta alguno:
 * sin vistos los dos modos son iguales, y con los 24 vistos "los que faltan"
 * dejaría la portada vacía. Fuera de eso, se muestran todos aunque se haya
 * guardado "faltan".
 */
export function filtroVigente(guardado: Filtro, vistos: number, total: number): Filtro {
  if (vistos <= 0 || vistos >= total) return "todos";
  return guardado;
}
