import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarCaso, casos, contarPalabras, evaluarPlan, MAX_PLAN, MINIMO_PALABRAS, textoPalabras, queAlcanza, etiquetasDelBalance, tieneArreglo } from "../lib/simulacro.ts";

const caso = casos[0];

const PLAN_COMPLETO = `Primero Medina investiga al dueño del local: a qué hora entra, con quién almuerza,
qué deudas tiene y de qué se jacta. Con esos datos Santos arma el operativo. Lamponne consigue una oficina en
el centro, papeles con sello y una camioneta con el logo. Ravenna se hace pasar por un perito tasador de una
cadena mucho más grande, y se presenta el martes a las diez. El día del operativo cada uno está en su puesto:
mientras Ravenna lo entretiene, Medina deja el expediente sobre el escritorio. Si sospecha, por las dudas
tenemos un segundo tasador listo para llamar. Cuando firma, levantamos todo, se desarma la oficina y nadie
vuelve a vernos: no queda rastro.`;

test("un plan vacío no es un operativo", () => {
  const r = evaluarPlan(caso, "");
  assert.equal(r.veredicto, "vacio");
  assert.equal(r.puntaje, 0);
  assert.equal(r.fases.length, 1);
  assert.equal(r.tuvo.length, 0);
  assert.ok(r.falto.length > 0);
  assert.equal(evaluarPlan(caso, "hacer algo").veredicto, "vacio");
});

test("un plan con todas las piezas sale redondo", () => {
  const r = evaluarPlan(caso, PLAN_COMPLETO);
  assert.equal(r.veredicto, "redondo");
  assert.ok(r.puntaje >= 78, `puntaje ${r.puntaje}`);
  assert.equal(r.fases.length, 4);
  assert.deepEqual(
    r.fases.map((f) => f.titulo),
    ["el estudio", "el montaje", "el operativo", "la salida"],
  );
  assert.equal(r.falto.length, 0);
  for (const f of r.fases) assert.ok(f.texto.length > 40, f.titulo);
});

test("la violencia hunde el operativo por más completo que esté", () => {
  const r = evaluarPlan(caso, `${PLAN_COMPLETO} Si no afloja lo amenazamos y le pegamos un susto.`);
  assert.ok(r.puntaje < evaluarPlan(caso, PLAN_COMPLETO).puntaje - 30);
  assert.ok(r.falto.some((f) => /violencia/.test(f)));
  assert.match(r.fases[2].texto, /no (lo )?hace|línea|no laburamos así/i);
});

test("ir a la policía o hablarle de frente no es un operativo", () => {
  const frontal = evaluarPlan(caso, `${PLAN_COMPLETO} Igual primero hay que hablar con él y decirle la verdad.`);
  assert.ok(frontal.falto.some((f) => /de frente/.test(f)));
  const judicial = evaluarPlan(caso, `${PLAN_COMPLETO} Si no, hacer la denuncia y meter un juicio.`);
  assert.ok(judicial.falto.some((f) => /justicia|polic/.test(f)));
});

test("un plan a medias queda en el medio de la tabla", () => {
  const r = evaluarPlan(
    caso,
    `Ravenna se hace pasar por un inversor interesado en el local y le hace una oferta muy alta,
     para que el dueño se entusiasme. Después no aparece más y el dueño se queda sin la cadena y sin él.`,
  );
  assert.ok(["raspando", "sale"].includes(r.veredicto), r.veredicto);
  assert.ok(r.tuvo.length > 0 && r.falto.length > 0);
});

test("el mismo plan da siempre el mismo relato", () => {
  const a = evaluarPlan(caso, PLAN_COMPLETO);
  const b = evaluarPlan(caso, PLAN_COMPLETO);
  assert.deepEqual(a, b);
});

