import { test } from "node:test";
import assert from "node:assert/strict";
import { aMedias, conPrevio, conPrevios, conVistos, cuantoFalta, filtroVigente, proximoDespues, proximoSinVer, sinVer, ultimoEmpezado, unoCualquiera, type MapaProgreso } from "../lib/progress.ts";

test("aMedias: sólo los que se pueden seguir, del más reciente al más viejo", () => {
  const mapa: MapaProgreso = {
    "1x01": { t: 600, d: 2700, en: 100, visto: false },
    "1x02": { t: 2700, d: 2700, en: 300, visto: true },
    "1x03": { t: 5, d: 2700, en: 400, visto: false }, // menos de 15 s: no cuenta
    "1x04": { t: 1200, d: 2700, en: 200, visto: false },
    "2x01": { t: 2600, d: 2700, en: 500, visto: false }, // pasó el 92 %: ya es visto
    "2x02": { t: 900, d: 0, en: 50, visto: false }, // sin duración conocida igual sirve
  };
  assert.deepEqual(
    aMedias(mapa).map((x) => x.id),
    ["1x04", "1x01", "2x02"],
  );
  assert.equal(ultimoEmpezado(mapa)?.id, aMedias(mapa)[0].id, "el primero es el del destacado");
  assert.deepEqual(aMedias({}), []);
});

test("conPrevio: deshacer \"marcar como visto\" devuelve la posición exacta", () => {
  const previo = { t: 1200, d: 2700, en: 200, visto: false };
  const marcado: MapaProgreso = {
    "s01e04": { t: 2700, d: 2700, en: 900, visto: true },
    "s01e05": { t: 30, d: 2700, en: 100, visto: false },
  };
  const vuelto = conPrevio(marcado, "s01e04", previo);
  assert.deepEqual(vuelto["s01e04"], previo);
  assert.equal(ultimoEmpezado(vuelto)?.id, "s01e04", "vuelve a ser el destacado");
  assert.deepEqual(vuelto["s01e05"], marcado["s01e05"], "no toca los demás");
  assert.equal(marcado["s01e04"].visto, true, "no muta el mapa que recibe");
  // Si no había nada antes (el "para empezar"), deshacer lo saca del mapa.
  assert.equal("s01e04" in conPrevio(marcado, "s01e04", undefined), false);
});

test("proximoSinVer: el primero en orden que falta, con dónde seguir si quedó a medias", () => {
  const ids = ["s01e02", "s01e05", "s01e09", "s02e03"];
  const mapa: MapaProgreso = {
    "s01e02": { t: 2700, d: 2700, en: 100, visto: true },
    "s01e05": { t: 2600, d: 2700, en: 200, visto: false }, // pasó el 92 %: cuenta como visto
    "s01e09": { t: 761, d: 2700, en: 300, visto: false },
  };
  assert.deepEqual(proximoSinVer(ids, mapa), { id: "s01e09", desde: 761 });
  mapa["s01e09"] = { t: 2700, d: 2700, en: 400, visto: true };
  assert.deepEqual(proximoSinVer(ids, mapa), { id: "s02e03", desde: null });
  mapa["s02e03"] = { t: 5, d: 2700, en: 500, visto: false }; // menos de 15 s: se empieza de cero
  assert.deepEqual(proximoSinVer(ids, mapa), { id: "s02e03", desde: null });
  mapa["s02e03"] = { t: 2700, d: 2700, en: 600, visto: true };
  assert.equal(proximoSinVer(ids, mapa), null, "los vio todos");
  assert.deepEqual(proximoSinVer(ids, {}), { id: "s01e02", desde: null });
});

test("sinVer: los que faltan, en orden; el 92 % cuenta como visto", () => {
  const ids = ["s01e01", "s01e02", "s01e03", "s02e11"];
  const mapa: MapaProgreso = {
    "s01e01": { t: 2700, d: 2700, en: 100, visto: true },
    "s01e02": { t: 2600, d: 2700, en: 200, visto: false }, // pasó el 92 %
    "s01e03": { t: 900, d: 2700, en: 300, visto: false }, // a medias: falta
  };
  assert.deepEqual(sinVer(ids, mapa), ["s01e03", "s02e11"]);
  assert.deepEqual(sinVer(ids, {}), ids);
  mapa["s01e03"].visto = true;
  mapa["s02e11"] = { t: 2700, d: 2700, en: 400, visto: true };
  assert.deepEqual(sinVer(ids, mapa), []);
});

