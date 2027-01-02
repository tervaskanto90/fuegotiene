# Fuego tiene?

Sitio para ver Los Simuladores desde archivos propios. Se entra sin
contraseña: el juego es la puerta, y los capítulos se abren cuando alguien
arma un operativo que salga bien. Next.js 15 (App Router) en Vercel, videos
en Cloudflare R2. Sin base de datos.

El dueño del proyecto no puede instalar nada en su compu: ni Node, ni git,
ni ffmpeg. Todo lo que él hace pasa por pantallas: Vercel, Cloudflare y
Cyberduck. Cada decisión de este repo tiene que sostener eso. Si una tarea
"requiere correr algo en su máquina", está mal planteada.

## Invariantes de arquitectura

Estas cosas son decisiones tomadas, no defaults. Si vas a cambiar alguna,
avisá antes en vez de hacerlo al pasar.

**El sitio no puede costar plata.** No llama a ninguna API paga y no hay que
dejarlo así por descuido: es la condición para que exista. El desenlace del
juego lo escribe `lib/simulacro.ts`, código local y determinista. Hubo una
versión que se lo pedía a Claude cuando había una clave cargada, y se sacó
—junto con la dependencia— el día que el sitio pasó a ser público: entra
cualquiera con el link y cada partida se le facturaba al dueño. Si alguna vez
vuelve, tiene que venir con algo que la haga imposible de gastar sin querer
(un tope duro del lado del proveedor, o sólo para el dueño), no con un
contador en memoria. Lo mismo vale para cualquier otro servicio con factura:
esto se banca con el plan gratis de Vercel y el de R2, que no cobra por lo
que se baja.

**El video nunca pasa por Vercel.** `/api/stream/[id]` firma una URL de R2 y
devuelve un 302. El navegador le pide los bytes directo a R2. Convertir esa
ruta en un proxy (leer el objeto y devolverlo en el response) rompe los Range
requests, mata el seek de la barra y quema ancho de banda de Vercel. Es el
error más fácil de cometer acá. Las dos excepciones leen pedazos, no el
video: `/api/estado/[id]` lee la cabecera y el índice para el diagnóstico, y
`/api/arte/[id]` lee unos MB alrededor de un cuadro para generar la portada.

**El video no se puede blindar, y conviene saber hasta dónde llega lo que hay.**
El navegador tiene que bajar los bytes para mostrarlos: cualquiera con las
herramientas de desarrollador saca la URL firmada y se guarda el archivo.
Impedirlo de verdad requiere DRM, que cuesta plata y está fuera de la mesa. Lo
que sí está cerrado es el camino de un clic: el `<video>` va con
`controlsList="nodownload …"`, `disablePictureInPicture` y
`disableRemotePlayback`, no se arrastra, y lleva `pointer-events: none` con
`-webkit-touch-callout: none`, así que ni el botón derecho ni el toque largo
ofrecen guardarlo (los clics los recibe el contenedor, que es quien maneja
todo). Además `/api/stream/[id]` mira `Sec-Fetch-Dest` y rechaza los pedidos
que dicen `document`, `iframe` u `object`: la URL sirve para que la pida un
`<video>`, no para pegarla en la barra de direcciones. Los navegadores que no
mandan ese dato pasan igual — no se rechaza a ciegas. **Lo que no se hace es
tocar la URL firmada**: se probó agregarle `response-content-disposition` y se
sacó porque no está verificado que R2 lo acepte, y un parámetro que R2 rechace
deja a todo el mundo sin video.

**Las subidas tampoco pasan por Vercel.** `/subir` pide a `/api/subir` una
URL firmada de PUT y el navegador manda el archivo directo a R2. Para eso el
bucket necesita una política CORS que nombre al sitio; la página la genera.
Sin esa política, la subida falla en el navegador y la página lo explica.

**El video se pide con `crossorigin="anonymous"`, con retroceso.** Es lo que
permite dibujar un cuadro en un canvas: pasado cierto punto del capítulo, y
una sola vez por visita, el reproductor captura una portada si ese capítulo
no tiene. Exige que el bucket tenga la política CORS (la misma de `/subir`).
Si no la tiene, la primera carga falla y el reproductor vuelve a pedir el
video sin CORS: se ve igual, sólo que esa captura no sale. No saques ese
retroceso. Las portadas que genera el servidor con ffmpeg no dependen de
esto.

**Los subtítulos sí pasan por Vercel, a propósito.** `/api/stream/[id]/sub`
lee el .vtt de R2 y lo devuelve. Un `<track>` sólo acepta archivos del mismo
origen (o con CORS), así que un redirect a R2 lo bloquearía en silencio. Son
decenas de KB: no es la excepción que confirma la regla, es otra regla.

**La sesión se valida dos veces, a propósito.** El middleware la chequea, y
`/api/stream/[id]` la vuelve a chequear por su cuenta. Es redundante porque
esa ruta es la única que expone URLs firmadas y no queremos que dependa de
que el middleware se haya ejecutado. No la "limpies".

**Al sitio se entra sin nada y los capítulos se ganan jugando.** No hay
contraseña ni registro: quien abre la dirección ve el juego y el origen. Los
capítulos y el expediente se abren cuando arma un operativo que saca 70 sobre
100 o más. `/juego` no es un adorno al costado: es la puerta, y la primera
pantalla que ve cualquiera.

Lo decide el servidor con `evaluarPlan`, que es determinista, y nunca el
navegador: si el puntaje dependiera del cliente, cualquiera pediría 100. Lo
que acredita
haber pasado es el "pase", una cookie firmada con el mismo HMAC de la sesión
(`lib/auth.ts`). **El pase vale por sí mismo, sin sesión**: es lo que deja
entrar a alguien que llegó sin ningún código. Lleva adentro un id —el del
código si entró con uno, o uno anónimo— que sirve para anotarlo, no para
validarlo. El middleware lo mira en cada pedido, y `/api/stream/[id]` lo
vuelve a mirar por su cuenta.

Si vas a tocar `lib/simulacro.ts`, tené presente que los puntajes son una
puerta: bajarle el puntaje a un plan bueno deja gente afuera.

