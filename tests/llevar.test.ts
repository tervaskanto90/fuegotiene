import { test } from "node:test";
import assert from "node:assert/strict";
import { contar, contarTexto, desempacar, empacar, juntar, MARCA } from "../lib/llevar.ts";
import { episodios } from "../lib/episodes.ts";
import type { MapaProgreso } from "../lib/progress.ts";

const caps = episodios.map((e) => ({ id: e.id, duracion: e.duracion }));
const min = 60000;

test("llevar: ida y vuelta conserva vistos, a medias y la fecha (al minuto)", () => {
  const d4 = caps[3].duracion;
  const mapa: MapaProgreso = {
    s01e01: { t: caps[0].duracion, d: caps[0].duracion, en: 1_796_000_000_000, visto: true },
    s01e04: { t: 761, d: d4, en: 1_796_100_000_123, visto: false },
    s01e05: { t: 5, d: 2870, en: 1_796_100_000_000, visto: false }, // 5 s: no vale la pena llevarlo
    s02e11: { t: 6000, d: 6342, en: 1_796_200_000_000, visto: false }, // pasó el 92 %: va como visto
  };
  const texto = empacar(caps, mapa);
  assert.match(texto, /^[0-9a-z.~]+$/, "sin nada que escapar en un link");
  assert.ok(texto.length < 60);
  const vuelta = desempacar(texto, caps)!;
  assert.deepEqual(Object.keys(vuelta).sort(), ["s01e01", "s01e04", "s02e11"]);
  assert.equal(vuelta.s01e01.visto, true);
  assert.deepEqual(vuelta.s01e04, { t: 761, d: d4, en: Math.floor(1_796_100_000_123 / min) * min, visto: false });
  assert.equal(vuelta.s02e11.visto, true);
  assert.deepEqual(contar(vuelta), { vistos: 2, medias: 1 });
});

test("llevar: los 24 vistos entran en un link corto", () => {
  const mapa: MapaProgreso = {};
  for (const c of caps) mapa[c.id] = { t: c.duracion, d: c.duracion, en: 1_796_000_000_000, visto: true };
  const texto = empacar(caps, mapa);
  assert.ok(texto.length < 300, `${texto.length} caracteres`);
  assert.equal(Object.keys(desempacar(texto, caps)!).length, 24);
  assert.equal(empacar(caps, {}), "");
});

test("llevar: lo que no se entiende se descarta sin romper", () => {
  assert.equal(desempacar("", caps), null);
  assert.equal(desempacar("2abc", caps), null, "otra versión");
  assert.equal(desempacar("1zzv~1.<script>", caps), null, "índice fuera de rango y basura");
  assert.equal(desempacar("1" + "0v~1.".repeat(500), caps), null, "demasiado largo");
  const uno = desempacar("10v~1.basura.1mzzzz~1", caps)!;
  assert.deepEqual(Object.keys(uno), ["s01e01", "s01e02"]);
  assert.equal(uno.s01e02.t, caps[1].duracion, "no pasa de la duración");
  assert.ok(MARCA.endsWith("="));
});

test("llevar: juntar nunca borra un visto ni retrocede", () => {
  const local: MapaProgreso = {
    a: { t: 2700, d: 2700, en: 10, visto: true },
    b: { t: 1500, d: 2700, en: 10, visto: false },
    c: { t: 300, d: 2700, en: 10, visto: false },
  };
  const traido: MapaProgreso = {
    a: { t: 100, d: 2700, en: 20, visto: false }, // allá iba menos: queda el visto
    b: { t: 900, d: 2700, en: 20, visto: false }, // allá iba menos: queda 1500
    c: { t: 2700, d: 2700, en: 20, visto: true }, // allá lo terminó
    d: { t: 600, d: 2700, en: 20, visto: false }, // acá no estaba
  };
  const { mapa, cambiados } = juntar(local, traido);
  assert.equal(cambiados, 2);
  assert.equal(mapa.a.visto, true);
  assert.equal(mapa.b.t, 1500);
  assert.equal(mapa.c.visto, true);
  assert.equal(mapa.d.t, 600);
  assert.equal(juntar(mapa, traido).cambiados, 0, "abrir el mismo link dos veces no cambia nada");
});

test("llevar: contarTexto", () => {
  assert.equal(contarTexto({ vistos: 11, medias: 2 }), "11 vistos y 2 a medias");
  assert.equal(contarTexto({ vistos: 1, medias: 0 }), "1 visto");
  assert.equal(contarTexto({ vistos: 0, medias: 3 }), "3 a medias");
});
