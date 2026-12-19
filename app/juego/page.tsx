import type { Metadata } from "next";
import Cabecera from "@/components/Cabecera";
import Juego from "@/components/Juego";
import { nombreDestino } from "@/lib/episodes";
import { estadoPuerta } from "@/lib/pases";
import { destinoDe } from "@/lib/puerta";

export const metadata: Metadata = { title: "el juego" };

type Props = { searchParams: Promise<{ a?: string | string[] }> };

export default async function PaginaJuego({ searchParams }: Props) {
  const puerta = await estadoPuerta();
  // `?a=` lo pone el middleware cuando alguien sin pase pidió un capítulo o
  // el expediente; se vuelve a validar porque la dirección la escribe cualquiera.
  const { a } = await searchParams;
  const ruta = destinoDe(Array.isArray(a) ? a[0] : a);
  const destino = ruta ? nombreDestino(ruta) : null;
  return (
    <div className="contenedor">
      <Cabecera activa="juego" />
      <main>
        <Juego puerta={puerta} destino={destino} />
      </main>
    </div>
  );
}
