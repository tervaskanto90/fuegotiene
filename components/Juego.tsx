"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Recibido } from "@/components/Llevar";
import { compartir, textoCompartir, type Compartido } from "@/lib/compartir";
import { anotarMejor, cuentaCasos, enLetras, guardarMejores, leerMejores, siguienteCaso, textoCuenta, type Mejores } from "@/lib/mejores";
import { modeloDe } from "@/lib/modelos";
import { textoSigueAbierta, type EstadoPuerta } from "@/lib/puerta";
import { casos, contarPalabras, MAX_PLAN, queAlcanza, textoPalabras, type Resultado } from "@/lib/simulacro";

type Fase = "escribiendo" | "montando" | "resultado";

/** Lo que /api/simulacro agrega al resultado para contar cómo quedó la puerta. */
/** `previo` y `mejor`: el puntaje del pase antes y después de este intento. */
type Puerta = {
  minimo: number;
  puntaje: number;
  paso: boolean;
  recien: boolean;
  previo?: number | null;
  mejor?: number | null;
};
type Respuesta = Resultado & { puerta?: Puerta };

/** Adónde iba quien cayó en el juego desde un link (nombreDestino de lib/episodes.ts). */
type Destino = { href: string; boton: string; cual: string };

type Props = { puerta: EstadoPuerta; destino?: Destino | null };

/** Lo que dejó el último desenlace de un caso, para tenerlo a la vista al corregir. */
type Repaso = { puntaje: number; vacio: boolean; falto: string[]; alcanza: string };

/** Cuánto del caso tiene que verse después de tocar un chip: el título y el cliente. */
const ASOMA_CASO = 200;

const MIENTRAS = [
  "Medina sale a averiguar quién es el otro…",
  "Lamponne consigue el lugar y los papeles…",
  "Ravenna se prueba el personaje…",
  "Santos reparte el guion…",
  "Se ejecuta el operativo…",
];

const COLOR: Record<Resultado["veredicto"], string> = {
  redondo: "ok",
  sale: "ok",
  raspando: "medio",
  "se-cae": "mal",
  vacio: "mal",
};

