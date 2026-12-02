import type { Metadata } from "next";
import Cabecera from "@/components/Cabecera";
import Fichas from "@/components/Expediente";
import Reparto from "@/components/Reparto";
import Revelar from "@/components/Revelar";
import { laSerie, metodo, szifron } from "@/lib/serie";

export const metadata: Metadata = { title: "el expediente" };

// Los id viven en cada <section> (las dos del reparto, en Reparto.tsx).
const SECCIONES = [
  { id: "equipo", nombre: "el equipo" },
  { id: "metodo", nombre: "el método" },
  { id: "caras", nombre: "las caras que vuelven" },
  { id: "reparto", nombre: "el reparto" },
  { id: "szifron", nombre: "quién la hizo" },
];

export default function PaginaExpediente() {
  return (
    <div className="contenedor">
      <Cabecera activa="expediente" />
      <main>
        <section className="intro">
          <h1 className="intro__titulo">el expediente</h1>
          {laSerie.texto.map((p, i) => (
            <p key={i} className="intro__texto">
              {p}
            </p>
          ))}
          <dl className="tira">
            {laSerie.datos.map((d) => (
              <div key={d.clave}>
                <dt>{d.clave}</dt>
                <dd className="narrow">{d.valor}</dd>
              </div>
            ))}
          </dl>
          {/* La página mide casi 7000 px en un teléfono: el reparto queda a
              más de 4000 de la cabeza. Anclas comunes, sin JS, como "ir a la
              temporada 2" de la portada. */}
          <nav className="indice" aria-label="en esta página">
            <span className="indice__rotulo">saltar a</span>
            <ul className="indice__lista">
              {SECCIONES.map((s) => (
                <li key={s.id}>
                  <a className="indice__enlace" href={`#${s.id}`}>
                    {s.nombre}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </section>

        <Revelar>
          <section className="seccion seccion--ancla" id="equipo">
            <h2 className="seccion__titulo seccion__titulo--linea">
              el equipo
              <span className="num">4 legajos</span>
            </h2>
            <Fichas />
          </section>
        </Revelar>

        <Revelar>
          <section className="seccion seccion--ancla" id="metodo">
            <h2 className="seccion__titulo seccion__titulo--linea">
              el método
              <span className="num">cómo es un operativo</span>
            </h2>
            <ol className="metodo">
              {metodo.map((m) => (
                <li key={m.numero}>
                  <span className="metodo__num narrow">{m.numero}</span>
                  <div>
                    <h3>{m.titulo}</h3>
                    <p>{m.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </Revelar>

        <Revelar>
          <Reparto />
        </Revelar>

        <Revelar>
          <section className="seccion seccion--ancla" id="szifron">
            <h2 className="seccion__titulo seccion__titulo--linea">
              quién la hizo
              <span className="num">{szifron.nombre}</span>
            </h2>
            <div className="szifron">
              <div className="szifron__texto">
                {szifron.texto.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                <dl className="tira">
                  {szifron.datos.map((d) => (
                    <div key={d.clave}>
                      <dt>{d.clave}</dt>
                      <dd className="narrow">{d.valor}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <ol className="hitos">
                {szifron.hitos.map((h) => (
                  <li key={h.anio}>
                    <span className="hitos__anio narrow">{h.anio}</span>
                    <span>{h.que}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </Revelar>
      </main>
    </div>
  );
}
