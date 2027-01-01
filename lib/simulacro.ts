// El juego: te dan un caso, escribís el operativo y se simula cómo sale.
//
// Este archivo escribe el desenlace entero: mira el plan, detecta qué
// elementos de un operativo tiene y cuáles le faltan, puntúa y arma el
// relato. **No usa red ni azar**: el mismo plan da siempre el mismo
// resultado, la variedad sale de un hash del propio texto. Por eso el juego
// no puede costar plata ni quedarse sin respuesta, y se testea como
// cualquier función.

export type Caso = {
  id: string;
  titulo: string;
  cliente: string;
  /** El cliente son varios ("Los Ferrari"): el desenlace conjuga en plural. */
  plural?: boolean;
  problema: string;
  objetivo: string;
  limites: string[];
};

export type Veredicto = "vacio" | "se-cae" | "raspando" | "sale" | "redondo";

export type Fase = { titulo: string; texto: string };

export type Resultado = {
  puntaje: number;
  veredicto: Veredicto;
  titulo: string;
  fases: Fase[];
  tuvo: string[];
  falto: string[];
  /**
   * Cuánto vale cada etiqueta de `tuvo` y `falto`: lo que suma cada elemento
   * del operativo (tenga o no) y, en negativo, lo que descuenta cada pena. Es
   * lo que deja ver en el desenlace qué corregir para llegar al mínimo.
   */
  puntos: Record<string, number>;
  /** Lo que sumó el largo del plan (de 0 a 10), aparte de los elementos. */
  detalle: number;
  nota: string;
};

export const MAX_PLAN = 4000;
/** Por debajo de esto no hay operativo: el plan sale "vacío" con 0. */
export const MINIMO_PALABRAS = 25;