test("planes distintos no se narran todos igual", () => {
  // Cada fase elige entre varias variantes según un hash del texto, así que
  // dos planes sueltos pueden coincidir; sobre un conjunto, no.
  const variantes = Array.from({ length: 14 }, (_, i) => `${PLAN_COMPLETO} Detalle número ${i} del operativo.`);
  const resultados = variantes.map((v) => evaluarPlan(caso, v));
  for (const r of resultados) assert.equal(r.veredicto, "redondo");
  for (let f = 0; f < 4; f++) {
    const distintas = new Set(resultados.map((r) => r.fases[f].texto));
    assert.ok(distintas.size >= 2, `la fase ${f} se narró siempre igual en 14 planes`);
  }
});

test("el mismo plan se lee igual en cualquier caso, pero nombra al cliente de ese caso", () => {
  for (const c of casos) {
    const r = evaluarPlan(
      c,
      `Hay que encontrarle la vuelta a este asunto sin hacer demasiado ruido ni complicarse la vida,
       buscando que la cosa se acomode sola con el tiempo y que todo el mundo quede tranquilo al final.`,
    );
    assert.equal(r.veredicto, "se-cae");
    const nombre = c.cliente.split(",")[0];
    assert.ok(
      [...r.fases.map((f) => f.texto), r.nota].some((t) => t.includes(nombre)),
      `${c.id} no nombra a ${nombre}`,
    );
  }
});

test("un texto gigante no rompe nada", () => {
  const r = evaluarPlan(caso, PLAN_COMPLETO + " relleno".repeat(5000));
  assert.ok(r.puntaje <= 100 && r.puntaje >= 0);
  assert.equal(r.fases.length, 4);
  assert.ok(MAX_PLAN < 10000);
});

test("los dieciséis casos están completos y son distintos", () => {
  assert.equal(casos.length, 16);
  assert.equal(new Set(casos.map((c) => c.id)).size, 16);
  for (const c of casos) {
    assert.ok(c.titulo && c.cliente.includes(","), c.id);
    assert.ok(c.problema.length > 80 && c.objetivo.length > 20, c.id);
    assert.ok(c.limites.length >= 3, c.id);
    // La nota del desenlace pega el objetivo delante de otra oración: tiene
    // que cerrar con punto.
    assert.match(c.objetivo, /\.$/, c.id);
    assert.equal(buscarCaso(c.id), c);
  }
  assert.equal(buscarCaso("no-existe"), undefined);
});

test("el plan completo abre la puerta desde cualquiera de los casos", () => {
  for (const c of casos) assert.ok(evaluarPlan(c, PLAN_COMPLETO).puntaje >= 70, c.id);
});

test("la nota del operativo redondo nombra el objetivo entero, con su \"que\"", () => {
  for (const c of casos) {
    const r = evaluarPlan(c, PLAN_COMPLETO);
    if (r.veredicto !== "redondo") continue;
    const objetivo = c.objetivo.charAt(0).toLowerCase() + c.objetivo.slice(1);
    assert.ok(r.nota.startsWith(`Se consigue lo que se buscaba: ${objetivo} `), `${c.id}: ${r.nota}`);
  }
  assert.equal(evaluarPlan(buscarCaso("poliza")!, PLAN_COMPLETO).veredicto, "redondo");
  assert.equal(evaluarPlan(buscarCaso("prueba")!, PLAN_COMPLETO).veredicto, "redondo");
  assert.equal(evaluarPlan(buscarCaso("cancion")!, PLAN_COMPLETO).veredicto, "redondo");
  assert.equal(evaluarPlan(buscarCaso("consorcio")!, PLAN_COMPLETO).veredicto, "redondo");
  assert.equal(evaluarPlan(buscarCaso("kilometros")!, PLAN_COMPLETO).veredicto, "redondo");
  assert.equal(evaluarPlan(buscarCaso("egresados")!, PLAN_COMPLETO).veredicto, "redondo");
  assert.equal(evaluarPlan(buscarCaso("deposito")!, PLAN_COMPLETO).veredicto, "redondo");
  assert.equal(evaluarPlan(buscarCaso("cuadro")!, PLAN_COMPLETO).veredicto, "redondo");
});

