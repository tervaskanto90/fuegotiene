import datos from "../data/episodes.json" with { type: "json" };

export type Episodio = {
  /** s01e01 */
  id: string;
  temporada: number;
  numero: number;
  titulo: string;
  /** fecha de emisión original, ISO YYYY-MM-DD, o "" */
  emision: string;
  /** vacío a propósito: si se quieren sinopsis, se escriben */
  sinopsis: string;
  /** en segundos; 0 = desconocida */
  duracion: number;
  /** nombre del objeto en R2 */
  key: string;
  /** subtítulos .vtt en R2, o "" */
  sub: string;
  /** imagen en public/art/, o "" para usar la trama con el número */
  arte: string;
};

export const episodios: Episodio[] = [...(datos as Episodio[])].sort(
  (a, b) => a.temporada - b.temporada || a.numero - b.numero,
);

export function buscar(id: string): Episodio | undefined {
  return episodios.find((e) => e.id === id);
}

export function siguiente(id: string): Episodio | null {
  const i = episodios.findIndex((e) => e.id === id);
  return i >= 0 && i + 1 < episodios.length ? episodios[i + 1] : null;
}

export function anterior(id: string): Episodio | null {
  const i = episodios.findIndex((e) => e.id === id);
  return i > 0 ? episodios[i - 1] : null;
}

export function porTemporada(): { temporada: number; episodios: Episodio[] }[] {
  const mapa = new Map<number, Episodio[]>();
  for (const e of episodios) {
    if (!mapa.has(e.temporada)) mapa.set(e.temporada, []);
    mapa.get(e.temporada)!.push(e);
  }
  return [...mapa.entries()].map(([temporada, episodios]) => ({ temporada, episodios }));
}

/** "1x03" */
export function codigo(e: Pick<Episodio, "temporada" | "numero">): string {
  return `${e.temporada}x${String(e.numero).padStart(2, "0")}`;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "8 ene 2002". Sin locale del sistema para que servidor y navegador coincidan. */
export function fechaCorta(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "";
  return `${Number(m[3])} ${MESES[Number(m[2]) - 1] ?? ""} ${m[1]}`;
}

/**
 * "visto hoy", "visto ayer", "visto el 18 nov" o, de otro año, "visto el 18 nov
 * 2025". `en` es la última vez que se guardó el progreso (ms); los días se
 * cuentan en la hora del navegador. Sin fecha válida, "".
 */
export function vistoElTexto(en: number, ahora: number = Date.now()): string {
  if (!Number.isFinite(en) || en <= 0 || en > ahora + 60_000) return "";
  const f = new Date(en);
  const hoy = new Date(ahora);
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((dia(hoy) - dia(f)) / 86_400_000);
  if (dias <= 0) return "visto hoy";
  if (dias === 1) return "visto ayer";
  const anio = f.getFullYear() === hoy.getFullYear() ? "" : ` ${f.getFullYear()}`;
  return `visto el ${f.getDate()} ${MESES[f.getMonth()]}${anio}`;
}

/** "47 min" */
export function duracionTexto(segundos: number): string {
  if (!segundos || segundos <= 0) return "";
  return `${Math.round(segundos / 60)} min`;
}

/** "quedan 23 min", "queda 1 min", o "" si no se sabe cuánto dura */
export function quedaTexto(visto: number, duracion: number): string {
  if (!duracion || duracion <= 0 || visto >= duracion) return "";
  const min = Math.max(1, Math.round((duracion - visto) / 60));
  return min === 1 ? "queda 1 min" : `quedan ${min} min`;
}

/**
 * Lo que dice la tarjeta debajo del título: la emisión y cuánto dura, o, si
 * quedó a medias (`vistoHasta` > 0), cuánto queda: "11 abr 2002 · quedan 38
 * min", lo mismo que dice el destacado. Va en partes para que el renglón se
 * corte entre una y otra, nunca adentro.
 */
export function metaTarjeta(emision: string, duracion: number, vistoHasta = 0): string[] {
  const resto = vistoHasta > 0 ? quedaTexto(vistoHasta, duracion) : "";
  return [fechaCorta(emision), resto || duracionTexto(duracion)].filter(Boolean);
}

/** "9 h 40 min", "2 h", "45 min": para un total de varios capítulos. 0 o menos, "". */
export function horasTexto(segundos: number): string {
  if (!Number.isFinite(segundos) || segundos <= 0) return "";
  const min = Math.max(1, Math.round(segundos / 60));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/**
 * Lo que dice la cabeza de una temporada al lado de su nombre. Con "todos":
 * "13 capítulos, 11 vistos". Con "los que me faltan" la grilla ya esconde lo
 * visto, así que la cabeza dice lo que queda y cuánto tiempo es: "faltan 2 ·
 * 1 h 38 min" (sin el tiempo si falta alguna duración). Corto a propósito: el
 * título no se parte y tiene que entrar a 320 px al lado del salto.
 * `faltan` se cuenta como sinVer (el 92 % ya es visto), igual que el filtro.
 */
export function cuentaTemporada(
  total: number,
  faltan: number,
  segundos: number | null,
  filtro: "todos" | "faltan",
): string {
  const vistos = total - faltan;
  if (filtro === "faltan" && faltan > 0) {
    const tiempo = segundos ? horasTexto(segundos) : "";
    return `${faltan === 1 ? "falta 1" : `faltan ${faltan}`}${tiempo ? ` · ${tiempo}` : ""}`;
  }
  return `${total} capítulos${vistos > 0 ? `, ${vistos} ${vistos === 1 ? "visto" : "vistos"}` : ""}`;
}

/** "12:41" o "1:02:03" */
export function tiempoTexto(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? h + ":" : ""}${mm}:${String(r).padStart(2, "0")}`;
}

/** "A", "A y B", "A, B y C". */
export function enumerar(nombres: string[]): string {
  if (nombres.length <= 1) return nombres.join("");
  return `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}

/**
 * Cómo nombrar la dirección a la que iba alguien que cayó en el juego (ya
 * validada con destinoDe de lib/puerta.ts). `boton` es la acción exacta;
 * `cual`, lo que va en la frase después de "al". null si el capítulo no existe.
 */
export function nombreDestino(ruta: string): { href: string; boton: string; cual: string } | null {
  if (ruta === "/expediente") return { href: ruta, boton: "ir al expediente", cual: "expediente" };
  const m = /^\/ver\/(s\d{2}e\d{2})$/.exec(ruta);
  const e = m ? buscar(m[1]) : undefined;
  if (!e) return null;
  return { href: ruta, boton: `ver el ${codigo(e)}`, cual: `${codigo(e)}, ${e.titulo}` };
}
