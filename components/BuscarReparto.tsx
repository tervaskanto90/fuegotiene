"use client";

import { useId, useState } from "react";
import DondeAparece from "@/components/DondeAparece";
import { buscarEnReparto, LETRAS_PARA_BUSCAR, plano } from "@/lib/reparto";

const MAXIMO = 8;

/**
 * "¿En qué capítulo salía este?": un campo que busca en los 463 nombres del
 * reparto, por actor o por personaje, sin acentos. Cada resultado dice con
 * qué personaje figura y en qué capítulos aparece, con los mismos enlaces
 * de las caras que vuelven. Todo en el navegador: los datos ya vienen en la
 * página, no hay pedido a ningún lado.
 */
export default function BuscarReparto() {
  const [texto, setTexto] = useState("");
  const id = useId();
  const { hallados, total } = buscarEnReparto(texto, MAXIMO);
  const escrito = plano(texto).replace(/ /g, "").length >= LETRAS_PARA_BUSCAR;

  let estado = "";
  if (escrito) {
    if (total === 0) estado = `Nadie con “${texto.trim()}” en el reparto. Probá con el apellido solo.`;
    else if (total === 1) estado = "Un nombre.";
    else if (total <= MAXIMO) estado = `${total} nombres.`;
    else estado = `Son ${total}; van los ${MAXIMO} primeros. Sumá otra palabra para achicar.`;
  }

  return (
    <div className="buscar">
      <label className="buscar__rotulo" htmlFor={id}>
        buscar un nombre
      </label>
      <input
        id={id}
        className="campo buscar__campo"
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="un actor o un personaje"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        aria-describedby={`${id}-estado`}
      />
      <p id={`${id}-estado`} className="buscar__estado muted" aria-live="polite">
        {estado}
      </p>
      {hallados.length > 0 && (
        <ul className="buscar__hallados">
          {hallados.map((h) => (
            <li key={h.actor} className="buscar__hallado">
              <p className="buscar__nombre">
                <span className="caras__actor">{h.actor}</span>
                {h.personajes.length > 0 && (
                  <span className="caras__personaje"> como {h.personajes.join(", ")}</span>
                )}
                <span className="buscar__cuantos narrow muted">
                  {h.ids.length === 1 ? "1 capítulo" : `${h.ids.length} capítulos`}
                </span>
              </p>
              <DondeAparece ids={h.ids} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