export const casos: Caso[] = [
  {
    id: "panaderia",
    titulo: "La panadería de la esquina",
    cliente: "Aníbal Sosa, 61 años, panadero",
    problema:
      "Hace treinta y dos años que amasa en el mismo local. El dueño del inmueble no le renueva el contrato: una cadena de café le ofrece el triple y quiere el local vacío en sesenta días.",
    objetivo: "Que el dueño renueve el contrato por su voluntad y a un precio que Aníbal pueda pagar.",
    limites: [
      "Aníbal no tiene con qué igualar la oferta.",
      "El dueño es un tipo grande, vanidoso, que vive de las rentas y se jacta de que nunca perdió un peso.",
      "La cadena tiene abogados y paciencia.",
    ],
  },
  {
    id: "diploma",
    titulo: "El título que no existe",
    cliente: "Carla Benegas, 34 años, jefa de compras",
    problema:
      "Entró a la empresa diciendo que era contadora. Nunca terminó la carrera. Hace seis años que hace bien su trabajo y ahora Recursos Humanos está pidiendo los títulos de todo el personal jerárquico.",
    objetivo: "Que nadie le pida más el título y que no la echen ni la denuncien.",
    limites: [
      "Falsificar un diploma la deja peor que antes.",
      "La jefa de Recursos Humanos acaba de entrar y quiere mostrar que ordena la casa.",
      "Carla no piensa renunciar: es el único sueldo de la familia.",
    ],
  },
  {
    id: "masters",
    titulo: "Los másters de la banda",
    cliente: "Los pibes de Ferretería Godoy, banda de Lanús",
    plural: true,
    problema:
      "Grabaron un disco entero con un productor que ahora dice que las cintas son de él, que las pagó y que si las quieren, las compren. Pide una cifra que no tienen.",
    objetivo: "Recuperar las cintas sin pagarle, y que el productor no vuelva a hacérselo a otro.",
    limites: [
      "No hay contrato firmado: la palabra de ellos contra la de él.",
      "El productor guarda todo en un estudio con alarma en Villa Crespo.",
      "Si desaparecen las cintas y él sospecha de la banda, los hunde.",
    ],
  },
  {
    id: "tratamiento",
    titulo: "El tratamiento milagroso",
    cliente: "Nélida Paz, 72 años, jubilada",
    problema:
      "Un instituto le vendió un tratamiento para la artrosis en tres mil dólares, los ahorros de toda su vida. Son unas pastillas de nada y un aparato que no hace nada. Ya no le atienden el teléfono.",
    objetivo: "Que le devuelvan la plata y que el instituto deje de venderle eso a otros jubilados.",
    limites: [
      "Firmó un papel que dice que el tratamiento es 'de resultado no garantizado'.",
      "El que atiende es un empleado; el dueño no aparece nunca.",
      "Nélida se avergüenza y no quiere que la familia se entere.",
    ],
  },
  {
    id: "ascenso",
    titulo: "El informe ajeno",
    cliente: "Ruiz, 29 años, analista",
    problema:
      "Trabajó ocho meses en un informe que le cambió el número a la empresa. Su jefe lo presentó como propio en el directorio y se llevó el ascenso. Ruiz tiene los borradores, pero nadie le va a creer.",
    objetivo: "Que en el directorio quede claro de quién es el trabajo, sin que Ruiz quede como el resentido de la oficina.",
    limites: [
      "El jefe tiene veinte años en la empresa y todos lo quieren.",
      "Si Ruiz habla primero, pierde.",
      "El directorio se reúne otra vez en tres semanas.",
    ],
  },
  {
    id: "terreno",
    titulo: "El alambrado que se movió",
    cliente: "Los Ferrari, matrimonio, un terreno en Luján",
    plural: true,
    problema:
      "Ahorraron quince años para comprar un lote. El vecino les corrió el alambrado treinta metros adentro y dice que siempre estuvo ahí. Tiene un plano viejo que, mirado rápido, le da la razón.",
    objetivo: "Que el vecino devuelva los treinta metros y firme, sin juicio de por medio.",
    limites: [
      "El juicio tarda años y no lo pueden pagar.",
      "El vecino ya hizo lo mismo del otro lado y le salió bien.",
      "En el pueblo todos se conocen: un escándalo se lo comen ellos.",
    ],
  },
  {
    id: "resena",
    titulo: "Las estrellas que se compran",
    cliente: "Hugo Barreiro, 55 años, parrillero",
    problema:
      "Tiene una parrilla en Mataderos desde hace veinte años. Un crítico con medio millón de seguidores le pidió plata por una reseña buena; Hugo le dijo que no, y a la semana salió un video destrozándolo. Las mesas se vaciaron.",
    objetivo: "Que el crítico se desdiga por su cuenta y no le vuelva a cobrar una reseña a nadie.",
    limites: [
      "El pedido de plata fue en persona: no hay un mensaje ni un audio que lo pruebe.",
      "El crítico desconfía de las invitaciones y nunca come dos veces en el mismo lugar.",
      "Hugo tiene doce empleados y no aguanta otro mes así.",
    ],
  },
  {
    id: "club",
    titulo: "La sede del club",
    cliente: "Marta Iturralde, 66 años, profesora de tango",
    problema:
      "Hace cuarenta años que da clases en un club de barrio de Villa Ortúzar. Escuchó en el buffet que el presidente ya arregló vender la sede a una constructora, a espaldas de los socios. La asamblea que lo tiene que aprobar es en un mes.",
    objetivo: "Que la venta se caiga y que el presidente se vaya del club por su cuenta, antes de la asamblea.",
    limites: [
      "Marta no tiene un papel: lo que sabe, lo escuchó detrás de una puerta.",
      "El presidente tiene los votos de la comisión directiva y firmó un boleto con la constructora.",
      "La constructora tiene otras tres obras en el barrio y no quiere escándalos.",
    ],
  },
  {
    id: "poliza",
    titulo: "La letra chica",
    cliente: "Rosa Medina, 58 años, kiosquera",
    problema:
      "Una noche de tormenta se le inundó el kiosco de Floresta y perdió toda la mercadería y la heladera. Pagó el seguro todos los meses durante once años. La aseguradora rechazó el siniestro por una cláusula de la página catorce que nadie le leyó nunca.",
    objetivo: "Que la aseguradora le pague el siniestro entero y deje de rechazar a otros con la misma cláusula.",
    limites: [
      "La póliza la firmó ella: la cláusula existe y es legal.",
      "El gerente de siniestros cobra un premio por cada reclamo que rechaza.",
      "Un juicio tarda años y Rosa necesita reabrir este mes.",
    ],
  },
  {
    id: "prueba",
    titulo: "La prueba en España",
    cliente: "Graciela Funes, 47 años, enfermera",
    problema:
      "Su hijo tiene diecisiete años y juega de nueve en las inferiores de un club de Quilmes. Un representante le cobró dos mil dólares por una prueba en un club de España: el pibe viajó, entrenó dos días en una cancha alquilada y nadie del club lo vio nunca.",
    objetivo: "Que el representante le devuelva la plata a Graciela y deje de venderles pruebas falsas a otras familias.",
    limites: [
      "Graciela firmó un contrato de gestión deportiva que no promete nada.",
      "El representante tiene fotos con jugadores de primera y los padres le creen.",
      "El pibe no sabe que la prueba era trucha, y Graciela no quiere que se entere.",
    ],
  },
  {
    id: "cancion",
    titulo: "La chacarera robada",
    cliente: "Norma Ledesma, 63 años, maestra jubilada",
    problema:
      "En 1987 escribió una chacarera para los actos de la escuela de Tandil donde daba clases. Este verano la escuchó en la radio: un cantante famoso la grabó con otro título, la firma como propia y es la canción del año. Cuando ella le escribió, la productora le contestó que lo iban a tomar como acoso.",
    objetivo: "Que el cantante reconozca en público que la chacarera es de Norma y le pague los derechos.",
    limites: [
      "Norma nunca registró la letra: lo único que tiene es un cassette grabado en el aula.",
      "El cantante cierra el festival de Cosquín en un mes y su productora vive de esa imagen de autor.",
      "Norma no quiere salir en la tele ni que la conozcan por esto.",
    ],
  },
  {
    id: "consorcio",
    titulo: "Las expensas infladas",
    cliente: "Elsa Quiroga, 71 años, jubilada",
    problema:
      "Vive hace cuarenta años en un edificio de Almagro. Las expensas se triplicaron en dos años: el administrador cobra arreglos de una terraza que nadie vio arreglar, a una empresa que sólo existe en las facturas. Cuando Elsa pidió los comprobantes en la reunión, él le dijo que si no le gustaba, se mudara.",
    objetivo: "Que el administrador devuelva lo que cobró de más y deje la administración del edificio por su cuenta.",
    limites: [
      "Las facturas tienen sello y CUIT: a simple vista, están en regla.",
      "El cuñado del administrador es del consejo de propietarios y le junta los votos en cada reunión.",
      "Los vecinos están hartos, pero no quieren peleas en el palier: Elsa no puede quedar como la que armó el lío.",
    ],
  },
  {
    id: "kilometros",
    titulo: "El auto con kilómetros de menos",
    cliente: "Matías Correa, 24 años, repartidor",
    problema:
      "Juntó tres años para comprarse un auto usado y salir a repartir con aplicación. La agencia de Avellaneda le vendió uno con 60.000 kilómetros en el tablero; a los dos meses el motor se fundió y el mecánico le mostró que tenía más de 200.000. Cuando volvió a reclamar, el dueño de la agencia le señaló el boleto: \"en el estado en que se encuentra\".",
    objetivo: "Que la agencia le devuelva la plata a Matías y deje de bajarle los kilómetros a los autos que vende.",
    limites: [
      "Matías firmó el boleto con esa cláusula: en los papeles, la agencia está cubierta.",
      "El dueño desconfía de todo el mundo y sólo le vende a conocidos de conocidos.",
      "Sin el auto Matías no trabaja: no puede esperar un juicio de dos años.",
    ],
  },
  {
    id: "egresados",
    titulo: "El viaje que no sale",
    cliente: "Los padres de quinto B, una escuela de Lanús",
    plural: true,
    problema:
      "Pagaron dos años de cuotas para el viaje de egresados a Bariloche. A un mes de la salida, la agencia de Banfield avisó que el hotel \"se cayó\", que no hay fecha nueva y que la plata no se devuelve porque ya \"está invertida\". Treinta pibes esperan un viaje que no existe y el dueño ya tiene folletos para el año que viene.",
    objetivo: "Que la agencia haga el viaje o devuelva las cuotas, y que no le pase a ningún otro curso.",
    limites: [
      "El contrato está lleno de excepciones y lo firmaron todos los padres.",
      "El dueño de la agencia es amigo del intendente y lo saben en todo el barrio.",
      "Los pibes no se pueden enterar de nada: ya bastante tienen con el susto.",
    ],
  },
  {
    id: "deposito",
    titulo: "El depósito que no vuelve",
    cliente: "Lucía Benítez, 23 años, estudiante de enfermería",
    problema:
      "Alquiló dos años un monoambiente en Caballito mientras terminaba la carrera, y lo dejó mejor de lo que lo encontró. Al devolver las llaves, el dueño le dijo que el depósito no alcanzaba para \"los arreglos\": una mancha de humedad que ya estaba y un piso que nunca se pulió. Los inquilinos anteriores cuentan lo mismo: nadie le vio nunca la plata de vuelta.",
    objetivo: "Que el dueño le devuelva el depósito entero a Lucía y deje de quedarse con el de cada inquilino que se va.",
    limites: [
      "No hubo inventario firmado al entrar: es la palabra de ella contra la de él.",
      "El dueño tiene seis departamentos en el barrio y un abogado que manda cartas documento por deporte.",
      "Lucía vuelve a Corrientes en tres semanas a trabajar en el hospital: no se puede quedar a pelear.",
    ],
  },
  {
    id: "cuadro",
    titulo: "El cuadro de la abuela",
    cliente: "Inés Roldán, 52 años, bibliotecaria",
    problema:
      "Cuando murió su mamá, un marchand de San Telmo se ofreció a tasarle las cosas de la casa \"para ayudarla\". Le dijo que el cuadro del living era una copia sin valor y se lo compró por una miseria, de favor. Tres meses después, Inés lo vio en el catálogo de un remate: firmado, auténtico y con una base cien veces más alta. No es la primera familia de luto que pasa por su local.",
    objetivo: "Que el marchand le pague a Inés lo que el cuadro vale de verdad y deje de comprarles por monedas a las familias que acaban de perder a alguien.",
    limites: [
      "Inés firmó la venta: en los papeles, el cuadro es de él.",
      "El marchand es respetado en el ambiente y la casa de remates le cree todo.",
      "El remate es en dos semanas: después, el cuadro se va del país.",
    ],
  },
];

