"use client";

import Link from "next/link";
import Arte from "@/components/Arte";
import { Llevar, Recibido } from "@/components/Llevar";
import Tarjeta from "@/components/Tarjeta";
import { codigo, cuentaTemporada, duracionTexto, enumerar, fechaCorta, horasTexto, quedaTexto, tiempoTexto, type Episodio } from "@/lib/episodes";
import type { Marcas } from "@/lib/marcas";
// Sólo el tipo: el reparto entero no viaja al navegador (lo arma app/page.tsx).
import type { ConQuien } from "@/lib/reparto";
import {
  aMedias,
  cuantoFalta,
  filtroVigente,
  guardarFiltro,
  leerFiltro,
  sinVer,
  ultimoEmpezado,
  unoCualquiera,
  useProgreso,
  type Filtro,
  type Previos,
  type Progreso,
} from "@/lib/progress";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Props = { episodios: Episodio[]; elenco?: Record<string, ConQuien> };

/** Cuántos a medias se muestran además del destacado: una fila, no otra grilla. */
const MAX_TAMBIEN = 4;

export default function Biblioteca({ episodios, elenco = {} }: Props) {
  const { mapa, listo, marcar, reponer, marcarVarios, reponerVarios } = useProgreso();
  const router = useRouter();
  // El último que se marcó como visto desde el destacado, con cómo estaba
  // antes: alcanza para deshacerlo sin perder la posición.
  const [marcado, setMarcado] = useState<{ ep: Episodio; previo: Progreso | undefined } | null>(null);
  const deshacerRef = useRef<HTMLButtonElement>(null);
  const foco = useRef(false);

  // Al marcar, el botón que se tocó desaparece con el destacado viejo: el
  // foco pasa a "deshacer" para que el teclado no caiga al principio.
  useEffect(() => {
    if (marcado && foco.current) deshacerRef.current?.focus();
    foco.current = false;
  }, [marcado]);

  // Una temporada entera marcada de una vez, para quien ya la vio en otro
  // lado: el destacado marca de a uno y eran trece toques. Guarda cómo estaba
  // cada capítulo para que "deshacer" no pierda ninguna posición.
  const [temporadaMarcada, setTemporadaMarcada] = useState<{
    temporada: number;
    cuantos: number;
    previos: Previos;
  } | null>(null);
  const deshacerTemporadaRef = useRef<HTMLButtonElement>(null);
  const marcarTemporadaRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  // Adónde va el foco después: a "deshacer" al marcar, y de vuelta al botón
  // de marcar al deshacer (los dos desaparecen al tocarlos).
  const focoTemporada = useRef<"deshacer" | number | null>(null);
  useEffect(() => {
    const f = focoTemporada.current;
    focoTemporada.current = null;
    if (f === "deshacer") deshacerTemporadaRef.current?.focus();
    else if (typeof f === "number") marcarTemporadaRefs.current.get(f)?.focus();
  }, [temporadaMarcada]);
  // Todos o sólo los que faltan: se lee después de montar, como el progreso,
  // para que el HTML del servidor y el primer render coincidan.
  const [filtroGuardado, setFiltroGuardado] = useState<Filtro>("todos");
  useEffect(() => setFiltroGuardado(leerFiltro()), []);
  const [marcas, setMarcas] = useState<Marcas>({});
  const [marcasListas, setMarcasListas] = useState(false);

  // Anotaciones (versión de cada portada): una sola consulta, después de
  // montar. Las imágenes se piden recién con esto resuelto, para que la URL
  // no cambie a mitad de carga.
  useEffect(() => {
    let vivo = true;
    fetch("/api/marcas", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : {}))
      .then((m) => {
        if (vivo && m && typeof m === "object") setMarcas(m as Marcas);
      })
      .catch(() => {})
      .finally(() => {
        if (vivo) setMarcasListas(true);
      });
    return () => {
      vivo = false;
    };
  }, []);

  const fotoDe = (id: string) => (marcasListas ? `/api/arte/${id}${marcas[id]?.arte ? `?v=${marcas[id].arte}` : ""}` : undefined);

  const temporadas = new Map<number, Episodio[]>();
  for (const e of episodios) {
    if (!temporadas.has(e.temporada)) temporadas.set(e.temporada, []);
    temporadas.get(e.temporada)!.push(e);
  }

  // Destacado: lo último que quedó a medias; si no hay, el primero sin ver.
  let destacado: { ep: Episodio; desde: number | null; duracion: number } | null = null;
  if (listo) {
    const ultimo = ultimoEmpezado(mapa);
    const ep = ultimo ? episodios.find((e) => e.id === ultimo.id) : undefined;
    if (ultimo && ep) {
      destacado = { ep, desde: ultimo.p.t, duracion: ep.duracion || ultimo.p.d };
    } else {
      const primero = episodios.find((e) => !mapa[e.id]?.visto);
      if (primero) destacado = { ep: primero, desde: null, duracion: primero.duracion || mapa[primero.id]?.d || 0 };
    }
  }

  const vistos = episodios.filter((e) => mapa[e.id]?.visto).length;
  const faltan = new Set(listo ? sinVer(episodios.map((e) => e.id), mapa) : episodios.map((e) => e.id));
  // Lo que cuenta como visto para el filtro es lo mismo que cuenta sinVer
  // (el 92 % también): así el número del botón y la grilla nunca discuten.
  const vistosFiltro = episodios.length - faltan.size;
  const filtro = listo ? filtroVigente(filtroGuardado, vistosFiltro, episodios.length) : "todos";
  // Cuánto falta para terminar la serie en este navegador: quien ya vio una
  // parte quiere saber si es un fin de semana o un mes. Las duraciones salen
  // de episodes.json, así que es un número de verdad desde la primera visita.
  const resto = listo ? horasTexto(cuantoFalta(episodios, mapa) ?? 0) : "";
  const elegirFiltro = (f: Filtro) => {
    setFiltroGuardado(f);
    guardarFiltro(f);
  };

  // Los otros capítulos que quedaron a medias, además del destacado: el
  // destacado dice sólo el último, y quien dejó dos o tres empezados no los
  // tenía que buscar en la grilla.
  const otrosAMedias = listo
    ? aMedias(mapa)
        .map(({ id }) => episodios.find((e) => e.id === id))
        .filter((e): e is Episodio => !!e && e.id !== destacado?.ep.id)
    : [];
  const tambien = otrosAMedias.slice(0, MAX_TAMBIEN);

  return (
    <>
      <Recibido abierta />
      <section className="seccion" style={{ marginTop: 0 }} aria-live="polite">
        {destacado ? (
          <div className="destacado">
            {/* La imagen lleva al mismo lugar que el botón principal: se toca con
                el mouse o el dedo, pero no es otra parada de Tab ni otro enlace
                para el lector de pantalla (el botón ya dice qué hace). */}
            <Link
              href={`/ver/${destacado.ep.id}${destacado.desde !== null ? "?seguir=1" : ""}`}
              tabIndex={-1}
              aria-hidden
            >
              <Arte
                ep={destacado.ep}
                grande
                foto={fotoDe(destacado.ep.id)}
              />
            </Link>
            <div className="destacado__info">
              <span className="muted">
                {destacado.desde !== null ? "quedó a medias" : vistos > 0 ? "el que sigue" : "para empezar"}
              </span>
              <h1 className="destacado__titulo">
                <span className="num muted" style={{ fontWeight: 400, marginRight: 10 }}>
                  {codigo(destacado.ep)}
                </span>
                {destacado.ep.titulo}
              </h1>
              {(() => {
                // Cuánto dura, o cuánto le queda si quedó a medias.
                const meta = [
                  destacado.ep.emision ? `emitido el ${fechaCorta(destacado.ep.emision)}` : "",
                  destacado.desde !== null
                    ? quedaTexto(destacado.desde, destacado.duracion)
                    : duracionTexto(destacado.duracion),
                ]
                  .filter(Boolean)
                  .join(" · ");
                return meta && <span className="muted">{meta}</span>;
              })()}
              {(() => {
                // La sinopsis está vacía a propósito: lo que sí se puede decir
                // del capítulo es quién actúa. El enlace abre ese capítulo en
                // el reparto del expediente.
                const con = elenco[destacado.ep.id];
                if (!con || con.nombres.length === 0) return null;
                return (
                  <p className="destacado__con muted">
                    con {enumerar(con.nombres)}
                    {con.total > con.nombres.length && (
                      <>
                        {" · "}
                        <Link href={`/expediente#reparto-${destacado.ep.id}`}>los {con.total} del reparto</Link>
                      </>
                    )}
                  </p>
                );
              })()}
              <div
                className={`destacado__acciones${destacado.desde !== null ? " destacado__acciones--tres" : ""}`}
              >
                <Link
                  className="boton boton--acento"
                  href={`/ver/${destacado.ep.id}${destacado.desde !== null ? "?seguir=1" : ""}`}
                >
                  {destacado.desde !== null ? `seguir desde ${tiempoTexto(destacado.desde)}` : "ver el capítulo"}
                </Link>
                {destacado.desde !== null && (
                  <Link className="boton" href={`/ver/${destacado.ep.id}?desde=0`}>
                    empezar de nuevo
                  </Link>
                )}
                {/* Para el que quedó a medias a propósito o el que ya se vio en
                    otro lado: si no, el destacado queda trabado ahí. */}
                <button
                  type="button"
                  className="boton"
                  onClick={() => {
                    const ep = destacado!.ep;
                    foco.current = true;
                    setTemporadaMarcada(null);
                    setMarcado({ ep, previo: mapa[ep.id] });
                    marcar(ep.id);
                  }}
                >
                  marcar como visto
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="destacado destacado--vacio" aria-hidden={!listo || undefined}>
            {listo ? (
              <>
                <h1 className="destacado__frase">Ya viste los 24. Elegí cualquiera para volver a verlo, o dejá que salga uno.</h1>
                <button
                  type="button"
                  className="boton boton--acento"
                  onClick={() => {
                    const id = unoCualquiera(episodios.map((e) => e.id));
                    if (id) router.push(`/ver/${id}`);
                  }}
                >
                  ver uno cualquiera
                </button>
              </>
            ) : (
              " "
            )}
          </div>
        )}
        {marcado && (
          <p className="aviso-visto muted">
            <span>
              Anotaste el <span className="num">{codigo(marcado.ep)}</span> como visto.
            </span>
            <button
              type="button"
              ref={deshacerRef}
              className="boton boton--chico"
              onClick={() => {
                reponer(marcado.ep.id, marcado.previo);
                setMarcado(null);
              }}
            >
              deshacer
            </button>
          </p>
        )}
      </section>

      {tambien.length > 0 && (
        <section className="seccion" aria-labelledby="tambien-titulo">
          <h2 className="seccion__titulo seccion__titulo--linea" id="tambien-titulo">
            {tambien.length === 1 ? "también quedó a medias" : "también quedaron a medias"}
            <span className="num">
              {otrosAMedias.length > tambien.length
                ? `${tambien.length} de ${otrosAMedias.length}`
                : tambien.length}
            </span>
          </h2>
          <div className="grilla">
            {tambien.map((ep, i) => (
              <Tarjeta key={ep.id} ep={ep} progreso={mapa[ep.id]} indice={i} foto={fotoDe(ep.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Quien ya vio una parte busca lo que le falta entre tarjetas vistas:
          el filtro esconde las vistas. Sólo aparece si hay algo de cada lado. */}
      {listo && vistosFiltro > 0 && faltan.size > 0 && (
        <div className="filtro" role="group" aria-label="qué capítulos mostrar">
          <button
            type="button"
            className={`filtro__opcion${filtro === "todos" ? " filtro__opcion--activa" : ""}`}
            aria-pressed={filtro === "todos"}
            onClick={() => elegirFiltro("todos")}
          >
            todos <span className="num filtro__cuenta">{episodios.length}</span>
          </button>
          <button
            type="button"
            className={`filtro__opcion${filtro === "faltan" ? " filtro__opcion--activa" : ""}`}
            aria-pressed={filtro === "faltan"}
            onClick={() => elegirFiltro("faltan")}
          >
            {faltan.size === 1 ? "el que me falta" : "los que me faltan"}{" "}
            <span className="num filtro__cuenta">{faltan.size}</span>
          </button>
          {resto && <p className="filtro__resto">te quedan {resto} de serie</p>}
        </div>
      )}

      {[...temporadas.entries()].map(([temporada, todosDeLaTemporada], n, todas) => {
        const lista =
          filtro === "faltan" ? todosDeLaTemporada.filter((e) => faltan.has(e.id)) : todosDeLaTemporada;
        const faltanAca = todosDeLaTemporada.filter((e) => faltan.has(e.id)).length;
        const marcadaAca = temporadaMarcada?.temporada === temporada ? temporadaMarcada : null;
        return (
        <section className="seccion seccion--temporada" id={`temporada-${temporada}`} key={temporada}>
          <div className="seccion__cabeza">
            <h2 className="seccion__titulo seccion__titulo--linea">
              temporada {temporada}
              <span className="num">
                {listo
                  ? cuentaTemporada(
                      todosDeLaTemporada.length,
                      faltanAca,
                      filtro === "faltan" ? cuantoFalta(todosDeLaTemporada, mapa) : null,
                      filtro,
                    )
                  : `${todosDeLaTemporada.length} capítulos`}
              </span>
            </h2>
            {/* En el teléfono la temporada 2 queda a casi 2000 px de scroll,
                debajo de trece tarjetas: desde la cabeza de la temporada 1 se
                salta. Es un ancla común, sin JS; el scroll-margin del CSS la
                deja debajo de la cabecera fija. */}
            {n < todas.length - 1 && lista.length > 0 && (
              <a className="seccion__salto" href={`#temporada-${todas[n + 1][0]}`}>
                ir a la temporada {todas[n + 1][0]}
              </a>
            )}
          </div>
          {lista.length > 0 ? (
            <div className="grilla">
              {lista.map((ep, i) => (
                <Tarjeta key={ep.id} ep={ep} progreso={mapa[ep.id]} indice={i} foto={fotoDe(ep.id)} />
              ))}
            </div>
          ) : (
            <p className="muted filtro__completa">
              De esta temporada ya viste los {todosDeLaTemporada.length}.
            </p>
          )}
          {/* Quien ya vio una temporada en otro lado la anota de una vez.
              Va al pie, después de las tarjetas: no compite con verlas. */}
          {listo && (
            <div className="temporada__pie" aria-live="polite">
              {marcadaAca ? (
                <p className="aviso-visto muted">
                  <span>
                    {marcadaAca.cuantos === 1
                      ? `Anotaste uno de la temporada ${temporada} como visto.`
                      : `Anotaste ${marcadaAca.cuantos} de la temporada ${temporada} como vistos.`}
                  </span>
                  <button
                    type="button"
                    ref={deshacerTemporadaRef}
                    className="boton boton--chico"
                    onClick={() => {
                      reponerVarios(marcadaAca.previos);
                      focoTemporada.current = temporada;
                      setTemporadaMarcada(null);
                    }}
                  >
                    deshacer
                  </button>
                </p>
              ) : (
                faltanAca > 0 && (
                  <p className="aviso-visto muted">
                    <span>¿Esta temporada ya la viste en otro lado?</span>
                    <button
                      type="button"
                      ref={(b) => {
                        if (b) marcarTemporadaRefs.current.set(temporada, b);
                        else marcarTemporadaRefs.current.delete(temporada);
                      }}
                      className="boton boton--chico"
                      onClick={() => {
                        const previos = marcarVarios(todosDeLaTemporada);
                        const cuantos = Object.keys(previos).length;
                        if (cuantos === 0) return;
                        focoTemporada.current = "deshacer";
                        setMarcado(null);
                        setTemporadaMarcada({ temporada, cuantos, previos });
                      }}
                    >
                      {faltanAca === todosDeLaTemporada.length
                        ? `marcar los ${faltanAca} como vistos`
                        : faltanAca === 1
                          ? "marcar el que falta como visto"
                          : `marcar los ${faltanAca} que faltan como vistos`}
                    </button>
                  </p>
                )
              )}
            </div>
          )}
        </section>
        );
      })}

      {/* El progreso vive en este navegador: un link lo lleva a otro. */}
      {listo && <Llevar mapa={mapa} />}
    </>
  );
}