test("unoCualquiera: nunca el que se acaba de ver, y no se sale de la lista", () => {
  const ids = ["s01e01", "s01e02", "s02e11"];
  assert.equal(unoCualquiera(ids, "s02e11", 0), "s01e01");
  assert.equal(unoCualquiera(ids, "s02e11", 0.99), "s01e02");
  assert.equal(unoCualquiera(ids, "s02e11", 1), "s01e02", "1 no se pasa del final");
  assert.equal(unoCualquiera(ids, null, 0.5), "s01e02");
  for (let i = 0; i < 50; i++) assert.notEqual(unoCualquiera(ids, "s01e02"), "s01e02");
  assert.equal(unoCualquiera(["s02e11"], "s02e11", 0.3), null);
});

test("vistoElTexto: hoy, ayer, el día del mes, y el año sólo si es otro", async () => {
  const { vistoElTexto } = await import("../lib/episodes.ts");
  const ahora = new Date(2026, 10, 21, 0, 30).getTime(); // 21 nov, recién pasada la medianoche
  assert.equal(vistoElTexto(new Date(2026, 10, 21, 0, 5).getTime(), ahora), "visto hoy");
  assert.equal(vistoElTexto(new Date(2026, 10, 20, 23, 50).getTime(), ahora), "visto ayer", "cuenta días, no horas");
  assert.equal(vistoElTexto(new Date(2026, 10, 18, 22, 0).getTime(), ahora), "visto el 18 nov");
  assert.equal(vistoElTexto(new Date(2026, 0, 2, 12, 0).getTime(), ahora), "visto el 2 ene");
  assert.equal(vistoElTexto(new Date(2025, 11, 31, 12, 0).getTime(), ahora), "visto el 31 dic 2025");
  assert.equal(vistoElTexto(0, ahora), "", "sin fecha no inventa una");
  assert.equal(vistoElTexto(Number.NaN, ahora), "");
  assert.equal(vistoElTexto(ahora + 86_400_000 * 3, ahora), "", "un reloj adelantado no dice nada");
});

test("proximoDespues: el primero sin ver después del actual, y si no, desde el principio", () => {
  const ids = ["s01e01", "s01e02", "s01e03", "s01e04", "s01e05"];
  const visto = { t: 2400, d: 2400, en: 1, visto: true };
  const mapa: MapaProgreso = { s01e01: visto, s01e03: visto, s01e04: { t: 2300, d: 2400, en: 1, visto: false } };
  assert.equal(proximoDespues(ids, "s01e02", mapa), "s01e05", "el 3 está visto y el 4 pasó el 92 %");
  assert.equal(proximoDespues(ids, "s01e05", mapa), "s01e02", "después del último vuelve a empezar, sin el actual");
  assert.equal(proximoDespues(ids, "s01e05", mapa, ["s01e02"]), null);
  assert.equal(proximoDespues(ids, "s01e02", { ...mapa, s01e05: visto }), null, "sin contar el actual");
  assert.equal(proximoDespues(ids, "s01e09", {}), "s01e01", "un actual que no está en la lista no rompe");
});

test("filtroVigente: 'faltan' sólo con algo visto y algo por ver", () => {
  assert.equal(filtroVigente("faltan", 0, 24), "todos");
  assert.equal(filtroVigente("faltan", 24, 24), "todos");
  assert.equal(filtroVigente("faltan", 3, 24), "faltan");
  assert.equal(filtroVigente("todos", 3, 24), "todos");
});

test("cuantoFalta: lo que queda de los a medias más los que no se empezaron", () => {
  const caps = [
    { id: "s01e01", duracion: 3000 },
    { id: "s01e02", duracion: 3000 },
    { id: "s01e03", duracion: 3000 },
    { id: "s01e04", duracion: 0 },
  ];
  const mapa: MapaProgreso = {
    s01e01: { t: 3000, d: 3000, en: 1, visto: true },
    s01e02: { t: 2900, d: 3000, en: 2, visto: false }, // pasó el 92 %: no falta
    s01e03: { t: 1000, d: 3000, en: 3, visto: false }, // a medias: faltan 2000
    s01e04: { t: 0, d: 2400, en: 4, visto: false }, // la duración la sabe el navegador
  };
  assert.equal(cuantoFalta(caps, mapa), 2000 + 2400);
  assert.equal(cuantoFalta(caps.slice(0, 3), {}), 9000, "sin nada visto, la suma entera");
  assert.equal(cuantoFalta(caps, {}), null, "un capítulo sin duración conocida: no hay total");
  assert.equal(cuantoFalta(caps.slice(0, 2), { ...mapa, s01e02: { ...mapa.s01e02, visto: true } }), 0);
});