export function buscarCaso(id: string): Caso | undefined {
  return casos.find((c) => c.id === id);
}

type Senal = { id: string; etiqueta: string; peso: number; re: RegExp };

const SENALES: Senal[] = [
  {
    id: "informacion",
    etiqueta: "estudiar al otro antes de mover una ficha",
    peso: 16,
    re: /investig|averigu|seguirl|segu(i|í)mos|antecedent|\bdatos?\b|estudi|observ|vigil|rutina|espi|inteligencia|saber (qué|quién|dónde|cómo)|mirar cómo/i,
  },
  {
    id: "personaje",
    etiqueta: "un personaje creíble adelante",
    peso: 18,
    re: /hacerse pasar|se hace pasar|nos hacemos pasar|haci(é|e)ndose pasar|hacerme pasar|personaje|disfraz|fing|actua|actúa|actuar|simul|inspector|perito|escriban|auditor|abogad|m(é|e)dic|doctor|funcionari|periodist|comprador|tasador|enviado|representante|cliente falso|\bfalso\b|\bfalsa\b|present(a|á|ar)se como|se presenta como|aparece como|entra como|hace de\b|en\s+el\s+papel\s+de|uno\s+de\s+nosotros|de\s+inc(ó|o)gnito/i,
  },
  {
    id: "montaje",
    etiqueta: "el mundo falso armado",
    peso: 16,
    re: /oficina|cartel|escenograf|utiler|imprent|document|papel|credencial|folleto|tarjeta|sello|formulario|expediente|cami(ó|o)n|camioneta|\bauto\b|uniforme|placa|equipo de|c(á|a)mara|grabador|micr(ó|o)fono|empresa|sociedad|consultora|inmobiliaria|constructora|estudio\s+jur|sucursal|grupo\s+(hotelero|inversor|empresario)|firma\s+que|membrete/i,
  },
  {
    id: "guion",
    etiqueta: "un orden con tiempos",
    peso: 14,
    re: /primero|despu(é|e)s|luego|entonces|el d(í|i)a|a las \d|paso \d|etapa|mientras|cuando |al mismo tiempo|el lunes|el martes|el mi(é|e)rcoles|esa noche|al otro d(í|i)a|la semana/i,
  },
  {
    id: "equipo",
    etiqueta: "cada uno con lo suyo",
    peso: 12,
    re: /santos|ravenna|lampon|medina|cada uno|me encargo|se encarga|uno de nosotros|el otro mientras|en paralelo/i,
  },
  {
    id: "salida",
    etiqueta: "una salida sin rastro",
    peso: 14,
    re: /desaparec|no volver|nunca se entera|no se entera|sin que sepa|sin que se entere|retirar|levantar todo|desarm|no queda rastro|cortar todo|nos borramos|se cierra la oficina/i,
  },
  {
    id: "contingencia",
    etiqueta: "algo previsto por si se cae",
    peso: 10,
    // "si sospecha", y también con sujeto: "si el gerente sospecha", "si alguien pregunta".
    re: /si sale mal|por las dudas|plan b|si no funciona|\bsi\s+(?:[a-záéíóúñ]+\s+){0,2}(?:sospecha|pregunta|desconf(?:í|i)a)|si falla|prever|respaldo|por si acaso|alternativa/i,
  },
];