**Tres niveles, y el de abajo es cualquiera.** Quien llega sin nada juega
para entrar. Los códigos de `CODIGOS_LIBRES` se saltean el juego, y nada más.
Los de `CODIGOS_DUENO` además entran a `/estado` y `/subir`: mirar el bucket y
escribir en él es del dueño del sitio, no de cualquiera que gane el juego.
Cada nivel implica el de abajo, y estar nombrado en cualquiera de las tres
variables alcanza para entrar con código: `leerConfig` las suma. **Ninguna es
obligatoria**: un sitio sin un solo código anda perfecto, que es el caso
normal ahora. Lo único que no puede faltar es `SESSION_SECRET`, que firma el
pase.

Las listas `PUBLICAS` y `SOLO_DUENO`, y la decisión que el middleware aplica
(`decidirPuerta`), viven en `lib/puerta.ts`, con tests en
`tests/puerta.test.ts`: si una ruta nueva tiene que entrar sin pase (como el
manifest), se agrega ahí y se prueba ahí. `/api/subir` y `/api/estado` lo
vuelven a chequear por su cuenta, porque una firma de escritura sobre el
bucket no depende de que el middleware haya corrido. `/api/estado/[id]` queda
afuera de esa lista a propósito: es el diagnóstico de un capítulo y el
reproductor lo usa para explicar por qué un video no anda, en la pantalla de
cualquiera. Las rutas de API resuelven todo esto con `quienPide` de
`lib/pases.ts`, que devuelve `{ entra, dueno }`.

**No hay base de datos.** No hay cuentas ni registro: la mayoría de la gente
entra sin identidad ninguna. Los códigos que existen salen de variables de
entorno, y la cookie guarda un hash del código, no el código: sacar un código
de la variable desloguea a esa persona en el acto. El
progreso de reproducción vive en el `localStorage` de cada navegador; para
llevarlo a otro, el pie de la portada arma un link con el progreso en el
fragmento (`/#lleva=…`, que nunca llega al servidor) y del otro lado se suma
sin borrar nada (`lib/llevar.ts`, `components/Llevar.tsx`). El pase no
viaja: allá se gana el juego de nuevo. Lo
compartido entre navegadores son dos JSON chicos que viven en el bucket al
lado de los videos y que el sitio lee y reescribe enteros: `marcas.json`, que
anota qué capítulos ya tienen portada, y
`pases.json`, el registro de quiénes ganaron el juego y con cuánto. Para
quien entró con código sirve además para no hacerlo jugar de nuevo desde otro
navegador; para el resto es la bitácora, acotada a `MAX_PASES` porque el
archivo se lee y reescribe entero (`lib/marcas.ts`,
`lib/puerta.ts`, `lib/pases.ts`, `lib/almacen.ts`). Las portadas son JPEG de ~50 KB en
`art/<id>.jpg`, capturados por el reproductor. Si algo parece necesitar una
tabla, primero replanteá el feature.

**Los .mp4 no entran nunca al repo.** Están en `.gitignore`. Las dos
excepciones, chicas y explícitas, son `public/demo/muestra.mp4` (135 KB) y
los archivos de prueba de `tests/fixtures/` (unos 30 KB cada uno).

## Cómo suben los archivos

El dueño del proyecto sube desde el panel de Cloudflare (hasta 300 MB por
archivo), desde la página `/subir` del sitio (sin límite, con CORS en el
bucket) o con **Cyberduck**. Ver `SUBIR-CON-CYBERDUCK.md`, y `PASOS.md`
para el recorrido entero desde cero.

`scripts/upload.mjs` y `scripts/prepare-videos.mjs` siguen en el repo y
sirven para quien sí tenga Node y ffmpeg, pero no los propongas como camino
principal.

**No des por sentado que ffmpeg está disponible.** Para saber si un archivo
hace falta convertirlo no se corre ffprobe: se sube uno solo con Cyberduck y
se mira `/estado`. Si hay que convertir, lo hace el workflow **Convertir
capítulo** (`.github/workflows/convertir.yml`) en una máquina de GitHub:
baja el archivo del bucket, respalda el original en `originales/`, lo pasa a
H.264 + AAC con `+faststart` y lo sube con el mismo nombre. El dueño lo
dispara desde la pestaña Actions con el nombre del archivo.

## La página /estado reemplaza a ffprobe

`/estado` primero prueba el bucket con un listado corto (`/api/estado`) y
distingue credenciales rechazadas, bucket inexistente y archivos subidos con
nombres que no coinciden con ningún capítulo. Después revisa cada capítulo
(`/api/estado/[id]`). Para cada uno dice si el archivo
está, cuánto pesa, qué códecs trae y si el navegador lo va a reproducir. Lo
hace `lib/mp4.ts`: lee el archivo con pedidos parciales (la cabecera y el
índice `moov`, un par de MB como mucho, nunca el video entero) y entiende
las cajas del mp4. Detecta:

- **Audio AC-3, E-AC-3 o DTS.** Chrome no los reproduce. Se ve la imagen,
  no se escucha nada, la consola no dice nada. Veredicto `sin-audio`.
- **`moov` al final del archivo** (sin `+faststart`). El navegador se baja
  el capítulo entero antes de mostrar el primer cuadro. Veredicto
  `arranque-lento`.
- **Contenedores que el navegador no abre**: .avi, .mkv, .wmv, .mpg, .ts y
  .flv. Y video que no
  decodifica: MPEG-4 parte 2 (DivX/Xvid), H.264 de 10 bits. Veredicto
  `no-reproducible`.

El reproductor usa lo mismo: si un video falla, consulta `/api/estado/[id]`
y muestra el motivo en palabras en lugar de un cuadro negro.

Si aparece un reporte tipo "no anda el video", mandá a `/estado` antes de
tocar código.

**Sin R2 configurado, el sitio anda igual.** `lib/r2.ts` detecta que faltan
las variables y `/api/stream/[id]` redirige a `public/demo/muestra.mp4`, un
clip de 20 s con cronómetro y un tic por segundo. Sirve para probar login,
seek, progreso y navegación sin subir nada. Se apaga solo en cuanto aparecen
las cuatro variables: no hay un flag que prender.

## Las secciones y el menú

El menú tiene cuatro: **capítulos** (`/`), **el expediente** (`/expediente`),
**el juego** (`/juego`) y **el origen** (`/origen`). "capítulos" y "el
expediente" llevan un candado al lado hasta que la persona gana el juego, y
los enlaces siguen vivos a propósito: quien los toca cae en `/juego`, que
explica el trato. Eso enseña la regla mejor que un enlace muerto. "salir"
aparece sólo si hay una sesión que cerrar, o sea casi nunca.

