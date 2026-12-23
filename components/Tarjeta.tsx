import { Fragment } from "react";
import Link from "next/link";
import Arte from "@/components/Arte";
import { codigo, metaTarjeta, vistoElTexto, type Episodio } from "@/lib/episodes";
import type { Progreso } from "@/lib/progress";

type Props = { ep: Episodio; progreso?: Progreso; indice?: number; foto?: string };

export default function Tarjeta({ ep, progreso, indice = 0, foto }: Props) {
  const duracion = ep.duracion || progreso?.d || 0;
  const porcentaje =
    progreso && !progreso.visto && duracion > 0 ? Math.min(100, Math.round((progreso.t / duracion) * 100)) : 0;
  const vistoEl = progreso?.visto ? vistoElTexto(progreso.en) : "";
  const meta = metaTarjeta(ep.emision, duracion, porcentaje > 0 && progreso ? progreso.t : 0);

  return (
    <Link href={`/ver/${ep.id}`} className="tarjeta" style={{ "--i": indice } as React.CSSProperties}>
      <Arte ep={ep} foto={foto}>
        <span className="tarjeta__ver" aria-hidden="true">
          {progreso && !progreso.visto && porcentaje > 0 ? "seguir" : "ver"}
        </span>
        {progreso?.visto && <span className="visto">visto</span>}
        {porcentaje > 0 && (
          <span className="barra" aria-hidden="true">
            <span className="barra__lleno" style={{ width: `${porcentaje}%` }} />
          </span>
        )}
      </Arte>
      <div className="tarjeta__cuerpo">
        <div className="tarjeta__linea">
          <span className="num">{codigo(ep)}</span>
          {porcentaje > 0 && <span className="mint num">{porcentaje}%</span>}
          {vistoEl && <span className="mint tarjeta__visto">{vistoEl}</span>}
        </div>
        <div className="tarjeta__titulo">{ep.titulo}</div>
        {meta.length > 0 && (
          <div className="tarjeta__meta">
            {meta.map((parte, i) => (
              <Fragment key={i}>
                {i > 0 && " "}
                <span className="tarjeta__dato">
                  {parte}
                  {i < meta.length - 1 && " ·"}
                </span>
              </Fragment>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