test("horasTexto: horas y minutos redondeados, sin ceros de más", async () => {
  const { horasTexto } = await import("../lib/episodes.ts");
  assert.equal(horasTexto(34800), "9 h 40 min");
  assert.equal(horasTexto(7200), "2 h");
  assert.equal(horasTexto(7190), "2 h");
  assert.equal(horasTexto(2700), "45 min");
  assert.equal(horasTexto(20), "1 min");
  assert.equal(horasTexto(0), "");
});

test("conVistos: marca los que faltan de una temporada y conPrevios lo deshace exacto", () => {
  const caps = [
    { id: "s02e01", duracion: 2700 },
    { id: "s02e02", duracion: 2800 },
    { id: "s02e03", duracion: 2900 },
    { id: "s02e04", duracion: 0 },
  ];
  const mapa: MapaProgreso = {
    "s02e01": { t: 2700, d: 2700, en: 10, visto: true }, // ya visto: no se toca
    "s02e02": { t: 1200, d: 2800, en: 20, visto: false }, // a medias
    "s01e01": { t: 300, d: 2600, en: 30, visto: false }, // otra temporada
  };
  const { mapa: marcado, previos } = conVistos(mapa, caps, 999);
  assert.deepEqual(Object.keys(previos).sort(), ["s02e02", "s02e03", "s02e04"]);
  assert.deepEqual(marcado["s02e01"], mapa["s02e01"], "el ya visto queda igual, con su fecha");
  assert.deepEqual(marcado["s02e02"], { t: 2800, d: 2800, en: 999, visto: true });
  assert.deepEqual(marcado["s02e03"], { t: 2900, d: 2900, en: 999, visto: true });
  assert.equal(marcado["s02e04"].visto, true, "sin duración conocida igual queda visto");
  assert.deepEqual(sinVer(caps.map((c) => c.id), marcado), []);
  assert.deepEqual(marcado["s01e01"], mapa["s01e01"], "no toca otra temporada");
  assert.equal(mapa["s02e02"].visto, false, "no muta el mapa que recibe");

  const vuelto = conPrevios(marcado, previos);
  assert.deepEqual(vuelto, mapa, "deshacer devuelve todo como estaba, posición incluida");
  assert.equal(ultimoEmpezado(vuelto)?.id, "s01e01", "el destacado vuelve a ser el de antes");
  assert.equal(vuelto["s02e02"].t, 1200);

  const nada = conVistos(marcado, caps, 1000);
  assert.deepEqual(nada.previos, {}, "con todo visto no hay nada que marcar");
  assert.deepEqual(nada.mapa, marcado);
});

test("metaTarjeta: la emisión y lo que dura, o lo que queda si quedó a medias", async () => {
  const { metaTarjeta } = await import("../lib/episodes.ts");
  assert.deepEqual(metaTarjeta("2002-04-11", 2940), ["11 abr 2002", "49 min"]);
  assert.deepEqual(metaTarjeta("2002-04-11", 2940, 600), ["11 abr 2002", "quedan 39 min"]);
  assert.deepEqual(metaTarjeta("2002-04-11", 2940, 2900), ["11 abr 2002", "queda 1 min"]);
  assert.deepEqual(metaTarjeta("2002-04-11", 0, 600), ["11 abr 2002"], "sin duración no inventa nada");
  assert.deepEqual(metaTarjeta("2002-04-11", 2940, 3000), ["11 abr 2002", "49 min"], "pasado del final, la duración");
  assert.deepEqual(metaTarjeta("", 2940), ["49 min"]);
});

test("cuentaTemporada: con el filtro dice cuántos faltan y cuánto tiempo; si no, capítulos y vistos", async () => {
  const { cuentaTemporada } = await import("../lib/episodes.ts");
  assert.equal(cuentaTemporada(13, 13, null, "todos"), "13 capítulos");
  assert.equal(cuentaTemporada(13, 2, null, "todos"), "13 capítulos, 11 vistos");
  assert.equal(cuentaTemporada(13, 12, null, "todos"), "13 capítulos, 1 visto");
  assert.equal(cuentaTemporada(13, 2, 5880, "faltan"), "faltan 2 · 1 h 38 min");
  assert.equal(cuentaTemporada(11, 1, 2460, "faltan"), "falta 1 · 41 min");
  assert.equal(cuentaTemporada(13, 2, null, "faltan"), "faltan 2", "sin duración, sin tiempo");
  assert.equal(cuentaTemporada(13, 0, 0, "faltan"), "13 capítulos, 13 vistos", "temporada completa: como siempre");
});