`/subir` y `/estado` **no están en el menú a propósito**: los 24 capítulos ya
están cargados y son pantallas de mantenimiento. No se borraron: el dueño
llega escribiendo la dirección, y el reproductor le enlaza a `/estado` cuando
un video falla. Al resto el middleware lo devuelve a los capítulos.

La sección de lectura se llamaba `/serie`. El nombre daba a entender que los
capítulos estaban ahí, así que pasó a **el expediente**, con un redirect
permanente en `next.config.ts` para que no se rompa ningún enlace guardado.
Si se vuelve a renombrar, son tres lugares: la carpeta de `app/`, el `href`
de `components/Cabecera.tsx` y ese redirect.

`/origen` cuenta por qué existe el sitio: alguien buscó la serie en las
plataformas que paga, no estaba en ninguna, y la subió a un bucket. El texto
vive entero en `lib/origen.ts`, en nueve capítulos numerados, y la página
sólo lo pone en pantalla. **Se mantiene al día con lo que el sitio es**: tuvo
una versión que todavía hablaba del código por persona cuando esa puerta ya
no existía. Si cambia algo grande —la puerta, lo que cuesta, cómo suben los
archivos—, el relato se toca en el mismo commit. El tono es contenido: la épica sale de los hechos,
no de los adjetivos. El acento ladrillo va una sola vez, en la última frase
(`.relato__cierre`, marcado desde el componente: un `:last-child` no sirve
porque cada capítulo va envuelto en su propio `Revelar`). Debajo del relato, un
pie sin ladrillo dice adónde seguir (`.relato__sigue`): sin pase, "armar un
operativo" con el mínimo; con pase, "ir a los capítulos" (un `<a>`, como en
el juego). En el teléfono la página mide unos 6300 px y terminaba en nada.

## Comandos

```bash
npm run dev                      # local en :3000
npm run build                    # verificar que compila antes de deployar
npm test                         # tests de auth, puerta, r2, mp4, marcas, simulacro, serie, reparto, progreso, llevar y episodes.json
npm run prepare-videos -- <dir>  # ffmpeg: normaliza, cuadros, srt->vtt (requiere ffmpeg)
npm run upload -- ./listos       # sube a R2 con multipart (requiere las variables)
npm run demo                     # regenera public/demo/muestra.mp4 (requiere ffmpeg)
```

Para probar en local hacen falta `SESSION_SECRET` (32 caracteres o más) y
`ACCESS_CODES` en `.env.local`. Sin eso el login rechaza todo y `/entrar`
explica qué falta. Ver `.env.example`.

## Mapa