export default function Juego({ puerta, destino = null }: Props) {
  const [casoId, setCasoId] = useState(casos[0].id);
  const [planes, setPlanes] = useState<Record<string, string>>({});
  const [fase, setFase] = useState<Fase>("escribiendo");
  const [resultado, setResultado] = useState<Respuesta | null>(null);
  // Arranca con lo que sabe el servidor y se actualiza sin recargar en cuanto
  // un operativo alcanza el puntaje.
  const [abierta, setAbierta] = useState(puerta.paso);
  // El link al expediente puede traer un ancla (#reparto-s01e03): el 307 la
  // conserva en /juego y se la devolvemos al destino. #lleva= es de Llevar.
  const [ancla, setAncla] = useState("");
  useEffect(() => {
    const h = window.location.hash;
    if (destino?.href === "/expediente" && /^#[a-z0-9-]+$/.test(h)) setAncla(h);
  }, [destino]);
  const irA = destino ? destino.href + ancla : "/";
  const [error, setError] = useState<string | null>(null);
  const [paso, setPaso] = useState(0);
  // El mejor puntaje de cada caso en este navegador. Se lee después de montar
  // para que el HTML del servidor y el primer render del cliente coincidan.
  const [mejores, setMejores] = useState<Mejores>({});
  // Al tocar "corregir el plan" el desenlace se va, y con él la lista de lo que
  // le faltó: se guarda por caso para mostrarla debajo del texto mientras se corrige.
  const [repasos, setRepasos] = useState<Record<string, Repaso>>({});
  // Si el navegador tiene la hoja de compartir del sistema el botón la abre;
  // si no, copia el texto. Se sabe recién en el cliente.
  const [puedeCompartir, setPuedeCompartir] = useState(false);
  const [compartido, setCompartido] = useState<Compartido | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const pestanas = useRef<(HTMLButtonElement | null)[]>([]);
  const carpeta = useRef<HTMLDivElement>(null);
  // Sólo después de tocar un chip: "otro caso" acomoda la lista por su cuenta.
  const tocoChip = useRef(false);
  const router = useRouter();

  const caso = casos.find((c) => c.id === casoId)!;
  // El cartel dice el mejor puntaje del pase, no el del último intento: quien
  // pasó con 100 y vuelve a jugar con 40 sigue habiendo pasado con 100.
  const puntajeLogrado = resultado?.puerta?.mejor ?? puerta.puntaje;
  const sigueAbierta =
    resultado?.puerta?.paso && !resultado.puerta.recien && resultado.veredicto !== "vacio"
      ? textoSigueAbierta(resultado.puntaje, resultado.puerta.previo ?? null, resultado.puerta.minimo)
      : null;
  const plan = planes[casoId] ?? "";
  const palabras = contarPalabras(plan);
  const cuenta = textoCuenta(
    cuentaCasos(
      casos.map((c) => c.id),
      mejores,
      puerta.minimo,
    ),
    puerta.minimo,
  );
  const repaso = repasos[casoId];

  useEffect(() => {
    setMejores(leerMejores());
    setPuedeCompartir(typeof navigator.share === "function");
  }, []);

  // Cada desenlace nuevo arranca sin el aviso del anterior.
  useEffect(() => {
    setCompartido(null);
  }, [resultado]);

  useEffect(() => {
    if (fase !== "montando") return;
    setPaso(0);
    const t = setInterval(() => setPaso((p) => (p + 1) % MIENTRAS.length), 1400);
    return () => clearInterval(t);
  }, [fase]);

  // El área crece con el plan en vez de scrollear por dentro: en el teléfono un
  // operativo de 150 palabras quedaba en una caja de diez renglones con su
  // propio scroll, y para releerlo había que arrastrar adentro sin pasarse a la
  // página. Diez renglones siguen siendo el piso (rows). Se mide con la altura
  // en "auto", y eso achica la página un instante: se repone el scroll para que
  // no salte. Sin JS queda la caja de siempre, con su scroll y su tirador.
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const ajustar = () => {
      const y = window.scrollY;
      el.style.overflowY = "hidden";
      el.style.resize = "none";
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
      if (window.scrollY !== y) window.scrollTo(window.scrollX, y);
    };
    ajustar();
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, [plan, casoId, fase]);

  // El área y el botón desaparecen al mandar el plan: sin esto el foco cae al
  // <body> y un lector de pantalla no se entera de que llegó el desenlace.
  useEffect(() => {
    if (fase === "resultado") titulo.current?.focus();
  }, [fase]);

  const poner = async () => {
    setFase("montando");
    setError(null);
    setResultado(null);
    try {
      const res = await fetch("/api/simulacro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ casoId, plan }),
      });
      if (res.status === 401) throw new Error("Tu sesión venció: entrá de nuevo y volvé a intentar.");
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? `El sitio respondió ${res.status}.`);
      const r = d as Respuesta;
      setResultado(r);
      // "Alcanza con …" sólo si la puerta seguía cerrada, igual que debajo del balance.
      const alcanza = r.puerta && !r.puerta.paso ? queAlcanza(r, r.puerta.minimo) : "";
      setRepasos((p) => ({
        ...p,
        [casoId]: { puntaje: r.puntaje, vacio: r.veredicto === "vacio", falto: r.falto, alcanza },
      }));
      if (r.veredicto !== "vacio") {
        // Se relee por si otra pestaña anotó algo mientras tanto.
        const antes = leerMejores();
        const despues = anotarMejor(antes, casoId, r.puntaje);
        if (despues !== antes) guardarMejores(despues);
        setMejores(despues);
      }
      if (r.puerta?.paso) {
        setAbierta(true);
        // La cabecera se arma en el servidor: sin esto el candado se queda
        // puesto hasta la próxima navegación, contradiciendo al cartel.
        if (r.puerta.recien) router.refresh();
      }
      setFase("resultado");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pude correr el simulacro.");
      setFase("escribiendo");
    }
  };

  // En el teléfono los dieciséis chips ocupan ocho renglones y el caso queda
  // debajo, fuera de la pantalla: tocar uno cambiaba algo que no se veía. Si
  // el caso no asoma, la página baja lo justo para que se vean su título y el
  // cliente, sin perder los chips de vista. En la compu no se mueve nada.
  useEffect(() => {
    if (!tocoChip.current || !carpeta.current) return;
    tocoChip.current = false;
    const caja = carpeta.current.getBoundingClientRect();
    const cabecera = document.querySelector(".cabecera")?.getBoundingClientRect().height ?? 0;
    const asoma = ASOMA_CASO;
    if (caja.top >= cabecera && caja.top + asoma <= window.innerHeight) return;
    // Lo justo, salvo que la ventana sea tan baja que eso lo deje bajo la cabecera.
    const arriba = caja.top - cabecera - 16;
    const corrimiento = caja.top < cabecera ? arriba : Math.min(caja.top - (window.innerHeight - asoma), arriba);
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: window.scrollY + corrimiento, behavior: quieto ? "auto" : "smooth" });
  }, [casoId]);

  const elegirCaso = (id: string) => {
    setCasoId(id);
    setFase("escribiendo");
    setResultado(null);
    setError(null);
  };

  // Los casos son pestañas: las flechas pasan de una a otra (dando la vuelta),
  // Inicio y Fin van a las puntas, y Tab sale de la lista en vez de recorrerla.
  const moverEntreCasos = (e: React.KeyboardEvent, i: number) => {
    const n = casos.length;
    const destino =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (i + 1) % n
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (i - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (destino === null) return;
    e.preventDefault();
    elegirCaso(casos[destino].id);
    pestanas.current[destino]?.focus();
  };

  return (
    <>
      <Recibido abierta={abierta} />
      <section className="intro">
        <h1 className="intro__titulo">el juego</h1>
        <p className="intro__texto">
          Ponete en el lugar de Santos: llega un cliente que ya probó por las buenas, escribís el operativo y se
          simula cómo sale. No hay respuesta correcta; hay planes que se sostienen y planes que&nbsp;se&nbsp;caen.
        </p>
      </section>

      <aside className={`puerta${abierta ? " puerta--abierta" : ""}`}>
        <span className="puerta__rotulo narrow">{abierta ? "la puerta, abierta" : "la puerta"}</span>
        {abierta ? (
          <p>
            {puntajeLogrado === null
              ? "Entrás sin jugar: tu código está en la lista corta."
              : `Pasaste con ${puntajeLogrado}.`}{" "}
            Los capítulos y el expediente están de este lado.{" "}
            {destino ? <a href={irA}>{destino.boton}</a> : <a href="/">ver los capítulos</a>}
          </p>
        ) : (
          <>
            <p>
              Los 24 capítulos y el expediente se abren con un operativo que saque <b className="num">{puerta.minimo}</b> sobre{" "}
              100 o más, en cualquiera de los {enLetras(casos.length)} casos. Sin contraseña ni registro, y con todos los intentos que quieras.
            </p>
            {destino && (
              <p className="puerta__destino">
                Venías al {destino.cual}: te espera del otro lado.
              </p>
            )}
          </>
        )}
      </aside>

      <div className="casos" role="tablist" aria-label="casos">
        {casos.map((c, i) => {
          const mejor = mejores[c.id];
          return (
            <button
              key={c.id}
              ref={(b) => {
                pestanas.current[i] = b;
              }}
              id={`caso-${c.id}`}
              type="button"
              role="tab"
              aria-selected={c.id === casoId}
              aria-controls="caso"
              tabIndex={c.id === casoId ? 0 : -1}
              onKeyDown={(e) => moverEntreCasos(e, i)}
              className={`caso-chip${c.id === casoId ? " caso-chip--activo" : ""}`}
              style={{ "--i": i } as React.CSSProperties}
              onClick={() => {
                tocoChip.current = c.id !== casoId;
                elegirCaso(c.id);
              }}
            >
              <span className="caso-chip__titulo">{c.titulo}</span>
              {mejor !== undefined && (
                <span className={`caso-chip__mejor num${mejor >= puerta.minimo ? " caso-chip__mejor--paso" : ""}`}>
                  <span className="solo-lector">, tu mejor puntaje: </span>
                  {mejor}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {cuenta && <p className="casos-cuenta">{cuenta}</p>}

      {/* div y no article: un article no puede ser tabpanel. */}
      <div className="carpeta" key={caso.id} ref={carpeta} id="caso" role="tabpanel" aria-labelledby={`caso-${caso.id}`}>
        <header className="carpeta__cabeza">
          <span className="carpeta__etiqueta narrow">encargo</span>
          <h2>{caso.titulo}</h2>
        </header>
        <dl className="carpeta__datos">
          <div>
            <dt>cliente</dt>
            <dd>{caso.cliente}</dd>
          </div>
          <div>
            <dt>el problema</dt>
            <dd>{caso.problema}</dd>
          </div>
          <div>
            <dt>lo que hay que conseguir</dt>
            <dd>{caso.objetivo}</dd>
          </div>
          <div>
            <dt>lo que complica</dt>
            <dd>
              <ul className="carpeta__limites">
                {caso.limites.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
      </div>

      {fase !== "resultado" && (
        <section className="plan">
          <label htmlFor="plan" className="plan__rotulo">
            tu operativo
          </label>
          <textarea
            id="plan"
            ref={area}
            className="plan__area"
            value={plan}
            maxLength={MAX_PLAN}
            disabled={fase === "montando"}
            placeholder="Quién averigua qué, por quién se hace pasar cada uno, qué hay que montar, en qué orden pasan las cosas y cómo se sale sin dejar rastro."
            onChange={(e) => setPlanes((p) => ({ ...p, [casoId]: e.target.value }))}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && fase === "escribiendo") poner();
            }}
            rows={10}
            aria-describedby="plan-cuenta"
          />
          {fase === "escribiendo" && repaso && repaso.falto.length > 0 && (
            <aside className="repaso" aria-label="lo que le faltó al plan la vez pasada">
              <p className="repaso__rotulo">
                {repaso.vacio ? (
                  "la vez pasada no hubo operativo; le faltó"
                ) : (
                  <>
                    la vez pasada sacó <span className="num">{repaso.puntaje}</span>; le faltó
                  </>
                )}
              </p>
              <ul className="repaso__lista">
                {repaso.falto.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {repaso.alcanza && <p className="repaso__alcanza">{repaso.alcanza}</p>}
            </aside>
          )}
          <div className="plan__pie">
            <span id="plan-cuenta" className="muted">
              {textoPalabras(palabras)}
            </span>
            <span className="muted plan__atajo">
              con <kbd>ctrl</kbd> + <kbd>enter</kbd> también arranca
            </span>
            <span className="espacio" />
            <button className="boton boton--acento" type="button" onClick={poner} disabled={fase === "montando"}>
              {fase === "montando" ? "montando el operativo…" : "poner en marcha el operativo"}
            </button>
          </div>
          {error && <div className="aviso">{error}</div>}
        </section>
      )}

      {fase === "montando" && (
        <p className="montando" aria-live="polite">
          <span className="montando__punto" aria-hidden="true" />
          {MIENTRAS[paso]}
        </p>
      )}

      {fase === "resultado" && resultado && (
        <section className="desenlace" aria-live="polite">
          <header className={`desenlace__cabeza desenlace__cabeza--${COLOR[resultado.veredicto]}`}>
            <h2 ref={titulo} tabIndex={-1}>
              {resultado.titulo}
            </h2>
            {resultado.veredicto !== "vacio" && (
              <div className="desenlace__puntaje">
                <span className="num">{resultado.puntaje}</span>
                <span className="muted">/100</span>
                {/* La marca dice dónde está la puerta: de un vistazo se ve si llegó y cuánto
                    faltó, sin bajar hasta el balance. */}
                <span className="desenlace__barra" aria-hidden="true">
                  <span className="desenlace__lleno" style={{ width: `${resultado.puntaje}%` }} />
                  <span
                    className="desenlace__marca"
                    style={{ left: `${resultado.puerta?.minimo ?? puerta.minimo}%` }}
                  >
                    <span className="num">{resultado.puerta?.minimo ?? puerta.minimo}</span>
                  </span>
                </span>
              </div>
            )}
          </header>

          <ol className="desenlace__fases">
            {resultado.fases.map((f, i) => (
              <li key={i} style={{ "--i": i } as React.CSSProperties}>
                <h3>{f.titulo}</h3>
                <p>{f.texto}</p>
              </li>
            ))}
          </ol>

          <p className="desenlace__nota" style={{ "--i": resultado.fases.length } as React.CSSProperties}>
            {resultado.nota}
          </p>

          {(resultado.tuvo.length > 0 || resultado.falto.length > 0) && (
            <div className="balance" style={{ "--i": resultado.fases.length + 1 } as React.CSSProperties}>
              {resultado.tuvo.length > 0 && (
                <div>
                  <h4 className="mint">el plan tuvo</h4>
                  <ul>
                    {resultado.tuvo.map((t) => (
                      <li key={t}>
                        {t}{" "}
                        <Puntos valor={resultado.puntos?.[t]} />
                      </li>
                    ))}
                    {/* El largo suma hasta 10; si ya están los siete elementos,
                        el puntaje topea en 100 y nombrarlo no explica nada. */}
                    {resultado.detalle > 0 && resultado.falto.length > 0 && (
                      <li>
                        el detalle del plan{" "}
                        <Puntos valor={resultado.detalle} />
                      </li>
                    )}
                  </ul>
                </div>
              )}
              {resultado.falto.length > 0 && (
                <div>
                  <h4>le faltó</h4>
                  <ul>
                    {resultado.falto.map((t) => (
                      <li key={t}>
                        {t}{" "}
                        <Puntos valor={resultado.puntos?.[t]} falta />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {resultado.puerta?.recien && (
            <div className="abrio" style={{ "--i": resultado.fases.length + 2 } as React.CSSProperties}>
              <p>
                <b>Se abrió la puerta.</b> Hacían falta {resultado.puerta.minimo} y el operativo sacó{" "}
                <span className="num">{resultado.puerta.puntaje}</span>. Los capítulos y el expediente ya están.
              </p>
              {/* <a> y no <Link>: el router ya se había prefetcheado /
                  sin pase y serviría ese rebote de su cache. Además una carga
                  entera refresca la cabecera y le saca el candado. */}
              <div className="abrio__botones">
                <a className="boton boton--acento" href={irA}>
                  {destino ? destino.boton : "ver los capítulos"}
                </a>
                {destino && (
                  <a className="boton" href="/">
                    ver los capítulos
                  </a>
                )}
              </div>
            </div>
          )}

          {resultado.puerta && !resultado.puerta.paso && resultado.veredicto !== "vacio" && (
            <p className="falta" style={{ "--i": resultado.fases.length + 2 } as React.CSSProperties}>
              Para abrir la puerta faltan{" "}
              <span className="num">{resultado.puerta.minimo - resultado.puerta.puntaje}</span>.{" "}
              {queAlcanza(resultado, resultado.puerta.minimo) || "Corregí el plan o probá con otro caso."}
            </p>
          )}

          {sigueAbierta && (
            <p className="sigue-abierta muted" style={{ "--i": resultado.fases.length + 2 } as React.CSSProperties}>
              {sigueAbierta}
            </p>
          )}

          {/* Otro operativo posible para este caso, sólo para quien ya lo pasó:
              a esa altura la puerta está abierta y no regala nada. Cerrado
              de entrada, para que no tape el desenlace propio. */}
          {resultado.veredicto !== "vacio" &&
            resultado.puntaje >= (resultado.puerta?.minimo ?? puerta.minimo) &&
            modeloDe(caso.id).length > 0 && (
              <details
                key={`${caso.id}:${resultado.puntaje}`}
                className="modelo"
                style={{ "--i": resultado.fases.length + 3 } as React.CSSProperties}
              >
                <summary>ver cómo lo armaría Santos</summary>
                <div className="modelo__cuerpo">
                  <p className="modelo__aviso muted">
                    Otro operativo posible para este mismo caso. No es la respuesta: el tuyo ya salió.
                  </p>
                  {modeloDe(caso.id).map((parrafo, i) => (
                    <p key={i}>{parrafo}</p>
                  ))}
                </div>
              </details>
            )}

          <div className="desenlace__pie" style={{ "--i": resultado.fases.length + 3 } as React.CSSProperties}>
            <button
              className="boton"
              type="button"
              onClick={() => {
                setFase("escribiendo");
                setTimeout(() => area.current?.focus(), 60);
              }}
            >
              corregir el plan
            </button>
            <button
              className="boton"
              type="button"
              onClick={() => {
                // Al siguiente que todavía no pasaste en este navegador; el foco
                // va a su pestaña, porque este botón desaparece con el desenlace.
                // La lista se acomoda debajo de la cabecera fija: el scroll
                // propio del foco la dejaba tapada en la compu.
                const ids = casos.map((c) => c.id);
                const destino = siguienteCaso(ids, casoId, mejores, puerta.minimo);
                elegirCaso(destino);
                setTimeout(() => {
                  const chip = pestanas.current[ids.indexOf(destino)];
                  if (!chip) return;
                  chip.focus({ preventScroll: true });
                  const lista = chip.closest(".casos") ?? chip;
                  const cabecera = document.querySelector(".cabecera")?.getBoundingClientRect().height ?? 0;
                  window.scrollTo({ top: lista.getBoundingClientRect().top + window.scrollY - cabecera - 16 });
                }, 60);
              }}
            >
              otro caso
            </button>
            {resultado.veredicto !== "vacio" && (
              <button
                className="boton"
                type="button"
                onClick={async () => {
                  setCompartido(null);
                  const r = await compartir({
                    titulo: "fuego tiene?",
                    texto: textoCompartir(caso.titulo, resultado.puntaje, puerta.minimo),
                    url: `${window.location.origin}/juego`,
                  });
                  setCompartido(r);
                }}
              >
                {puedeCompartir ? "compartir el resultado" : "copiar el resultado"}
              </button>
            )}
            <span className="espacio" />
            <span className="muted narrow">simulador local</span>
          </div>
          {/* Siempre en la página, para que el lector de pantalla anuncie el cambio. */}
          <p className="compartido muted" role="status">
            {compartido === "copiado" && "Copiado: el caso, el puntaje y la dirección. Pegalo donde quieras; el plan no va."}
            {compartido === "fallo" &&
              "No se pudo copiar: el navegador no dejó usar el portapapeles. Mandá la dirección del sitio y contá cuánto sacaste."}
          </p>
        </section>
      )}
    </>
  );
}

/**
 * Lo que vale cada renglón del balance: "+16" si el plan lo tuvo, "vale 16"
 * si le faltó (lo que sumaría) y "−60" si es una pena. Sin dato, nada.
 */
function Puntos({ valor, falta = false }: { valor?: number; falta?: boolean }) {
  if (valor === undefined || valor === 0) return null;
  const texto = valor < 0 ? `−${-valor}` : falta ? `vale ${valor}` : `+${valor}`;
  return (
    <span
      className={`balance__puntos num${valor < 0 ? " balance__puntos--pena" : falta ? "" : " balance__puntos--suma"}`}
    >
      {texto}
    </span>
  );
}
