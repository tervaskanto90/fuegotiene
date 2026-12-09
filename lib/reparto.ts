// Quién actuó en cada capítulo.
//
// Los datos salen de la lista de episodios de Wikipedia en español (CC BY-SA),
// que el dueño del sitio exportó y pasó en un documento. **Son nombres, no
// texto**: acá no hay sinopsis copiadas, y si algún día se quieren, se
// escriben (misma regla que `data/episodes.json`).
//
// `invitados` son los que tienen un papel identificable en el capítulo, con
// el personaje cuando se lo pudo atar; `tambien` es el resto del reparto, que
// en esta serie es larguísimo: hay capítulos con más de veinte nombres.

import datos from "../data/reparto.json" with { type: "json" };
import { episodios } from "./episodes.ts";

export type Invitado = { actor: string; personaje: string };
export type RepartoCapitulo = { invitados: Invitado[]; tambien: string[] };

const reparto = datos as Record<string, RepartoCapitulo>;

export function repartoDe(id: string): RepartoCapitulo {
  return reparto[id] ?? { invitados: [], tambien: [] };
}

/** Cuántos nombres hay en total, para poder decirlo sin contarlos a mano. */
export function totalDeNombres(): number {
  return Object.values(reparto).reduce((n, r) => n + r.invitados.length + r.tambien.length, 0);
}

export type Recurrente = {
  actor: string;
  /** el personaje que se le conoce, si en algún capítulo quedó nombrado */
  personaje: string;
  /** en cuántos de los 24 aparece */
  capitulos: number;
  /** en cuáles, en el orden de emisión */
  ids: string[];
};

/**
 * Las caras que vuelven. Es lo mejor que tiene este listado: Los Simuladores
 * no repartía invitados sueltos, armaba una comunidad. El cliente de un
 * capítulo reaparece dos capítulos después recomendándole el grupo a otro, y
 * algunos terminan trabajando con ellos en la Brigada B.
 */
export function recurrentes(minimo = 3): Recurrente[] {
  const donde = new Map<string, string[]>();
  const anotar = (actor: string, id: string) => donde.set(actor, [...(donde.get(actor) ?? []), id]);
  const personaje = new Map<string, string>();
  for (const id of episodios.map((e) => e.id)) {
    const r = repartoDe(id);
    for (const i of r.invitados) {
      anotar(i.actor, id);
      // El primer personaje con nombre propio que se le conoce queda pegado.
      if (i.personaje && /^[A-ZÁÉÍÓÚÑ]/.test(i.personaje) && !personaje.has(i.actor)) {
        personaje.set(i.actor, i.personaje);
      }
    }
    for (const a of r.tambien) anotar(a, id);
  }
  return [...donde.entries()]
    .filter(([, ids]) => ids.length >= minimo)
    .map(([actor, ids]) => ({ actor, personaje: personaje.get(actor) ?? "", capitulos: ids.length, ids }))
    .sort((a, b) => b.capitulos - a.capitulos || a.actor.localeCompare(b.actor, "es"));
}

/**
 * Un texto como se compara en la búsqueda: sin acentos, sin apóstrofos, en
 * minúscula y con los espacios de a uno. Así "delia" encuentra a D'Elía y
 * "galvan" a Galván, que es como se escribe en un teléfono.
 */
export function plano(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’´`]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export type Hallado = {
  actor: string;
  /** los personajes con que figura, sin repetir, en orden de emisión */
  personajes: string[];
  /** los capítulos donde aparece, en orden de emisión */
  ids: string[];
};

export type Busqueda = { hallados: Hallado[]; total: number };

/** Lo mínimo que hay que escribir para que la búsqueda arranque. */
export const LETRAS_PARA_BUSCAR = 2;

/**
 * Busca un nombre en el reparto entero: el del actor o el de cualquiera de
 * sus personajes. Cada palabra escrita tiene que estar en alguno de los dos
 * (en cualquier orden: "rissi claudio" sirve). Primero van los que empiezan
 * con lo escrito, después los que más capítulos tienen. Devuelve hasta
 * `maximo` y cuántos había en total, para poder decir que hay más.
 */
export function buscarEnReparto(texto: string, maximo = 8): Busqueda {
  const consulta = plano(texto);
  if (consulta.replace(/ /g, "").length < LETRAS_PARA_BUSCAR) return { hallados: [], total: 0 };
  const palabras = consulta.split(" ");

  const fichas = new Map<string, Hallado>();
  for (const id of episodios.map((e) => e.id)) {
    const r = repartoDe(id);
    const anotar = (actor: string, personaje: string) => {
      const f = fichas.get(actor) ?? { actor, personajes: [], ids: [] };
      if (!f.ids.includes(id)) f.ids.push(id);
      if (personaje && !f.personajes.includes(personaje)) f.personajes.push(personaje);
      fichas.set(actor, f);
    };
    for (const i of r.invitados) anotar(i.actor, i.personaje);
    for (const a of r.tambien) anotar(a, "");
  }

  const puntuados: { f: Hallado; empieza: boolean }[] = [];
  for (const f of fichas.values()) {
    const actor = plano(f.actor);
    const todo = [actor, ...f.personajes.map(plano)].join(" | ");
    if (!palabras.every((p) => todo.includes(p))) continue;
    const empieza =
      actor.startsWith(consulta) || actor.split(" ").some((w) => w.startsWith(palabras[0]));
    puntuados.push({ f, empieza });
  }
  puntuados.sort(
    (a, b) =>
      Number(b.empieza) - Number(a.empieza) ||
      b.f.ids.length - a.f.ids.length ||
      a.f.actor.localeCompare(b.f.actor, "es"),
  );
  return { hallados: puntuados.slice(0, maximo).map((p) => p.f), total: puntuados.length };
}

export type ConQuien = {
  /** hasta `cuantos` nombres, primero los que tienen personaje con nombre */
  nombres: string[];
  /** cuántos nombres tiene el reparto entero del capítulo */
  total: number;
};

/**
 * Quiénes actúan en un capítulo, para decirlo en una línea donde la sinopsis
 * no está (vacía a propósito). Van primero los invitados con un papel
 * nombrado, que son los que mueven el capítulo, en el orden del listado;
 * después el resto de los invitados. Nunca los de `tambien`.
 */
export function conQuien(id: string, cuantos = 3): ConQuien {
  const r = repartoDe(id);
  const con = r.invitados.filter((i) => i.personaje);
  const sin = r.invitados.filter((i) => !i.personaje);
  return {
    nombres: [...con, ...sin].slice(0, cuantos).map((i) => i.actor),
    total: r.invitados.length + r.tambien.length,
  };
}