```
lib/site.ts               nombre del sitio y bajada. Un solo lugar.
lib/auth.ts               HMAC con Web Crypto. Anda en Edge (middleware) y en
                          Node (routes): nada de node:crypto. Lee y valida las
                          variables y explica qué falta.
lib/r2.ts                 firma de URLs y pedidos a R2 con aws4fetch
lib/mp4.ts                lector de cajas mp4: códecs, moov, veredicto
lib/episodes.ts           lee data/episodes.json, helpers de navegación y formato
lib/progress.ts           localStorage + hook useProgreso
middleware.ts             puerta de acceso, corre en Edge. Lee las cookies y
                          aplica decidirPuerta() de lib/puerta.ts
app/manifest.ts           manifest para "agregar a la pantalla de inicio";
                          íconos PNG en public/iconos/ y app/apple-icon.png,
                          generados de app/icon.svg. Sin service worker.
app/opengraph-image.png   la tarjeta que muestran WhatsApp, Telegram e
                          iMessage al pegar el link (1200×630, estática, con
                          su .alt.txt al lado). Next la enlaza solo desde el
                          <head>; los textos de la tarjeta salen de lib/site.ts.
app/error.tsx             la pantalla rota: reemplaza el cartel en inglés de
                          Next cuando una página tira un error de JavaScript.
                          Cliente, sin Cabecera (lee cookies en el servidor):
                          wordmark, qué pasó, "probar de nuevo" e "ir al inicio".
                          Los errores del video no pasan por acá.
app/page.tsx              portada (server) -> Biblioteca (client)
app/entrar/page.tsx       login. Form HTML común, sin JS obligatorio.
app/ver/[id]/page.tsx     reproductor
app/expediente/page.tsx   el expediente: legajos, método y Szifrón. Arriba,
                          "saltar a" con anclas sin JS a sus cinco secciones
                          (.seccion--ancla: 14 px más de scroll-margin que la
                          temporada, por el corrimiento de Revelar)
app/origen/page.tsx       el origen: por qué existe el sitio
app/juego/page.tsx        el simulacro -> Juego (client)
app/estado/page.tsx       mantenimiento: estado de cada archivo. Fuera del menú.
app/subir/page.tsx        mantenimiento: subida al bucket. Fuera del menú.
app/api/subir             firma una URL de PUT para un nombre válido
app/api/marcas            lee marcas.json (qué capítulos tienen portada).
                          Sólo GET: la única escritura es la de /api/arte.
app/api/arte/[id]         portada JPEG: la devuelve (GET) o la guarda (POST)
app/api/simulacro         evalúa el plan del juego. Local: no sale a internet.
lib/serie.ts              datos de la serie, los cuatro y Szifrón. Escrito, no copiado.
lib/reparto.ts            quién actuó en cada capítulo + las caras que vuelven
data/reparto.json         463 nombres, de la lista de Wikipedia. Datos, no texto.
lib/origen.ts             el relato de por qué existe el sitio. Cinco capítulos.
lib/simulacro.ts          casos del juego + motor que puntúa y narra
lib/modelos.ts            "cómo lo armaría Santos": un operativo modelo por caso,
                          que se abre en el desenlace sólo si el plan pasó ese
                          caso. Cada uno saca 100 (tests/modelos.test.ts)
lib/compartir.ts          el texto para compartir un resultado del juego (caso y
                          puntaje, nunca el plan) y compartir(): hoja del sistema
                          o portapapeles
lib/llevar.ts             el progreso en un link: empacar(), desempacar() y
                          juntar() (gana lo más adelantado; nunca borra un visto)
lib/mejores.ts            el mejor puntaje de cada caso, en el localStorage de
                          ese navegador (ft.mejores). Sólo un recordatorio: el
                          pase lo decide el servidor.
lib/puerta.ts             las reglas de la puerta: cuánto hay que sacar, cómo
                          se anota y qué pide cada ruta (decidirPuerta).
                          No importa nada: se testea solo.
lib/pases.ts              pases.json en el bucket, el estado para las páginas
                          y quienPide() para las rutas. La parte de la puerta
                          que necesita Node.
lib/cuadro.ts             ffmpeg: saca un cuadro del video para la portada
lib/marcas.ts             forma de las anotaciones y validación. Sin intro:
                          se fue con el panel que era el único que la ponía
lib/almacen.ts            bucket o carpeta temporal (modo demo)
app/api/entrar            valida el código y pone la cookie
app/api/salir             cierra la sesión. No toca el pase del juego.
app/api/stream/[id]       firma la URL de R2 y redirige (302)
app/api/stream/[id]/sub   subtítulos .vtt, devueltos desde acá
app/api/estado            prueba el bucket y lista los archivos sueltos
app/api/estado/[id]       HEAD + lectura parcial del archivo -> JSON
components/Biblioteca.tsx destacado (con "con Gimena Accardi, Jorge D'Elía y Luis
                          Machín · los 17 del reparto": conQuien() de
                          lib/reparto.ts, armado en app/page.tsx para no mandar
                          el reparto entero al navegador; el enlace abre ese
                          capítulo en /expediente#reparto-s01e03 con
                          components/AbrirAncla.tsx), "marcar como visto" y su "deshacer",
                          que repone la posición exacta: conPrevio() en
                          lib/progress.ts), "también quedaron a medias" (hasta
                          cuatro más, de aMedias()) + grilla por temporada,
                          con "ir a la temporada 2" en la cabeza de la 1 (un
                          ancla común; scroll-margin por la cabecera fija).
                          Con los 24 vistos, "ver uno cualquiera" en lugar del
                          destacado (unoCualquiera() en lib/progress.ts).
                          Arriba de las temporadas, "todos / los que me faltan"
                          (aria-pressed), sólo si hay vistos y faltantes; se
                          acuerda en ft.filtro (filtroVigente() en lib/progress.ts).
                          Al lado, "te quedan 12 h 13 min de serie": lo que falta
                          de los a medias más los que no se empezaron
                          (cuantoFalta() en lib/progress.ts, horasTexto())
                          Con "los que me faltan" prendido, la cabeza de cada
                          temporada dice "faltan 2 · 1 h 38 min" en vez de "13
                          capítulos, 11 vistos" (cuentaTemporada() en
                          lib/episodes.ts; corto: entra a 320 px)
                          Al pie de cada temporada, "marcar los 13 como vistos"
                          (o "los 10 que faltan") para quien ya la vio en otro
                          lado, con "deshacer" que repone cada posición
                          (conVistos()/conPrevios() en lib/progress.ts)
components/Llevar.tsx     "seguir en otro lado" al pie de la portada (copia o
                          comparte el link) y Recibido, el aviso de lo que llegó
                          arriba de la portada o de /juego (adonde cae quien no
                          tiene pase: el 307 conserva el fragmento)
components/Tarjeta.tsx    una tarjeta de capítulo; si está vista, dice cuándo ("visto
                          ayer", "visto el 18 nov": vistoElTexto() en lib/episodes.ts,
                          con el `en` de ft.progreso, la última vez que se miró);
                          si quedó a medias, debajo del título dice cuánto queda
                          en vez de cuánto dura ("11 abr 2002 · quedan 39 min",
                          metaTarjeta(), en partes que no se cortan por dentro)
components/Arte.tsx       imagen del capítulo o trama con el número
components/Reproductor.tsx reproductor a pantalla entera: controles propios,
                          progreso, siguiente, errores. Sin panel de ajustes.
                          Al terminar el 2x11 dice cuántos faltan en ese
                          navegador y ofrece el primero (sinVer()); si vio los
                          24, "ver uno cualquiera". Si el que sigue ya está
                          visto, la capa lo dice y ofrece el próximo que falta
                          (proximoDespues()); la cuenta regresiva no cambia
components/Iconos.tsx     íconos SVG del reproductor
components/Expediente.tsx las cuatro fichas y el legajo que se abre
components/Reparto.tsx    las caras que vuelven + el reparto por capítulo
                          (cada <details> con id reparto-<id>; AbrirAncla lo
                          abre si la dirección trae ese ancla)
components/BuscarReparto.tsx "buscar un nombre" arriba del reparto por capítulo:
                          actor o personaje, sin acentos ni apóstrofos, hasta
                          ocho resultados con sus capítulos (DondeAparece).
                          buscarEnReparto() en lib/reparto.ts. Todo en el
                          navegador: no pide nada a ningún lado
components/DondeAparece.tsx en qué capítulos aparece cada cara (enlaces al
                          reproductor; en menta los ya vistos en ese navegador)
                          y, si ya vio alguno, el próximo que le falta con su
                          botón (proximoSinVer() en lib/progress.ts)
components/Juego.tsx      el juego: caso, plan y desenlace
components/Revelar.tsx    deja aparecer una sección cuando entra en pantalla
components/Estado.tsx     tabla de /estado, revisa de a tres
components/Subida.tsx     cola de subidas con progreso y ayuda de CORS
components/Cabecera.tsx   wordmark, secciones, salir
data/episodes.json        títulos, fechas, duraciones, keys de R2
scripts/                  Node (.mjs), opcionales; r2.mjs y convertir.mjs
                          los usa el workflow de GitHub Actions
.github/workflows/        "Convertir capítulo": ffmpeg en GitHub, sin instalar
                          nada; secretos R2_* del repo
tests/                    node --test, con fixtures generados con ffmpeg
```

**Los scripts van en Node, no en bash.** Se corren en Windows tanto como
en Mac. Si agregás uno, seguí con `.mjs` y `spawnSync`, y respetá las
variables `FFMPEG` y `FFPROBE` para quien tenga ffmpeg portable
(`scripts/_ffmpeg.mjs` ya lo resuelve).

## Diseño

La dirección está tomada y no es un clon de Netflix. Si agregás pantallas,
seguí estos tokens en vez de inventar otros. Están todos arriba de
`app/globals.css`.