test("contarPalabras", () => {
  assert.equal(contarPalabras(""), 0);
  assert.equal(contarPalabras("   "), 0);
  assert.equal(contarPalabras("uno dos  tres\ncuatro"), 4);
});

test("la violencia se detecta en todas sus formas", () => {
  const formas = [
    "lo amenazamos con contarle todo a la familia",
    "que alguien lo amenace por teléfono",
    "le mandamos a un par a que lo apreten",
    "hay que meterle miedo para que afloje",
    "le pegamos un susto en la puerta de la casa",
    "conseguimos un arma para asustarlo",
    "si no, lo secuestramos un rato",
  ];
  for (const f of formas) {
    const r = evaluarPlan(
      caso,
      `${f}. Después de eso seguimos con el resto del plan, que ya está armado y coordinado entre todos nosotros desde hace rato.`,
    );
    assert.ok(
      r.falto.some((x) => /violencia/.test(x)),
      `no detectó violencia en: ${f}`,
    );
  }
});

test("no confunde castellano corriente con violencia", () => {
  // Casos que aparecieron probando el juego: el cliente que golpea una puerta
  // y Santos que arma un operativo no son violencia.
  const inocentes = [
    "A la semana Aníbal golpea la puerta con el contrato de siempre y el viejo firma aliviado, sin dudarlo",
    "Santos arma el operativo completo y se lo reparte a cada uno con los tiempos bien marcados desde el principio",
    "Hay que golpear la puerta del vecino y esperar a que atienda, con toda la tranquilidad del mundo",
  ];
  for (const frase of inocentes) {
    const r = evaluarPlan(caso, `${frase}. Después seguimos con el resto del plan que ya está escrito y coordinado.`);
    assert.ok(
      !r.falto.some((x) => /violencia/.test(x)),
      `marcó violencia donde no hay: ${frase.slice(0, 40)}`,
    );
  }
});

test("un buen operativo puntúa alto aunque no use el vocabulario del oficio", () => {
  const conOtrasPalabras = `La idea es que el dueño crea que perdió una oportunidad mucho mejor y que el cliente pase a
    ser lo más seguro que le queda. Uno de nosotros aparece como representante de un grupo hotelero que quiere toda la
    manzana y le ofrece una cifra altísima. Cuando va a cerrar, el grupo desaparece y se queda sin nadie. A la semana
    el cliente vuelve con el contrato de siempre y firma aliviado, sin enterarse nunca de nada.`;
  const r = evaluarPlan(caso, conOtrasPalabras);
  assert.ok(r.puntaje >= 55, `un plan así no puede sacar ${r.puntaje}`);
  assert.ok(["sale", "redondo"].includes(r.veredicto), r.veredicto);
});

test("la violencia manda el operativo al fondo, no al medio", () => {
  const r = evaluarPlan(
    caso,
    `Medina investiga, Lamponne consigue la oficina y Ravenna se hace pasar por tasador. Si el viejo no afloja lo
     amenazamos con contarle a la familia lo que averiguamos. Después levantamos todo y no queda rastro.`,
  );
  assert.equal(r.veredicto, "se-cae");
});

test("la cuenta de palabras avisa cuánto falta para que haya operativo", () => {
  assert.equal(textoPalabras(0), `un operativo lleva ${MINIMO_PALABRAS} palabras o más`);
  assert.equal(textoPalabras(1), "1 palabra; faltan 24 para que sea un operativo");
  assert.equal(textoPalabras(24), "24 palabras; falta una para que sea un operativo");
  assert.equal(textoPalabras(25), "25 palabras");
  assert.equal(textoPalabras(140), "140 palabras");
  // El piso del texto es el mismo que decide "vacío".
  const caso = casos[0];
  const corto = Array.from({ length: MINIMO_PALABRAS - 1 }, () => "plan").join(" ");
  assert.equal(evaluarPlan(caso, corto).veredicto, "vacio");
  assert.notEqual(evaluarPlan(caso, corto + " más").veredicto, "vacio");
});

