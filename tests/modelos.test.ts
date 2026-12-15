import { test } from "node:test";
import assert from "node:assert/strict";
import { casos, evaluarPlan, MAX_PLAN } from "../lib/simulacro.ts";
import { modeloDe, modelos } from "../lib/modelos.ts";

test("cada caso tiene su operativo modelo, y no sobra ninguno", () => {
  assert.deepEqual(Object.keys(modelos).sort(), casos.map((c) => c.id).sort());
  assert.deepEqual(modeloDe("no-existe"), []);
});

test("el modelo de cada caso saca 100, sin penas ni faltantes", () => {
  for (const caso of casos) {
    const texto = modeloDe(caso.id).join("\n\n");
    assert.ok(texto.length < MAX_PLAN, `${caso.id}: el modelo pasa el máximo del plan`);
    const r = evaluarPlan(caso, texto);
    assert.equal(r.puntaje, 100, `${caso.id}: sacó ${r.puntaje}; le faltó ${r.falto.join(", ")}`);
    assert.deepEqual(r.falto, [], `${caso.id}: ${r.falto.join(", ")}`);
  }
});

test("el modelo no mete al cliente adentro del operativo", () => {
  for (const caso of casos) {
    const texto = modeloDe(caso.id).join(" ");
    assert.doesNotMatch(texto, /el cliente/i, caso.id);
  }
});