```
--ink    #0d1f26   fondo, azul petróleo (no negro)
--ink-2  #142c35   superficies levantadas
--line   #26505c   bordes
--line-2 #3b7386   bordes en hover
--bone   #e8e2d4   texto principal, color papel
--muted  #8aa0a5   texto secundario
--brick  #c1544a   acento. Solo lo que se puede tocar.
--brick-texto #e06d63 ladrillo como texto chico sobre --ink-2 (la etiqueta
                   del caso): --brick-2 ahí no llega a 4,5:1 de contraste.
--mint   #7fb09c   progreso y "visto". Nada más.
```

Tipografía: Archivo y Archivo Narrow, de Omnibus-Type, fundición de Buenos
Aires. Están alojadas en `app/fonts/` (woff2, licencia OFL al lado) para que
el build no dependa de la red. Narrow solo para números y teclas. No
agregues una tercera familia.

Reglas que ya se aplicaron y conviene sostener: el acento ladrillo se usa en
un solo lugar por pantalla (el botón principal), los radios son de 3 px en
todo, y **la tarjeta no se mueve en hover**: cambian el borde, el fondo y el
brillo, y la imagen de adentro hace un zoom lento sin correr la grilla. El
wordmark va en caja baja: es una frase hablada, no una placa.

**El reproductor** (`/ver/[id]`) no tiene cabecera ni márgenes: ocupa la
ventana entera, fondo negro, con controles propios sobre el video que se
esconden a los 3 s con el mouse y a los 5 s con el dedo (`.cine`). Reanuda
solo desde el progreso guardado, sin decir nada, y arranca solo si el
navegador lo permite; si no, muestra el botón grande. Progreso en menta; el
botón ladrillo sólo aparece en las capas de fin de capítulo y de error.

**Encima del video hay lo justo, y eso es una decisión.** Arriba, volver y el
título. Abajo, la barra, el tiempo, el siguiente capítulo, los subtítulos si
los hay y pantalla completa. En el medio, play y ±10. Nada más. Se fueron, en
este orden y por la misma razón:

- el panel detrás de un engranaje (marcar la intro, elegir la portada, la
  lista de teclas): herramientas de mantenimiento puestas donde mira
  cualquiera, y en un teléfono a nadie se le explican las teclas;
- el cartel de "seguís desde 12:41" con su botón para empezar de nuevo: iba
  con `white-space: nowrap` y en un teléfono parado no entraba, se cortaba
  contra los dos bordes. El capítulo reanuda igual, sin decir nada; para
  volver al principio se arrastra la barra;
- el botón de saltear la intro, y con él la marca de intro entera: cuando se
  fue el panel no quedó forma de ponerla, y un dato que nadie puede escribir
  no es un dato. `marcas.json` quedó anotando sólo qué capítulos tienen
  portada, y los archivos viejos que traen el campo lo pierden al reescribirse.

Si algo nuevo quiere vivir sobre el video, que justifique primero por qué no
puede estar en otro lado.

**Lo que ve el sistema operativo** sale de la Media Session API, en el mismo
`Reproductor.tsx`: la pantalla de bloqueo del teléfono, la notificación y la
barra de medios del navegador muestran "1x02 Diagnóstico rectoscópico · Los
Simuladores · temporada 1" con la portada (la capturada si la hay, si no el
ícono del sitio), y los botones de los auriculares, del auto o del teclado
hacen pausar, ±10 y capítulo anterior o siguiente (sólo si existen; si no, el
botón no aparece). La posición se le informa con `setPositionState` al
cargar, al buscar, al pausar y cada vez que se guarda el progreso, así la
pantalla de bloqueo dibuja la barra. Cada acción se registra con `try`, porque
un navegador puede no conocer alguna; sin la API no pasa nada.

**Teléfonos.** Mucha gente entra desde el celular, así que el sitio se revisa
ahí igual que en la compu. Las reglas viven en un bloque al final de
`app/globals.css`, después de todo lo demás a propósito, para que pise sin
pelear con la especificidad.

- **44 px es la medida de lo que se toca.** Vale para los enlaces del menú,
  los botones, los chips de los casos y los capítulos del reparto. La
  excepción son los enlaces en medio de un párrafo: ahí `min-height` parte el
  renglón, así que el área se estira con un `::after` de posición absoluta
  que no ocupa lugar. Y se ven como enlace sin pasarles el mouse: todo
  enlace sin clase dentro de un `<p>` o un `<li>` va subrayado en
  `--line-2` (en la compu "ver los capítulos" de la puerta parecía texto).
- **El menú no parte palabras.** Sin `white-space: nowrap`, "el expediente"
  caía en dos renglones y quedaba ilegible. Y entra en un renglón desde
  360 px aun con los dos candados: abajo de 390 px el espacio entre enlaces
  baja a 10 px. Si se agrega una sección, medir sin pase a 360.
- **Los atajos de teclado siguen funcionando** (espacio, flechas, j/l, m, c, f,
  n, p y 0-9), lo que se sacó es la lista que los mostraba. En una compu se
  descubren solos o no se descubren, y ese era el precio de tener un panel
  abierto para todo el mundo.
- **El reproductor con el dedo.** Un toque trae los controles y el siguiente
  los esconde; dos toques seguidos en un costado saltan 10 segundos, con un
  cartel redondo que dice cuánto. Cuidado con esto, que ya se rompió una vez:
  el `touchstart` prende los controles y el `click` que viene después llega
  unos milisegundos más tarde, así que si los dos escriben el mismo estado el
  toque los prende y los apaga solo — el parpadeo que se veía en el teléfono.
  Por eso el click decide con `visiblesAlTocar`, que es cómo estaban **antes**
  del toque. Los 44 px y los tamaños del reproductor van por `pointer: coarse`
  y no por ancho de ventana: acostado el teléfono mide 844 px y el dedo sigue
  siendo el mismo.
- **Pantalla completa en iPhone.** Safari no pone un `<div>` a pantalla
  completa, sólo el `<video>`, y ahí manda sus propios controles: es el único
  caso donde se le cede la pantalla (`webkitEnterFullscreen`). Si el navegador
  no sabe hacer ninguna de las dos, el botón no aparece — la página ya ocupa
  la ventana entera.
