import Cabecera from "@/components/Cabecera";
import Biblioteca from "@/components/Biblioteca";
import { episodios } from "@/lib/episodes";
import { conQuien } from "@/lib/reparto";

export default function Portada() {
  return (
    <div className="contenedor">
      <Cabecera activa="capitulos" />
      <main>
        {/* Quién actúa en cada uno, armado acá para no mandarle al navegador el
            reparto entero: el destacado sólo usa tres nombres y la cuenta. */}
        <Biblioteca episodios={episodios} elenco={Object.fromEntries(episodios.map((e) => [e.id, conQuien(e.id)]))} />
      </main>
    </div>
  );
}
