import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

type Ep = { id: string; temporada: number; numero: number; titulo: string; emision: string; key: string; duracion: number };

const datos = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "data", "episodes.json"), "utf8")) as Ep[];

test("hay 24 capítulos: 13 en la temporada 1 y 11 en la 2", () => {
  assert.equal(datos.length, 24);
  assert.equal(datos.filter((e) => e.temporada === 1).length, 13);
  assert.equal(datos.filter((e) => e.temporada === 2).length, 11);
});

test("ids, keys y numeración consistentes", () => {
  const ids = new Set(datos.map((e) => e.id));
  const keys = new Set(datos.map((e) => e.key));
  assert.equal(ids.size, 24);
  assert.equal(keys.size, 24);
  for (const e of datos) {
    assert.equal(e.id, `s${String(e.temporada).padStart(2, "0")}e${String(e.numero).padStart(2, "0")}`);
    assert.ok(e.titulo.trim().length > 0, `${e.id} sin título`);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(e.emision) || e.emision === "", `${e.id} fecha rara: ${e.emision}`);
    assert.ok(!/[?#%]/.test(e.key), `${e.id} key con caracteres problemáticos`);
  }
  for (const t of [1, 2]) {
    const numeros = datos.filter((e) => e.temporada === t).map((e) => e.numero).sort((a, b) => a - b);
    assert.deepEqual(numeros, numeros.map((_, i) => i + 1), `temporada ${t} con huecos`);
  }
});

test("cada capítulo trae su duración en segundos", () => {
  // Salen del índice de cada mp4 del bucket (lo que lee /api/estado/[id]).
  // Con 0 la tarjeta no dice cuánto dura hasta que alguien lo reproduce.
  for (const e of datos) {
    assert.ok(Number.isInteger(e.duracion), `${e.id} duración no entera: ${e.duracion}`);
    assert.ok(e.duracion >= 20 * 60 && e.duracion <= 120 * 60, `${e.id} duración rara: ${e.duracion}`);
  }
});

test("nombreDestino nombra el capítulo o el expediente, y nada si no existe", async () => {
  const { nombreDestino } = await import("../lib/episodes.ts");
  assert.deepEqual(nombreDestino("/expediente"), { href: "/expediente", boton: "ir al expediente", cual: "expediente" });
  const d = nombreDestino("/ver/s01e02");
  assert.equal(d?.boton, "ver el 1x02");
  assert.match(d?.cual ?? "", /^1x02, \S/);
  assert.equal(nombreDestino("/ver/s01e14"), null, "la temporada 1 tiene 13");
  assert.equal(nombreDestino("/ver/s03e01"), null);
});