- **La barra del reproductor no entra entera en un teléfono**: ocho botones
  más el tiempo se iban 45 px fuera de la pantalla. Abajo de 700 px se
  esconden play y ±10 (`.cine__boton--tambien-arriba`), que ya están grandes
  en el centro del video, y el volumen, que en un teléfono se maneja con los
  botones del costado. Con el teléfono acostado (dedo, sin hover y menos de
  500 px de alto) se esconden igual aunque la ventana mida 844: antes salían
  repetidos abajo. El alto deja afuera a las tabletas.
- **El título arriba del video, en el teléfono**, corre como un solo texto con
  el número ("2x03 La gargantilla de las cuatro / estaciones"), alineado con
  "capítulos": con flex, un título largo mandaba el número a un renglón propio.
  Dos renglones a 360 y 390 px; tres a 320 sólo con "El pequeño problema del
  gran hombre" (tope de tres, con `line-clamp`).
- **Muescas y barra de gestos**: el layout va con `viewportFit: "cover"` para
  que el fondo llegue al borde, y los márgenes del contenido y los controles
  del reproductor se corren con `env(safe-area-inset-*)`.
- **Lo que cambia tiene que verse.** En `/expediente` las cuatro fichas van
  una abajo de la otra y el legajo queda fuera de la pantalla: al tocar una
  ficha, si la cabeza del legajo no se ve, la página baja hasta ella (debajo
  de la cabecera fija; sin animación con `prefers-reduced-motion`). En la
  compu, con el legajo a la vista, no se mueve nada. Lo mismo en `/juego`:
  los dieciséis chips ocupan ocho renglones y el caso queda abajo, así que al
  tocar uno, si el caso no asoma, la página baja lo justo para que se vean
  su título y el cliente (`ASOMA_CASO`, 200 px) sin perder los chips de
  vista. "otro caso" no pasa por ahí: acomoda la lista por su cuenta.
- **La temporada 2 queda a casi 2000 px** de scroll en la portada, debajo de
  trece tarjetas. La cabeza de la temporada 1 lleva "ir a la temporada 2", un
  ancla sin JS; el `scroll-margin-top` de `.seccion--temporada` la deja
  debajo de la cabecera fija (109 px en el teléfono, 153 a 320 px, donde el
  menú baja de renglón). Si la cabecera cambia de alto, se corrige ahí.
- **`/expediente` mide casi 7000 px** en el teléfono. Debajo de la ficha de la
  serie, "saltar a" lleva a el equipo, el método, las caras, el reparto y
  quién la hizo. Mismo mecanismo que el salto a la temporada 2, con
  `.seccion--ancla`: su `scroll-margin-top` suma los 14 px que `Revelar`
  corre la sección mientras no se ve (si no, el título cae bajo la cabecera).
- **Los casos del juego, en dos columnas.** Abajo de 560 px los chips van en
  una grilla de dos columnas parejas (el título puede partirse, el puntaje a
  la derecha): a lo ancho, nueve chips caían en seis a nueve renglones
  desparejos y empujaban el caso una pantalla más abajo. Con dieciséis casos son ocho
  renglones en cualquier teléfono; un caso nuevo suma medio renglón.
- En `/juego`, "con ctrl + enter también arranca" se esconde con
  `hover: none` y `pointer: coarse`: en un teléfono no hay ctrl.
- `/estado` tiene la única tabla ancha del sitio. Va envuelta en
  `.tabla-ancha`, que scrollea sola en vez de empujar la página entera.

Para revisar: `audit-movil.mjs` recorre todas las pantallas en 360 y 390 px y
marca scroll horizontal, elementos que se salen y todo lo que se toque abajo
de 40 px. `movil2.mjs` hace el recorrido completo con el dedo —entrar, jugar,
ganar, mirar un capítulo— de parado y acostado.

**Movimiento.** `app/template.tsx` se vuelve a montar en cada navegación y
hace entrar la página con un fundido corto (`.pagina`). Ese fundido es
**sólo de opacidad**: una animación de `transform` ahí convierte al
contenedor en bloque contenedor de los elementos `fixed` y le rompe la
pantalla entera al reproductor. Las tarjetas de la
grilla entran escalonadas con la variable `--i`. Las capas del reproductor
aparecen con fundido y desenfoque, y la cuenta regresiva al siguiente
capítulo tiene una barra menta que se vacía en 12 s. Duraciones de 150 a
400 ms, curva `cubic-bezier(0.2, 0.7, 0.2, 1)`, nada rebota. Con
`prefers-reduced-motion` todo se apaga. La cabecera es fija, con fondo
translúcido y desenfoque. Además: la imagen de la tarjeta hace zoom al pasar
el mouse, la portada del destacado respira despacio, las secciones de
`/expediente` y `/origen` aparecen al llegar a la pantalla (`components/Revelar.tsx`, que
muestra igual si no hay IntersectionObserver) y las fases del desenlace del
juego entran escalonadas.

Las imágenes de los capítulos: `Arte.tsx` dibuja siempre la trama diagonal
y el número con CSS. Encima, con fundido, va la portada si existe: la que
el reproductor capturó del video (`/api/arte/[id]`, anotada en
`marcas.json`) o, si alguien corrió `prepare-videos`, la de `public/art/`
del campo `arte`. Las portadas las genera el servidor la primera vez que
alguien las pide (`/api/arte/[id]`, `lib/cuadro.ts`): lee el índice del mp4
para saber la duración, elige un momento (el 12 % del capítulo,
entre 1 y 5 minutos) y le pide ese
cuadro a ffmpeg. ffmpeg viene del paquete `@ffmpeg-installer/ffmpeg`, se deja
fuera del bundle (`serverExternalPackages`) y se incluye en la función con
`outputFileTracingIncludes`. Como ese binario estático no resuelve nombres
de dominio, no se le da la URL de R2: un servidor HTTP mínimo en 127.0.0.1
reenvía los Range firmados por Node. `/estado` tiene un botón que las pide
de a una para ver si alguna falla. Elegir el cuadro a mano desde el
reproductor ya no se puede: estaba en el panel del engranaje, que se sacó.

## El juego (`/juego`)

Te dan un caso, escribís el operativo y se simula cómo sale. El que evalúa es
`lib/simulacro.ts`: detecta en el texto los elementos de un operativo
(estudio previo, personaje, montaje, orden, reparto, salida, contingencia),
descuenta por violencia, por hablarle de frente al otro y por delegar en la
justicia, y arma el relato en cuatro fases. **Es determinista y no usa red**:
la variedad sale de un hash del propio texto, con tres variantes por fase.
Por eso se puede testear como cualquier función.