type Pena = { id: string; etiqueta: string; peso: number; re: RegExp };

const PENAS: Pena[] = [
  {
    id: "violencia",
    etiqueta: "hay violencia o amenazas, y así no se trabaja",
    peso: 60,
    // Ojo con "arma": Santos arma el operativo. Sólo cuentan las armas nombradas.
    // Ojo con el castellano: "amenace" no lleva z, "Santos arma el operativo"
    // no es un arma y "golpea la puerta" no es golpear a nadie.
    re: /golpearl|golpear\s+a\b|lo\s+golpea|a\s+los\s+golpes|una\s+paliza|trompada|peg(a|á)rle|le\s+pegamos|amena[zc]|\bun arma\b|\barmas\b|arma\s+de\s+fuego|pistola|rev(ó|o)lver|cuchillo|secuestr|lastim|romperle|matarlo|apret|apriet|cagarlo a|meterle\s+miedo|un\s+susto|asustarlo|extorsion|chantaj/i,
  },
  {
    id: "frontal",
    etiqueta: "se le habla de frente al otro, que es lo que ya falló",
    peso: 16,
    re: /le decimos la verdad|contarle todo|explicarle que|hablar con (é|e)l y decirle|convencerlo hablando|pedirle por favor/i,
  },
  {
    id: "sinsimulacro",
    etiqueta: "se delega en la justicia o la policía, que no es un operativo",
    peso: 14,
    re: /hacer la denuncia|ir a la polic(í|i)a|llamar a la polic(í|i)a|meter un juicio|denunciarlo en|demanda judicial/i,
  },
  {
    id: "clienteAdentro",
    etiqueta: "el cliente queda metido adentro del operativo",
    peso: 12,
    re: /el cliente (act(ú|u)a|participa|entra|hace de|se hace pasar)|que el cliente se haga pasar|el cliente tiene que actuar/i,
  },
];

