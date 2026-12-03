"use client";

// Llevar lo visto a otro dispositivo. El progreso vive en el localStorage de
// cada navegador; esto lo mete en el fragmento de un link (#lleva=…), que no
// llega nunca al servidor, y del otro lado lo suma a lo que ya había. El pase
// del juego no viaja: es una cookie de ese navegador.

import { useEffect, useState } from "react";
import { compartir, type Compartido } from "@/lib/compartir";
import { episodios } from "@/lib/episodes";
import { contar, contarTexto, desempacar, empacar, juntar, MARCA } from "@/lib/llevar";
import { CLAVE, escribirProgreso, leerProgreso, type MapaProgreso } from "@/lib/progress";

const capitulos = episodios.map((e) => ({ id: e.id, duracion: e.duracion }));

/** Al pie de la portada: el link para seguir en otro lado. */
export function Llevar({ mapa }: { mapa: MapaProgreso }) {
  const [puedeCompartir, setPuedeCompartir] = useState(false);
  const [estado, setEstado] = useState<Compartido | null>(null);
  useEffect(() => setPuedeCompartir(typeof navigator.share === "function"), []);

  const paquete = empacar(capitulos, mapa);
  if (!paquete) return null;
  const cuanto = contarTexto(contar(mapa));

  return (
    <section className="seccion llevar" aria-labelledby="llevar-titulo">
      <h2 className="seccion__titulo" id="llevar-titulo">
        seguir en otro lado
      </h2>
      <p className="muted llevar__texto">
        Lo que viste queda en este navegador. Para seguir en el teléfono o en otra compu, mandate este link y
        abrilo allá: se suman tus {cuanto} sin borrar nada. Si allá todavía no ganaste el juego, primero lo ganás:
        la entrada no viaja con el link.
      </p>
      <button
        className="boton"
        type="button"
        onClick={async () => {
          setEstado(null);
          const r = await compartir({
            titulo: "fuego tiene?",
            texto: "Lo que vi de Los Simuladores, para seguir en otro lado:",
            url: `${window.location.origin}/#${MARCA}${empacar(capitulos, leerProgreso()) || paquete}`,
          });
          setEstado(r);
        }}
      >
        {puedeCompartir ? "mandarme el link" : "copiar el link"}
      </button>
      <p className="compartido muted" role="status">
        {estado === "copiado" && "Copiado. Pegátelo donde lo veas desde el otro lado: un mail, un chat con vos mismo."}
        {estado === "fallo" && "No se pudo copiar: el navegador no dejó usar el portapapeles. Probá desde otro navegador."}
      </p>
    </section>
  );
}

/**
 * Del otro lado: si la dirección trae #lleva=…, lo suma al progreso de este
 * navegador, saca el fragmento de la barra y dice qué llegó. Va en la portada
 * y en /juego, que es adonde el middleware manda a quien todavía no tiene pase.
 */
export function Recibido({ abierta }: { abierta: boolean }) {
  const [aviso, setAviso] = useState<{ cuanto: string; nuevos: number } | null>(null);
  const [roto, setRoto] = useState(false);

  useEffect(() => {
    const revisar = () => {
      const hash = window.location.hash.slice(1);
      if (!hash.startsWith(MARCA)) return;
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      const traido = desempacar(hash.slice(MARCA.length), capitulos);
      if (!traido) {
        setAviso(null);
        setRoto(true);
        return;
      }
      const { mapa, cambiados } = juntar(leerProgreso(), traido);
      if (cambiados > 0) {
        escribirProgreso(mapa);
        // La misma pestaña no recibe su propio evento "storage": se avisa a
        // mano para que la portada se redibuje con lo que llegó.
        window.dispatchEvent(new StorageEvent("storage", { key: CLAVE }));
      }
      setRoto(false);
      setAviso({ cuanto: contarTexto(contar(traido)), nuevos: cambiados });
    };
    revisar();
    // Si el link se pega en una pestaña que ya estaba en la página, sólo
    // cambia el fragmento: no hay carga nueva.
    window.addEventListener("hashchange", revisar);
    return () => window.removeEventListener("hashchange", revisar);
  }, []);

  if (!aviso && !roto) return null;
  return (
    <div className="recibido" role="status">
      <p>
        {roto
          ? "El link de lo que viste llegó cortado y no se pudo leer. Copialo entero de nuevo desde el otro lado."
          : aviso!.nuevos > 0
            ? `Llegó lo que viste en el otro lado: ${aviso!.cuanto}. Ya está sumado acá.`
            : `Llegó lo que viste en el otro lado (${aviso!.cuanto}), y acá ya estaba todo.`}
        {!roto && !abierta && " Para verlos, primero ganá el juego en este navegador."}
      </p>
      <button
        className="boton boton--chico"
        type="button"
        onClick={() => {
          setAviso(null);
          setRoto(false);
        }}
      >
        listo
      </button>
    </div>
  );
}