`/api/simulacro` no sale a internet: recibe el plan, lo evalúa y devuelve el
relato en el mismo pedido, en milisegundos. **El juego nunca se queda sin
respuesta y nunca genera un gasto.**

Al agregar detectores, cuidado con el español: "Santos **arma** el
operativo" no es un arma, y "amena**c**e" no lleva z. Los dos casos están en
los tests.

Las frases del desenlace que nombran al cliente conjugan con `v(uno,
varios)`: los casos con cliente en plural ("Los Ferrari", "Los pibes de
Ferretería Godoy") llevan `plural: true` y leen "vuelven a su casa", no
"vuelve". Un caso nuevo con varios clientes lleva ese campo; una frase nueva
que nombre al cliente pasa por `v()`. Lo cuida un test.

**El juego es la puerta.** El puntaje no es sólo un número: de él dependen
los capítulos. Cómo funciona, de punta a punta:

1. Alguien abre la dirección del sitio. El middleware no le ve el pase y lo
   manda a `/juego`, donde un cartel dice el trato y cuánto hay que sacar.
   No se le pide nada: ni código, ni mail, ni registro.
   Si lo que había abierto era un capítulo o el expediente (el link que le
   pasó alguien), el rebote lleva `?a=/ver/s01e05` y el cartel dice "Venías
   al 1x05, …: te espera del otro lado."; al abrirse la puerta, el botón
   ladrillo es "ver el 1x05" (con "ver los capítulos" al lado) y el ancla de
   `/expediente#reparto-…` se conserva. Lo arma `rebote()` de
   `lib/puerta.ts`, que sólo guarda `/ver/<id>` y `/expediente` (nada de URL
   de afuera: sería un redirect abierto), y la página lo vuelve a validar
   con `destinoDe()` porque la dirección la escribe cualquiera.
2. Escribe un plan y lo manda. `/api/simulacro` lo evalúa con `evaluarPlan`.
   Si el puntaje llega al mínimo, la misma respuesta trae la cookie del pase
   y anota el puntaje en `pases.json`. El cliente recibe además un objeto
   `puerta` con `minimo`, `puntaje`, `paso` y `recien`, y con eso muestra el
   bloque que se abre o dice cuánto falta.
3. A partir de ahí el middleware lo deja pasar, y `/api/stream/[id]`
   revalida el pase por su cuenta antes de firmar nada.
4. El pase es una cookie de 180 días, así que vive en ese navegador: se
   cierra el navegador, se vuelve mañana y los capítulos están. Se pierde si
   la persona limpia sus cookies o cambia de dispositivo, y ahí juega de
   nuevo — es el precio de no pedir registro, y está asumido. Quien tiene
   código además lo recupera al entrar: `/api/entrar` busca su puntaje en
   `pases.json` y le devuelve el pase sin hacerlo jugar de nuevo.
5. **Salir no borra el pase.** `/api/salir` cierra la sesión del código y
   nada más. Borraba las dos cookies de cuando el pase dependía de la
   sesión, y el resultado era que alguien ganaba el juego, tocaba salir y
   quedaba afuera de nuevo. Salir cierra la sesión, no te quita la entrada.
   Por lo mismo devuelve a `/` y no a `/entrar`: mandar a la pantalla del
   código a alguien que quizá nunca tuvo uno no tiene sentido.

**Para echar a todos de una** está `VERSION_ACCESO`: subir ese número
invalida todas las cookies firmadas del sitio, las sesiones y los pases, sin
tener que cambiar `SESSION_SECRET` (que hay que generar y guardar) ni borrar
nada del bucket. Entra en el material que se firma, así que las cookies
viejas dejan de verificar. El dueño vuelve con su clave en diez segundos; el
resto juega de nuevo. Lo que **no** revoca es una clave: si alguien tiene un
código de `CODIGOS_LIBRES`, sigue entrando sin jugar hasta que se lo saquen
de la variable.

El mínimo es 70 y se cambia con `PUNTAJE_PARA_ENTRAR` sin tocar código. Se
puede intentar las veces que uno quiera, con cualquiera de los dieciséis casos, y
el pase se queda con el mejor puntaje: nadie pierde la entrada por volver a
jugar y salir peor. Eso vale para la cookie y para el cartel: la cookie
nueva lleva el mayor entre el que traía y el de este intento
(`puntajeDelPase` en `lib/puerta.ts`; antes un 75 después de un 100 la
pisaba), y el cartel de arriba dice ese, no el del último intento (decía
"Pasaste con 40."). Al pie del desenlace, quien ya tenía la puerta abierta
lee que sigue así y con cuánto (`textoSigueAbierta`, `.sigue-abierta`), o
que su mejor puntaje subió. Cada chip de caso muestra además el mejor puntaje que
sacó ese navegador ahí (menta si alcanzó el mínimo); vive en `localStorage`,
como el progreso, y no decide nada. Con eso mismo, "otro caso" (al pie del
desenlace) lleva al siguiente que ese navegador todavía no pasó
(`siguienteCaso`), o al siguiente en orden si ya los pasó todos, y deja el
foco en su pestaña. Debajo de los chips, una línea gris suma lo mismo
("Pasaste 3 de los dieciséis casos con 70 o más; quedan 13.", `textoCuenta`); no
aparece si ese navegador todavía no jugó ninguno.

Al pie del desenlace, "compartir el resultado" abre la hoja de compartir del
sistema (en la compu, si el navegador no la tiene, "copiar el resultado" lo
copia y lo dice debajo). Va el caso, el puntaje, cuánto faltó si no llegó y la
dirección de `/juego`; **el plan no va**, que es lo que el otro tiene que
pensar. No aparece si no hubo operativo.

Debajo del plan, la cuenta de palabras dice cuánto falta para las 25 que
hacen falta para que haya operativo ("6 palabras; faltan 19 para que sea un
operativo", `textoPalabras` en `lib/simulacro.ts`, con el mismo
`MINIMO_PALABRAS` que decide "vacío"): antes el piso no se veía y quien
mandaba tres renglones gastaba el intento en un 0. No bloquea el botón.

El cuadro del plan crece con el texto (diez renglones de piso) en vez de
scrollear por dentro: en el teléfono un operativo de 150 palabras quedaba en
una caja con su propio scroll. Lo hace un `useLayoutEffect` de `Juego.tsx`
que mide con la altura en `auto` y repone el scroll de la página para que no
salte; sin JS queda la caja de siempre, con su tirador.

La barra del puntaje, arriba del desenlace, lleva una raya con el mínimo
(`.desenlace__marca`, con el número chico debajo): de un vistazo se ve si el
operativo llegó a la puerta y a cuánto quedó, sin bajar hasta "faltan N". Sale
de `puerta.minimo`, así que sigue a `PUNTAJE_PARA_ENTRAR`.

El balance del desenlace dice cuánto vale cada renglón: "+16" en lo que el
plan tuvo, "vale 14" en lo que le faltó (lo que sumaría) y "−60" en las
penas; si no llegó a 100, también "el detalle del plan +2", lo que sumó el
largo. Con eso la cuenta cierra con el puntaje y quien quedó a 8 del mínimo
ve qué renglón le alcanza (`puntos` y `detalle` en el `Resultado` de
`evaluarPlan`; un test exige que la suma dé el puntaje). Los pesos ya no son
secreto: el puntaje lo sigue decidiendo el servidor.

Debajo, "Para abrir la puerta faltan 11" dice además qué alcanza: "Alcanza con
un personaje creíble adelante o con una salida sin rastro.", "Alcanza con sacar
la violencia y las amenazas." o, si uno solo no llega, "Con uno solo no
alcanza; con … y …, sí." (`queAlcanza` en `lib/simulacro.ts`, con la misma
cuenta del balance y el piso de 0; una pena nueva lleva su frase en `ARREGLO`,
lo exige el test).