function hash(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function elegir<T>(opciones: T[], semilla: number): T {
  return opciones[semilla % opciones.length];
}

export function contarPalabras(texto: string): number {
  return texto.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * La cuenta que se ve debajo del plan. Mientras no llega al mínimo dice
 * cuánto falta: si no, quien manda tres renglones gasta el intento en un
 * "No hay operativo" sin haber sabido que había un piso.
 */
export function textoPalabras(palabras: number): string {
  const cuenta = `${palabras} ${palabras === 1 ? "palabra" : "palabras"}`;
  if (palabras === 0) return `un operativo lleva ${MINIMO_PALABRAS} palabras o más`;
  if (palabras >= MINIMO_PALABRAS) return cuenta;
  const faltan = MINIMO_PALABRAS - palabras;
  return `${cuenta}; ${faltan === 1 ? "falta una" : `faltan ${faltan}`} para que sea un operativo`;
}

/**
 * Cómo se dice, después de "alcanza con", cada renglón del balance: lo que le
 * faltó se suma y la pena se saca. Va por etiqueta porque es lo que el
 * navegador recibe en `falto` y `puntos`.
 */
const ARREGLO: Record<string, string> = {
  "estudiar al otro antes de mover una ficha": "estudiar al otro antes de mover una ficha",
  "un personaje creíble adelante": "un personaje creíble adelante",
  "el mundo falso armado": "el mundo falso armado",
  "un orden con tiempos": "un orden con tiempos",
  "cada uno con lo suyo": "que cada uno tenga lo suyo",
  "una salida sin rastro": "una salida sin rastro",
  "algo previsto por si se cae": "algo previsto por si se cae",
  "hay violencia o amenazas, y así no se trabaja": "sacar la violencia y las amenazas",
  "se le habla de frente al otro, que es lo que ya falló": "no hablarle de frente al otro",
  "se delega en la justicia o la policía, que no es un operativo": "no delegar en la justicia",
  "el cliente queda metido adentro del operativo": "dejar al cliente afuera del operativo",
};

/** Todas las etiquetas que puede traer el balance. Para el test de `ARREGLO`. */
export function etiquetasDelBalance(): string[] {
  return [...SENALES, ...PENAS].map((x) => x.etiqueta);
}

/** Si cada etiqueta del balance tiene cómo decirse después de "alcanza con". */
export function tieneArreglo(etiqueta: string): boolean {
  return etiqueta in ARREGLO;
}

/**
 * Debajo de "para abrir la puerta faltan 11": qué renglón de "le faltó"
 * alcanza para llegar al mínimo. Si alcanza uno solo, los nombra a todos los
 * que alcanzan (hasta tres, del que más vale al que menos); si no, la menor
 * cantidad de renglones que llega, empezando por los que más valen. Usa sólo
 * lo que el desenlace ya muestra, así la cuenta es la misma que ve la persona.
 * Devuelve "" si no hay nada que decir.
 */
export function queAlcanza(
  r: Pick<Resultado, "tuvo" | "falto" | "puntos" | "detalle" | "veredicto">,
  minimo: number,
): string {
  if (r.veredicto === "vacio") return "";
  const valor = (t: string) => r.puntos[t] ?? 0;
  // El puntaje sin el tope de 0 y 100: con violencia puede quedar muy abajo
  // de cero, y ahí sumar un renglón no mueve el número que se ve.
  const bruto =
    r.tuvo.reduce((s, t) => s + valor(t), 0) +
    r.detalle +
    r.falto.reduce((s, t) => s + Math.min(0, valor(t)), 0);
  const llega = (suma: number) => Math.min(100, bruto + suma) >= minimo;
  if (llega(0)) return "";

  const opciones = r.falto
    .filter((t) => ARREGLO[t] && valor(t) !== 0)
    .map((t) => ({ frase: ARREGLO[t], vale: Math.abs(valor(t)) }))
    .sort((a, b) => b.vale - a.vale);
  if (opciones.length === 0) return "";

  const solos = opciones.filter((o) => llega(o.vale)).slice(0, 3).map((o) => `con ${o.frase}`);
  if (solos.length > 0) {
    const lista = solos.length === 1 ? solos[0] : `${solos.slice(0, -1).join(", ")} o ${solos[solos.length - 1]}`;
    return `Alcanza ${lista}.`;
  }

  const juntos: string[] = [];
  let suma = 0;
  for (const o of opciones) {
    juntos.push(o.frase);
    suma += o.vale;
    if (llega(suma)) {
      const lista = `${juntos.slice(0, -1).join(", ")} y ${juntos[juntos.length - 1]}`;
      return `Con uno solo no alcanza; con ${lista}, sí.`;
    }
  }
  return "";
}

const TITULOS: Record<Veredicto, string> = {
  vacio: "No hay operativo",
  "se-cae": "El operativo se cayó",
  raspando: "Salió raspando",
  sale: "El operativo salió",
  redondo: "Operativo redondo",
};

/** Mira el plan, lo puntúa y narra cómo termina. Determinista. */
export function evaluarPlan(caso: Caso, plan: string): Resultado {
  const texto = plan.slice(0, MAX_PLAN);
  const palabras = contarPalabras(texto);
  const semilla = hash(`${caso.id}:${texto}`);
  /** Semilla propia de cada fase, para que dos planes distintos no caigan siempre en la misma variante. */
  const sem = (fase: string) => hash(`${caso.id}:${fase}:${texto}`);

  /** Singular o plural según el cliente: "Aníbal espera", "Los Ferrari esperan". */
  const v = (uno: string, varios: string) => (caso.plural ? varios : uno);

  if (palabras < MINIMO_PALABRAS) {
    return {
      puntaje: 0,
      veredicto: "vacio",
      titulo: TITULOS.vacio,
      fases: [
        {
          titulo: "la reunión",
          texto: `Santos escucha, mira el papel y lo apoya en la mesa. "Esto no es un plan, es una intención. ¿Quién entra, con qué cara, qué día y cómo salimos?" ${caso.cliente.split(",")[0]} ${v("espera", "esperan")}. Nadie se mueve.`,
        },
      ],
      tuvo: [],
      falto: SENALES.map((s) => s.etiqueta),
      puntos: Object.fromEntries(SENALES.map((s) => [s.etiqueta, s.peso])),
      detalle: 0,
      nota: "Escribí el operativo con un poco más de detalle: quién se hace pasar por quién, qué se monta y en qué orden pasan las cosas.",
    };
  }

  const presentes = SENALES.filter((s) => s.re.test(texto));
  const ausentes = SENALES.filter((s) => !s.re.test(texto));
  const penas = PENAS.filter((p) => p.re.test(texto));

  let puntaje = presentes.reduce((suma, s) => suma + s.peso, 0);
  // Un plan detallado suma algo, pero la extensión sola no alcanza.
  const detalle = Math.min(10, Math.floor(palabras / 30));
  puntaje += detalle;
  puntaje -= penas.reduce((suma, p) => suma + p.peso, 0);
  puntaje = Math.max(0, Math.min(100, puntaje));

  const veredicto: Veredicto =
    puntaje >= 75 ? "redondo" : puntaje >= 55 ? "sale" : puntaje >= 32 ? "raspando" : "se-cae";

  const tiene = (id: string) => presentes.some((s) => s.id === id);
  const nombre = caso.cliente.split(",")[0];
  const fases: Fase[] = [];

  fases.push({
    titulo: "el estudio",
    texto: tiene("informacion")
      ? elegir(
          [
            `Medina se toma cuatro días. Vuelve con horarios, un par de nombres y una deuda vieja que nadie había mirado. "Todo el mundo tiene una hora del día en la que está solo", dice, y marca esa hora en el cuaderno.`,
            `Medina sale a mirar. Anota a qué hora entra, con quién almuerza, qué le gusta que le digan. Al tercer día aparece la grieta, y no es la que ${nombre} ${v("creía", "creían")} que era.`,
            `Medina vuelve con una carpeta flaca y una sola frase subrayada. Santos la lee dos veces. "Con esto alcanza", dice, y recién ahí empieza a escribir el operativo.`,
          ],
          sem("estudio-a"),
        )
      : elegir(
          [
            `Se arranca sin estudiar al otro. Santos pregunta dos veces si alguien sabe cómo se mueve el tipo y nadie contesta. Se sigue igual, con el plan apoyado en lo que ${v("contó", "contaron")} ${nombre}, que es lo que ${nombre} ${v("cree", "creen")}, no lo que pasa.`,
            `Nadie salió a averiguar nada. El operativo empieza sabiendo del otro lo mismo que sabe cualquiera: el nombre y poco más.`,
          ],
          sem("estudio-b"),
        ),
  });

  fases.push({
    titulo: "el montaje",
    texto:
      tiene("montaje") && tiene("personaje")
        ? elegir(
            [
              `Lamponne consigue todo en dos días: el lugar, los papeles, el cartel. Ravenna se prueba el personaje delante del espejo, cambia la voz tres veces y se queda con la cuarta. Desde afuera, lo que armaron existe desde siempre.`,
              `Para el jueves hay una oficina que ayer no era nada, con teléfono que suena y una secretaria que no es secretaria. Ravenna entra en el papel y no se sale más.`,
              `Lamponne discute media hora por el tipo de papel de las credenciales. Parece una pavada hasta que el otro las mira de cerca, asiente y se las devuelve sin decir nada.`,
            ],
            sem("montaje"),
          )
        : tiene("personaje")
          ? `Ravenna tiene el personaje, y es bueno. Lo que no tiene es dónde pararse: sin oficina, sin papeles y sin nada alrededor, el personaje queda colgado en el aire y hay que sostenerlo a pulmón.`
          : tiene("montaje")
            ? `El decorado queda impecable. El problema es que no hay nadie con una cara preparada para ocuparlo, así que la escena se juega a cuerpo descubierto.`
            : elegir(
                [
                  `No se monta nada. El plan pide que el otro cambie de opinión solo, mirando la misma realidad de siempre.`,
                  `Sin utilería y sin personaje, lo único que hay para ofrecerle al otro es una conversación. Ya hubo conversaciones: por eso ${nombre} ${v("está", "están")} acá.`,
                ],
                sem("montaje-sin"),
              ),
  });

  const conPenas = penas.length > 0;
  fases.push({
    titulo: "el operativo",
    texto: conPenas
      ? elegir(
          [
            `A mitad de camino el plan pide algo que el grupo no hace. Santos corta ahí mismo: "Nosotros no laburamos así. Si hay que apretar a alguien, que lo haga otro." Lo que sigue se hace a medias y se nota.`,
            `Hay un punto del operativo donde se cruza una línea, y cruzarla lo arruina: el otro deja de ser alguien a quien convencer y pasa a ser alguien a quien forzar. Desde ahí, todo lo que se hizo bien no alcanza.`,
          ],
          sem("penas"),
        )
      : tiene("guion") && tiene("equipo")
        ? elegir(
            [
              `Sale como estaba escrito, con un desvío. Algo no ocurre a horario y hay que improvisar noventa segundos; Ravenna los llena hablando de un primo que no existe. Nadie afuera nota nada.`,
              `Cada uno donde tenía que estar y a la hora que tenía que estar. El otro toma la decisión que hay que tomar creyendo que fue idea suya, que es exactamente el punto.`,
              `Dura cuarenta minutos y por afuera no pasa nada: dos tipos hablando en una oficina. Adentro se mueve todo, y cuando el otro dice que sí, ya venía diciendo que sí hace rato.`,
            ],
            sem("operativo"),
          )
        : tiene("guion")
          ? `El orden está bien pensado, pero no está claro quién hace qué, y a mitad de operativo dos cosas caen sobre la misma persona. Se sostiene, con el corazón en la boca.`
          : elegir(
              [
                `Sin un orden claro, el operativo pasa a depender de la improvisación. A veces alcanza. Acá alcanza a medias: se gana una parte y se pierde otra.`,
                `Todo ocurre al mismo tiempo y nada termina de ocurrir. El otro se queda con la sensación de que algo raro pasó, y esa sensación es justo la que no tenía que quedarle.`,
              ],
              sem("operativo-sin"),
            ),
  });

  fases.push({
    titulo: "la salida",
    texto: tiene("salida")
      ? elegir(
          [
            `El viernes a la mañana la oficina no existe más. El teléfono da ocupado para siempre y el cartel está en el baúl del auto de Lamponne. ${nombre} ${v("recibe", "reciben")} un llamado de veinte segundos y nunca más los ${v("ve", "ven")}.`,
            `Se levanta todo antes de que nadie pregunte nada. Queda el resultado y no queda ninguno de los cuatro: es la única forma de que el resultado dure.`,
            `Lamponne carga la última caja a las seis de la mañana. Para el mediodía, el lugar donde estuvo la oficina se alquila otra vez, y nadie recuerda quién estaba antes.`,
          ],
          sem("salida"),
        )
      : `No se previó cómo desaparecer. Queda un teléfono que alguien puede volver a marcar, una cara que alguien puede volver a reconocer y, sobre todo, la pregunta de qué fue todo eso. Los operativos que no terminan de cerrarse se reabren solos.`,
  });

  // El objetivo va entero, con su "Que": sacárselo dejaba un subjuntivo suelto
  // ("El dueño renueve el contrato…").
  const logro = caso.objetivo.charAt(0).toLowerCase() + caso.objetivo.slice(1);
  const nota =
    veredicto === "redondo"
      ? `Se consigue lo que se buscaba: ${logro} Sin ruido y sin que el otro sepa nunca que hubo un operativo. Santos no dice nada, que es como dice que estuvo bien.`
      : veredicto === "sale"
        ? `Se consigue lo que ${nombre} ${v("vino", "vinieron")} a buscar, pero queda un cabo suelto. En la oficina lo anotan: la próxima, ese cabo se ata antes.`
        : veredicto === "raspando"
          ? `Algo se consigue, bastante menos de lo que se buscaba, y ${nombre} ${v("se va conforme", "se van conformes")} igual. El grupo sabe que zafó.`
          : `No alcanza. ${nombre} ${v("vuelve", "vuelven")} a su casa con el mismo problema con el que ${v("vino", "vinieron")}, y esta vez sabiendo que alguien lo intentó.`;

  return {
    puntaje,
    veredicto,
    titulo: TITULOS[veredicto],
    fases,
    tuvo: presentes.map((s) => s.etiqueta),
    falto: [...ausentes.map((s) => s.etiqueta), ...penas.map((p) => p.etiqueta)],
    puntos: Object.fromEntries([
      ...SENALES.map((s) => [s.etiqueta, s.peso] as const),
      ...penas.map((p) => [p.etiqueta, -p.peso] as const),
    ]),
    detalle,
    nota,
  };
}