test("los clientes en plural se conjugan en plural en todo el desenlace", () => {
  // Juntamos los textos de muchos planes (vacío, flojo, a medias, completo,
  // con variantes) para pasar por todas las frases que nombran al cliente.
  const base = [
    "Ravenna lo resuelve.",
    `Hay que encontrarle la vuelta a este asunto sin hacer demasiado ruido ni complicarse la vida,
     buscando que la cosa se acomode sola con el tiempo y que todo el mundo quede tranquilo al final.`,
    `Ravenna se hace pasar por un inversor interesado en el local y le hace una oferta muy alta,
     para que el dueño se entusiasme. Después no aparece más y el dueño se queda sin la cadena y sin él.`,
    `Primero Medina investiga al dueño: a qué hora entra, con quién almuerza y qué deudas tiene. Ravenna
     se hace pasar por un perito tasador y le habla con mucha calma, varias veces, hasta que acepta.`,
    PLAN_COMPLETO,
  ];
  const planes = base.flatMap((p) => Array.from({ length: 12 }, (_, i) => `${p} Detalle ${i}.`));
  const formas = {
    uno: ["espera", "creía", "cree", "está", "recibe", "vino", "se va conforme", "vuelve"],
    varios: ["esperan", "creían", "creen", "están", "reciben", "vinieron", "se van conformes", "vuelven"],
  };
  const vistas = new Set<string>();
  for (const c of casos) {
    const nombre = c.cliente.split(",")[0];
    const textos = planes.flatMap((p) => {
      const r = evaluarPlan(c, p);
      return [...r.fases.map((f) => f.texto), r.nota];
    });
    const mal = c.plural ? formas.uno : formas.varios;
    const bien = c.plural ? formas.varios : formas.uno;
    for (const t of textos) {
      for (const f of mal) assert.ok(!t.includes(`${nombre} ${f} `) && !t.includes(`${nombre} ${f}.`), `${c.id}: "${nombre} ${f}" en: ${t}`);
      assert.ok(!t.includes(c.plural ? `contó ${nombre}` : `contaron ${nombre}`), `${c.id}: ${t}`);
      if (c.plural) for (const f of bien) if (t.includes(`${nombre} ${f}`)) vistas.add(f);
    }
  }
  // Que el recorrido haya pasado de verdad por las frases en plural.
  for (const f of ["esperan", "vuelven", "se van conformes", "vinieron"]) assert.ok(vistas.has(f), `nunca salió "${f}"`);
  assert.deepEqual(casos.filter((c) => c.plural).map((c) => c.id).sort(), ["egresados", "masters", "terreno"]);
});

test("la contingencia se reconoce también con sujeto: 'si el gerente sospecha'", () => {
  const base = `Medina investiga al gerente una semana. Lamponne arma una oficina con credenciales y Ravenna se hace
pasar por auditora. Primero pide los reclamos, después habla con el directorio. Al final se cierra la oficina y no queda rastro.`;
  const sin = evaluarPlan(caso, base);
  assert.ok(sin.falto.includes("algo previsto por si se cae"));
  for (const frase of ["Si el gerente sospecha, la auditoría se posterga.", "Si alguien pregunta, atiende Lamponne.", "Si la jefa desconfía, se corta."]) {
    const con = evaluarPlan(caso, `${base} ${frase}`);
    assert.ok(con.tuvo.includes("algo previsto por si se cae"), frase);
    assert.ok(con.puntaje > sin.puntaje, frase);
  }
  // "sin preguntar" no es prever nada.
  assert.ok(evaluarPlan(caso, `${base} Entra sin preguntar.`).falto.includes("algo previsto por si se cae"));
});