Si el plan pasó el caso (70 o más en ese intento), el desenlace trae cerrado
"ver cómo lo armaría Santos": otro operativo posible para ese caso, escrito acá
(`lib/modelos.ts`). Sólo a quien ya pasó, para que no regale la puerta, y sin
ladrillo. **Un caso nuevo lleva su modelo**: el test falla si falta uno o si no
saca 100.

Al tocar "corregir el plan" el desenlace se va, pero lo que le faltó al último
plan de ese caso queda debajo del texto (`.repaso`, en memoria: se pierde al
recargar) para corregir sin tener que acordarse, con el mismo "Alcanza
con …" de debajo del balance si la puerta seguía cerrada (`.repaso__alcanza`).

**`/api/simulacro` es pública**, porque es la puerta: cualquiera que abra el
sitio la llama sin tener nada. Por eso no puede hacer nada que cueste plata
ni que tarde: evalúa con una función local y contesta. Si alguna vez se le
agrega algo que cobre por uso, esa ruta es el primer lugar donde mirar.

Cuatro cosas que ya se rompieron una vez y conviene no repetir: **salir
borraba el pase** junto con la sesión, así que el que ganaba el juego volvía
a estar afuera apenas tocaba el botón (arriba, punto 5); el enlace a los
capítulos desde el juego es un `<a>` y no un `<Link>`, porque el router de
Next prefetchea `/` cuando todavía no hay pase y después sirve ese rebote de
su cache; al abrirse la puerta se llama a `router.refresh()`, porque la
cabecera se arma en el servidor y si no el candado se queda puesto
contradiciendo al cartel; y **`/ver/[id]` es una página estática** (SSG, por
`generateStaticParams`), así que no puede leer cookies para decidir qué
mostrar: el intento de pasarle si es el dueño desde el servidor dio un error
de hidratación que sólo aparecía en el build de producción. Ese dato viaja en
la respuesta de `/api/estado/[id]`, que el reproductor ya consulta cuando un
video falla, que es justo cuando hace falta.

## Textos

Todo en español rioplatense, de vos, en registro de mensaje entre conocidos.
Sin mayúsculas de etiqueta, sin flechitas al final de los botones, sin
disculpas en los errores. Un error dice qué pasó y qué hacer.

Los botones dicen la acción exacta: "seguir desde 12:41", no "Continuar".

## Estado

`data/episodes.json` tiene los 24 episodios con título y fecha de emisión.
**La temporada 1 tiene 13 episodios y la 2 tiene 11**, no 12 y 12: si algo
asume simetría entre temporadas, está mal. `npm test` lo verifica.

`sinopsis` está vacío en los 24 a propósito. Los resúmenes de Wikipedia y de
las páginas de series son texto de otro; si se quieren sinopsis, se escriben.

`data/reparto.json` tiene 463 nombres: quién actuó en cada capítulo. Salió de
la lista de episodios de Wikipedia en español, que el dueño exportó a un .docx
y pasó por el chat, porque **el entorno donde corre Claude no puede abrir
Wikipedia, IMDb ni el Fandom**: el proxy de egreso los bloquea, y el buscador
que sí funciona devuelve resúmenes que mezclan la versión argentina con los
remakes de España y México. Si hace falta ampliar estos datos, el camino es
el mismo: que el dueño pase el material, no que Claude lo busque de memoria.
Los nombres son datos; las sinopsis de esa misma fuente no se copian.

Como la sinopsis está vacía, el destacado de la portada dice quién actúa:
hasta tres invitados (primero los que tienen personaje con nombre) y un
enlace que abre ese capítulo en el reparto. La sección entera vive en
`/expediente`: cada cara que vuelve se abre y
dice en qué capítulos aparece, con enlace a cada uno, y cada capítulo del
reparto termina con un botón para verlo, y arriba de los capítulos un campo
busca cualquiera de los 463 nombres (o un personaje: "galvan" encuentra a
Claudio Rissi) y dice dónde aparece. El dato lindo, que sale de contar y
está fijado en `tests/reparto.test.ts`: los cuatro que más vuelven —Ricci,
Dioguardi, Sureda y Jorge D'Elía— son los cuatro de la Brigada B, y tres de
ellos habían sido clientes en los capítulos 2, 3 y 4.

`duracion` tiene los segundos de cada capítulo, leídos del índice del mp4 en
el bucket (lo mismo que muestra `/estado`), así la tarjeta dice cuánto dura y
dibuja el progreso aunque nunca se haya reproducido en ese navegador, y el
destacado de la portada dice cuánto dura o, si quedó a medias, cuánto queda. Si se
reemplaza un archivo por otro de distinta duración, se corrige acá (o con
`npm run upload`, que la completa con ffprobe). Si alguna quedara en 0, la
tarjeta usa la que el navegador vio la última vez.

Ver `TAREAS.md`.
