import { codigo, episodios } from "@/lib/episodes";
import Link from "next/link";
import AbrirAncla from "@/components/AbrirAncla";
import BuscarReparto from "@/components/BuscarReparto";
import DondeAparece from "@/components/DondeAparece";
import { recurrentes, repartoDe, totalDeNombres } from "@/lib/reparto";

/**
 * La parte de biblioteca del expediente: quién actuó en cada capítulo y, sobre
 * todo, quiénes vuelven. Es todo `<details>` nativo — sin JavaScript, cada
 * capítulo y cada cara se abren solos y la página no pesa nada. Cada cara
 * abierta dice en qué capítulos aparece, con enlace a cada uno.
 */
export default function Reparto() {
  const vuelven = recurrentes(3);
  const total = totalDeNombres();

  return (
    <>
      <section className="seccion seccion--ancla" id="caras">
        <h2 className="seccion__titulo seccion__titulo--linea">
          las caras que vuelven
          <span className="num">{vuelven.length} en tres o más</span>
        </h2>
        <p className="seccion__bajada">
          Los Simuladores no repartía invitados sueltos: armaba un barrio. El cliente de un capítulo reaparece dos
          después recomendándole el grupo a otro, y así la serie encadena los veinticuatro. Los cuatro que más
          vuelven no son casualidad: terminaron formando la Brigada B, el equipo paralelo de la segunda temporada, y
          tres de ellos habían empezado siendo clientes en los capítulos 2, 3 y 4. Tocá un nombre para ver en
          qué capítulos aparece.
        </p>
        <ul className="caras">
          {vuelven.map((r) => (
            <li key={r.actor}>
              <details className="caras__cara">
                <summary>
                  <span className="caras__n narrow">{r.capitulos}</span>
                  <span className="caras__actor">{r.actor}</span>
                  {r.personaje && <span className="caras__personaje">{r.personaje}</span>}
                </summary>
                <DondeAparece ids={r.ids} />
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section className="seccion seccion--ancla" id="reparto">
        <h2 className="seccion__titulo seccion__titulo--linea">
          quién actuó en cada capítulo
          <span className="num">{total} nombres</span>
        </h2>
        <p className="seccion__bajada">
          Tocá un capítulo para abrirlo. Primero van los que tienen papel con nombre y después el resto del reparto,
          que en esta serie es larguísimo: hay capítulos con más de veinte personas en pantalla. Si buscás a
          alguien en particular, escribilo acá.
        </p>
        <BuscarReparto />
        <div className="reparto">
          {episodios.map((e) => {
            const r = repartoDe(e.id);
            const cuantos = r.invitados.length + r.tambien.length;
            return (
              <details className="reparto__cap" key={e.id} id={`reparto-${e.id}`}>
                <summary>
                  <span className="reparto__codigo narrow">{codigo(e)}</span>
                  <span className="reparto__titulo">{e.titulo}</span>
                  <span className="reparto__cuantos narrow">{cuantos}</span>
                </summary>
                <div className="reparto__cuerpo">
                  {r.invitados.length > 0 && (
                    <ul className="reparto__lista">
                      {r.invitados.map((i) => (
                        <li key={i.actor}>
                          <b>{i.actor}</b>
                          {i.personaje && <span className="muted"> como {i.personaje}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                  {r.tambien.length > 0 && (
                    <p className="reparto__tambien">
                      <span className="reparto__rotulo narrow">también</span> {r.tambien.join(" · ")}
                    </p>
                  )}
                  <p className="reparto__ver">
                    <Link className="boton" href={`/ver/${e.id}`}>
                      ver el {codigo(e)}
                    </Link>
                  </p>
                </div>
              </details>
            );
          })}
        </div>
        <AbrirAncla />
        <p className="reparto__fuente muted">
          Los nombres salen de la lista de episodios de Wikipedia en español. Son datos, no texto: acá no hay
          sinopsis copiadas.
        </p>
      </section>
    </>
  );
}