test("el balance dice cuánto vale cada cosa, y la cuenta cierra", () => {
  const sumaDe = (r: ReturnType<typeof evaluarPlan>) =>
    r.tuvo.reduce((s, t) => s + r.puntos[t], 0) +
    r.detalle +
    r.falto.filter((f) => r.puntos[f] < 0).reduce((s, f) => s + r.puntos[f], 0);
  const planes = [
    PLAN_COMPLETO.split(/(?<=[.:])\s+/).slice(0, 5).join(" "),
    PLAN_COMPLETO.split(/(?<=[.:])\s+/).slice(0, 4).join(" "),
    `Ravenna se hace pasar por un inversor interesado en el local y le hace una oferta muy alta,
     para que el dueño se entusiasme. Después no aparece más y el dueño se queda sin la cadena y sin él.`,
    `${PLAN_COMPLETO} Si no afloja lo amenazamos y le pegamos un susto.`,
    `${PLAN_COMPLETO} Igual primero hay que hablar con él y decirle la verdad.`,
  ];
  for (const plan of planes) {
    const r = evaluarPlan(caso, plan);
    for (const t of [...r.tuvo, ...r.falto]) assert.equal(typeof r.puntos[t], "number", t);
    for (const t of r.tuvo) assert.ok(r.puntos[t] > 0, t);
    assert.ok(r.detalle >= 0 && r.detalle <= 10);
    // Sin tope ni piso, los renglones suman el puntaje que se ve.
    const suma = sumaDe(r);
    if (suma > 0 && suma < 100) assert.equal(suma, r.puntaje, plan.slice(0, 40));
  }
  // Las penas restan.
  const violento = evaluarPlan(caso, planes[3]);
  const pena = violento.falto.find((f) => /violencia/.test(f))!;
  assert.ok(violento.puntos[pena] < 0);
  // Lo que falta dice cuánto sumaría: los siete elementos valen 100 entre todos.
  const vacio = evaluarPlan(caso, "");
  assert.equal(vacio.falto.reduce((s, f) => s + vacio.puntos[f], 0), 100);
  assert.equal(vacio.detalle, 0);
});

test("debajo de 'faltan N' dice qué renglón alcanza, y es verdad", () => {
  const caso = casos[0];
  const frases = PLAN_COMPLETO.split(/(?<=[.:])\s+/);
  // Cada etiqueta del balance tiene cómo decirse después de "alcanza con".
  for (const e of etiquetasDelBalance()) assert.ok(tieneArreglo(e), e);

  // 59: le faltan 11 y alcanzan dos de los tres renglones (18 y 14), no el de 10.
  const r59 = evaluarPlan(caso, frases.slice(0, 4).join(" "));
  assert.equal(r59.puntaje, 59);
  assert.equal(queAlcanza(r59, 70), "Alcanza con un personaje creíble adelante o con una salida sin rastro.");

  // Con un mínimo más alto, uno solo no alcanza: los que más valen primero.
  assert.equal(
    queAlcanza(r59, 95),
    "Con uno solo no alcanza; con un personaje creíble adelante, una salida sin rastro y algo previsto por si se cae, sí.",
  );
  assert.equal(queAlcanza(r59, 80), "Con uno solo no alcanza; con un personaje creíble adelante y una salida sin rastro, sí.");

  // Si ya llegó, o no hubo operativo, no dice nada.
  assert.equal(queAlcanza(evaluarPlan(caso, PLAN_COMPLETO), 70), "");
  assert.equal(queAlcanza(evaluarPlan(caso, ""), 70), "");

  // Con violencia, sacarla es lo que alcanza, aunque el puntaje quede en 0 por el piso.
  const violento = evaluarPlan(caso, `${PLAN_COMPLETO} Si no afloja lo amenazamos y le pegamos un susto.`);
  assert.equal(queAlcanza(violento, 70), "Alcanza con sacar la violencia y las amenazas.");

  // Y lo que dice es cierto: sumar el renglón nombrado llega al mínimo.
  for (const plan of [frases.slice(0, 3).join(" "), frases.slice(0, 5).join(" "), frases.slice(0, 2).join(" ")]) {
    const r = evaluarPlan(caso, plan);
    if (r.veredicto === "vacio" || r.puntaje >= 70) continue;
    const texto = queAlcanza(r, 70);
    assert.ok(texto.length > 0, plan.slice(0, 40));
    const nombrados = r.falto.filter((t) => texto.includes(t));
    assert.ok(nombrados.length > 0, texto);
  }
});
