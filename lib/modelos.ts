// Cómo lo armaría Santos: un operativo posible para cada caso del juego.
//
// Se muestra en el desenlace sólo cuando el plan propio ya pasó ese caso
// (puntaje >= mínimo): quien lo lee ya tiene la puerta abierta, así que no
// regala la entrada. No es "la respuesta": es otra forma de resolverlo, para
// comparar con la propia. Escrito acá, no copiado de ningún capítulo.
//
// Cada uno tiene que sacar 100 con evaluarPlan y no caer en ninguna pena: lo
// cuida tests/modelos.test.ts. Si se agrega un caso, se agrega su modelo.

export const modelos: Record<string, string[]> = {
  panaderia: [
    "Medina estudia al dueño una semana: a qué escribano va, en qué café se sienta, a quién le quiere ganar. Es vanidoso y vive de las rentas: hay que ofrecerle algo que le cuide el ego y el bolsillo a la vez.",
    "Lamponne arma una consultora inmobiliaria con oficina, tarjetas y un informe con membrete. Ravenna se hace pasar por un tasador que trabajó para la cadena de café y le comenta, como quien no quiere la cosa, que la cadena está cerrando locales en todo el país: el que firma con ellos se queda en un año con el local vacío.",
    "Después entra Santos, como comprador de propiedades que quiere el edificio entero, pero sólo con el inquilino histórico adentro: treinta años de panadería es lo que le da valor a la esquina. El dueño, que nunca perdió un peso, renueva con Aníbal a un precio razonable para no espantar la venta, y cree que fue idea suya.",
    "Mientras, Medina sigue al dueño y Lamponne atiende el teléfono de la consultora. Si sospecha, el comprador se retira ofendido y deja la oferta por escrito, que alcanza para que dude. Al final se levanta todo, la consultora desaparece y el dueño no se entera nunca de que hubo un operativo.",
  ],
  diploma: [
    "Primero, Medina averigua todo sobre la jefa nueva de Recursos Humanos: de dónde viene, a quién le reporta y qué quiere mostrar en sus primeros meses.",
    "Lamponne monta una consultora de gestión de personal con oficina, credenciales y formularios propios. Ravenna se presenta como auditora externa contratada por el directorio y le propone a la jefa algo que la hace quedar mejor que pedir papeles: evaluar al personal jerárquico por desempeño, no por títulos, como hacen las multinacionales.",
    "Después, Santos arma la evaluación para que mire lo que Carla sí tiene: seis años de resultados medidos. Carla sale arriba de todo, y el pedido de títulos para el personal con antigüedad queda sin efecto porque la jefa ya tiene algo mejor que presentar.",
    "Si la jefa pregunta por la consultora, hay un teléfono que atiende Lamponne. Cuando el informe está entregado se cierra la oficina, nos borramos, y Carla sigue trabajando sin que nadie le vuelva a pedir nada.",
  ],
  masters: [
    "Medina estudia al productor: sus horarios en el estudio de Villa Crespo, con quién trabaja, qué le importa. Aparece la grieta: se muere por producir a una banda conocida.",
    "Lamponne arma la oficina de un sello extranjero, con contratos con membrete, tarjetas y un catálogo de bandas. Ravenna se presenta como la enviada del sello, que busca un productor local para sus artistas. Hay una sola condición, política de la casa: el sello no trabaja con nadie que se quede con las cintas de un artista.",
    "Primero lo tienta con el contrato. Después, en la segunda reunión, Medina deja caer que el sello sabe lo de Ferretería Godoy. El productor, para no perder el negocio, les devuelve las cintas a los pibes esa misma semana y firma que nunca fueron suyas. Lamponne atiende el teléfono del sello y Santos maneja los tiempos.",
    "Si sospecha, Ravenna corta la negociación y el sello se va con otro productor. Al final la oficina desaparece y el sello no vuelve a llamar: él se queda esperando un contrato que no existe, y aprende que quedarse con cintas ajenas sale caro.",
  ],
  tratamiento: [
    "Medina investiga el instituto: quién es el dueño que nunca aparece, cuántos jubilados compraron el tratamiento y adónde va la plata.",
    "Lamponne monta un fondo de inversión en salud con oficina, folletos y credenciales. Ravenna se hace pasar por la representante de un inversor que quiere comprar el instituto entero, pero con la cartera de pacientes limpia: ni un reclamo pendiente que pueda terminar en los diarios.",
    "Para cerrar, el dueño tiene que aparecer en persona. Primero devuelve la plata de todos los reclamos, el de Nélida incluido, para sanear la cartera. Después el fondo pide un peritaje del aparato; Santos se presenta como perito y el informe dice lo que es: nada. El instituto deja de venderlo para no espantar la compra.",
    "Si el dueño sospecha, el fondo se retira y deja el informe, que lo inquieta igual. Al final se cierra la oficina, Nélida recibe su plata y nadie de la familia se entera.",
  ],
  ascenso: [
    "Medina estudia al jefe y al directorio: quién manda, qué preguntan siempre y qué partes del informe el jefe no sabría explicar.",
    "Lamponne arma una consultora internacional con oficina, tarjetas y un pedido formal con membrete: quieren contratar al autor del informe para replicarlo en otras filiales. Ravenna se hace pasar por la socia a cargo.",
    "Primero la consultora le pide al jefe una reunión técnica. El día de la reunión, Ravenna le hace las preguntas que sólo puede contestar quien escribió los borradores; el jefe no sabe y tiene que llamar a Ruiz, que contesta todo sin apuro. Una semana antes del directorio, la consultora le escribe al presidente para agradecerle a Ruiz con nombre y apellido.",
    "Ruiz no dice una palabra: queda como el que sabía, no como el resentido. Si el jefe sospecha, la consultora pide disculpas por la confusión y deja el pedido en pie. Al final nos borramos y de la consultora no queda rastro.",
  ],
  terreno: [
    "Medina averigua todo del vecino: de dónde salió el plano viejo, qué le hizo al otro lindero y qué le importa de lo que se diga en el pueblo.",
    "Lamponne monta una cuadrilla de catastro provincial: camioneta con logo, uniformes, credenciales y formularios. Ravenna se hace pasar por la agrimensora a cargo de un relevamiento satelital que se está haciendo en todo Luján.",
    "El martes a las nueve, Ravenna y Lamponne miden todos los lotes de la cuadra, el del vecino también, con equipo y planos nuevos. Después Ravenna le avisa a solas que su alambrado está treinta metros corrido y que el relevamiento va a ser público: si lo corrige ahora y firma el acta de conformidad, queda como un vecino prolijo. Santos, mientras, prepara el acta.",
    "Si pregunta de más, hay un número de la oficina que atiende Medina. Cuando firma y corre el alambrado, se levanta todo: la camioneta desaparece y en el pueblo nadie tiene de qué hablar.",
  ],
  resena: [
    "Medina estudia al crítico: qué come, a quién sigue, qué le importa. Lo que más cuida es la fama de insobornable que vende.",
    "Lamponne monta una productora de televisión con oficina, credenciales y una cámara. Ravenna se hace pasar por la productora de un programa de cocina que lo quiere de jurado, siempre que su nombre esté limpio.",
    "Primero lo invitan a un casting en la oficina. Después, Santos, que hace de dueño del canal, le pregunta en confianza si hay algo en su pasado que pueda salir al aire, porque la producción revisa todo. El crítico, para quedarse con el programa, publica por su cuenta un video desdiciéndose de lo de Hugo y anuncia que nunca cobra reseñas. Lamponne graba y Medina sigue las redes.",
    "Si sospecha, el programa se posterga y le queda la duda. Al final la productora desaparece, el teléfono da ocupado y el crítico no se entera nunca de que no había programa.",
  ],
  club: [
    "Medina investiga a la constructora y al presidente: el boleto, los votos de la comisión directiva y las otras obras que la empresa tiene en el barrio.",
    "Lamponne arma la oficina de una fundación de patrimonio, con papeles, sello y credenciales. Ravenna se presenta como inspectora de patrimonio histórico y visita la sede para catalogarla: el edificio podría quedar protegido.",
    "Primero, a la constructora le llega un informe con membrete que dice que la sede está en trámite de protección; como no quiere escándalos, se baja del boleto. Después, Santos se hace pasar por abogado de la constructora y le hace saber al presidente que la empresa le va a pedir cuentas a él por lo que prometió. Antes de la asamblea, el presidente renuncia por motivos personales.",
    "Si alguien pregunta por la inspectora, hay un teléfono que atiende Lamponne. Al final se levanta todo, no queda rastro, y Marta sigue dando clases en la misma sede.",
  ],
  poliza: [
    "Medina averigua todo sobre el gerente de siniestros: cuánto cobra de premio, a quién le rinde cuentas y qué podría hacerle perder el puesto.",
    "Lamponne monta una consultora de auditoría del sector seguros, con oficina, credenciales y formularios con membrete. Ravenna se hace pasar por la auditora que manda la reaseguradora, la empresa que le cubre las espaldas a la aseguradora.",
    "Primero, la auditora pide revisar los reclamos rechazados por la cláusula de la página catorce. Después le avisa al directorio que, si siguen rechazando por esa cláusula, la reaseguradora deja de cubrirlos. El gerente, para no perder el premio ni el puesto, paga el siniestro de Rosa entero esa misma semana y la cláusula sale de las pólizas nuevas. Santos maneja los tiempos para que Rosa reabra este mes.",
    "Si el gerente sospecha, la auditoría se posterga y deja un informe por escrito. Al final se cierra la oficina, el teléfono no atiende más y nadie se entera de que hubo un operativo.",
  ],
  prueba: [
    "Medina investiga al representante: a cuántas familias les vendió la prueba, a qué club dice que las manda y adónde va la plata.",
    "Lamponne monta la oficina de un club español que busca socios en la Argentina, con credenciales, camisetas y una cámara. Ravenna se hace pasar por la directora de captación del club, que viene a cerrar un acuerdo con representantes serios.",
    "Primero, la directora le ofrece al representante la exclusividad de las pruebas en España, siempre que su nombre esté limpio: el club revisa a cada familia que le traen. Después, Santos, que hace del presidente del club, le avisa que hay quejas de padres de su lista y que con eso no se firma nada. El representante, para quedarse con el negocio, le devuelve la plata a Graciela y a las otras familias esa misma semana y deja de vender pruebas.",
    "Si el representante sospecha, el acuerdo se posterga y le queda la duda. Al final se cierra la oficina, el teléfono no atiende más y el pibe no se entera nunca de que hubo un operativo.",
  ],
  cancion: [
    "Medina averigua todo sobre el cantante: quién le escribe las canciones, cuánto factura la productora con la chacarera y a quién le teme. Lo que más le importa es su fama de autor: un escándalo de plagio antes de Cosquín le cuesta el festival.",
    "Lamponne arma una productora de documentales con oficina, credenciales, cámaras y un micrófono de jirafa. Ravenna se hace pasar por la directora de un documental sobre la música de las escuelas de provincia y Santos hace de un coleccionista de cassettes que encontró, en una feria de Tandil, una grabación de 1987 con alumnos cantando la chacarera.",
    "Primero, la directora le pide una entrevista al cantante para el documental. Después, frente a la cámara, le hace escuchar el cassette como un hallazgo emocionante y le pregunta quién es esa maestra. El cantante, que sabe que la grabación va a salir igual, prefiere quedar como el que la homenajea: el día de Cosquín la nombra en el escenario como la autora y la productora le firma los derechos a Norma esa misma semana.",
    "Si el cantante sospecha, el documental se posterga y el cassette queda en manos del coleccionista, que alcanza para que dude. Al final se levanta todo, la productora desaparece y Norma no sale en ninguna pantalla.",
  ],
  consorcio: [
    "Medina averigua todo sobre el administrador: cuántos edificios maneja, quién está detrás de la empresa de las facturas y qué es lo que más cuida. Lo que más le importa es crecer: hace años que quiere administrar torres grandes y no lo dejan entrar.",
    "Lamponne arma la oficina de una administradora grande que compra carteras de edificios, con credenciales, carpetas con membrete y una sala de reuniones. Santos se presenta como el dueño, que busca administradores chicos para sumar a su empresa, y Ravenna hace de la auditora que revisa los números de cada edificio antes de firmar.",
    "Primero, Santos le ofrece al administrador sumarlo a la empresa con veinte torres nuevas, siempre que sus edificios pasen la auditoría. Después, la auditora le avisa que la terraza de Almagro no cierra: o devuelve lo cobrado de más, o no hay trato. El administrador, para no perder el negocio de su vida, devuelve la plata a cada departamento como un error de facturación y deja el edificio a la semana, con la excusa de que se va a administrar torres.",
    "Si el administrador sospecha, la auditoría se posterga y le queda la duda de quién más lo está mirando. Al final se cierra la oficina, el teléfono no atiende más y Elsa nunca queda como la que armó el lío.",
  ],
  kilometros: [
    "Medina averigua todo sobre el dueño de la agencia: con quién trabaja, quién le baja los kilómetros y qué es lo que más cuida. Lo que más le importa es la fama: se jacta en el barrio de que nunca le vendió un auto malo a nadie, y sueña con que una automotriz le dé la concesión oficial.",
    "Lamponne arma la oficina de una automotriz que busca concesionarios en el sur del conurbano, con credenciales, folletos con membrete y una camioneta ploteada. Santos se presenta como el gerente regional que recorre agencias chicas para elegir una, y Ravenna hace del inspector técnico que revisa cada auto del salón antes de firmar.",
    "Primero, un conocido del dueño le presenta al gerente, que le ofrece la concesión siempre que la agencia pase la inspección. Después, el inspector le muestra que tres autos del salón tienen el tablero tocado y que la automotriz no firma con nadie que tenga un reclamo abierto. El dueño, para no perder la concesión de su vida, le devuelve la plata a Matías como un gesto comercial, firma que no va a vender más autos tocados y despide al que bajaba los kilómetros.",
    "Si el dueño sospecha, la inspección se posterga y le queda la duda de quién más lo está mirando. Al final se levanta la oficina, la camioneta desaparece y Matías nunca aparece como el que lo denunció.",
  ],
  egresados: [
    "Medina averigua todo sobre el dueño de la agencia: cuántos cursos tiene vendidos para el año que viene, adónde fue la plata de quinto B y qué es lo que más cuida. Lo que más le importa es el negocio grande: hace años que quiere quedarse con los viajes de todas las escuelas de un distrito, y para eso necesita un aval que no consigue.",
    "Lamponne arma la oficina de una cadena de hoteles de Bariloche que busca agencias para sus temporadas de egresados, con credenciales, folletos con membrete y una maqueta del hotel nuevo. Santos se presenta como el gerente comercial de la cadena, y Ravenna hace de la auditora que revisa las cuentas y los reclamos de cada agencia antes de firmar.",
    "Primero, un conocido del dueño le presenta al gerente, que le ofrece la exclusividad del hotel para los próximos tres años siempre que la agencia pase la auditoría. Después, la auditora le avisa que hay un curso de Lanús con el viaje pago y sin hotel, y que la cadena no firma con nadie que deje pibes en tierra. El dueño, para no perder el negocio de su vida, hace el viaje de quinto B en la fecha prometida, con el hotel que la cadena le consigue, y firma que ningún curso sale sin hotel confirmado.",
    "Si el dueño sospecha, la auditoría se posterga y le queda la duda de quién más lo está mirando. Al final se cierra la oficina, el teléfono no atiende más y los pibes vuelven de Bariloche sin que nadie les cuente que hubo un operativo.",
  ],
  deposito: [
    "Medina averigua todo sobre el dueño: cuántos departamentos tiene, a cuántos inquilinos les retuvo el depósito y qué es lo que más cuida. Lo que más le importa es vender: quiere desprenderse de los seis departamentos juntos y retirarse, y hace un año que no aparece un comprador que le pague lo que pide.",
    "Lamponne arma la oficina de un fondo de inversión que compra departamentos chicos para alquilarles a estudiantes, con credenciales, carpetas con membrete y una sala de reuniones con vista al parque. Santos se presenta como el gerente del fondo, y Ravenna hace de la auditora que revisa cada contrato y cada reclamo de los inquilinos antes de firmar.",
    "Primero, un conocido del dueño le presenta al gerente, que le ofrece comprarle los seis departamentos juntos siempre que pasen la auditoría. Después, la auditora le avisa que hay una inquilina de Caballito con el depósito retenido sin recibo de ningún arreglo, y que el fondo no compra nada con un reclamo abierto. El dueño, para no perder la venta de su vida, le devuelve el depósito entero a Lucía con una nota de disculpas y firma que, de ahí en más, cada depósito se devuelve contra un inventario firmado al entrar.",
    "Si el dueño sospecha, la auditoría se posterga y le queda la duda de quién más lo está mirando. Al final se cierra la oficina, el teléfono no atiende más y Lucía se vuelve a Corrientes con su plata sin que nadie sepa que hubo un operativo.",
  ],
  cuadro: [
    "Medina averigua todo sobre el marchand: a cuántas familias les compró en el último año, qué remates tiene anotados y qué es lo que más cuida. Lo que más le importa es entrar en el mercado de afuera: hace años que quiere venderle a un coleccionista europeo y ninguno le contesta.",
    "Lamponne arma la oficina de una fundación suiza que compra pintura argentina para un museo nuevo, con credenciales, catálogos con membrete y una sala con tres cuadros de verdad prestados. Santos se presenta como el enviado de la fundación, y Ravenna hace de la perito que revisa el origen de cada obra antes de que el museo firme.",
    "Primero, un conocido del marchand le presenta al enviado, que le ofrece comprar el cuadro antes del remate por el doble de la base y sumar otras obras suyas al museo. Después, la perito le avisa que la obra salió de una sucesión hace tres meses y que la fundación no compra nada sin la conformidad escrita de la familia por el precio justo. El marchand, para no perder la venta de su vida, le paga a Inés lo que el cuadro vale, consigue su firma y se compromete por escrito a tasar con un perito independiente cada compra a una familia de luto.",
    "Si el marchand sospecha, la compra se posterga por un trámite de la aduana suiza y le queda la duda de quién más lo está mirando. Al final se cierra la oficina, el teléfono no atiende más y el cuadro sale a remate como estaba previsto, sin que nadie sepa que hubo un operativo.",
  ],
};

/** El operativo modelo de un caso, en párrafos. Vacío si el caso no tiene. */
export function modeloDe(casoId: string): string[] {
  return modelos[casoId] ?? [];
}
