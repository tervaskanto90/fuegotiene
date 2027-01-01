# Pasos, desde cero y sin instalar nada

Todo lo que sigue se hace en pantallas: GitHub, Vercel, Cloudflare y
Cyberduck. Nada de terminal, nada de Node. El código ya está en el repo de
GitHub; vos lo conectás a Vercel, creás el bucket, cargás las variables y
subís los capítulos.

El orden importa: primero el sitio andando con el clip de muestra, después
R2, después **un solo capítulo**, y recién al final los otros 23.

## 1. Publicar el sitio en Vercel

1. Entrá a **vercel.com** y creá la cuenta con **Continue with GitHub**. El
   plan Hobby, gratis, alcanza y sobra: el video no pasa por Vercel.
2. Arriba a la derecha, **Add New…** y después **Project**.
3. En **Import Git Repository** buscá `fuegotiene` y tocá **Import**. Si no
   aparece, hay un enlace **Adjust GitHub App Permissions** para darle acceso
   a ese repo.
4. En la pantalla de configuración, Vercel detecta solo que es Next.js. No
   toques nada de build. Abrí la sección **Environment Variables** y cargá
   dos, una por una:

   | Name | Value |
   |---|---|
   | `SESSION_SECRET` | una frase larga que sólo vos sepas, 32 caracteres o más, con algún número. Firma las cookies del sitio. No la vas a tener que escribir nunca más. Es la única obligatoria. |
   | `CODIGOS_DUENO` | tu clave. Mínimo 8 caracteres, mejor 12 o más. Es la que te deja entrar a `/estado` y a `/subir`, y la única que hace falta para administrar el sitio. |

5. **Deploy**. Tarda un par de minutos. Cuando termina, **Visit**.
6. El sitio te lleva al **juego**: eso es lo que ve cualquiera que entre. Para
   mirar los capítulos sin jugar, andá a `/entrar` y poné tu clave de
   `CODIGOS_DUENO`. Vas a ver la portada con los 24 capítulos y, si abrís
   uno, el clip de muestra de 20 segundos, con un cronómetro y un tic por
   segundo. Si se escucha el tic, la parte del sitio está bien.
7. Entrá a **/estado** (escribí la dirección: no está en el menú). Arriba dice
   cómo está la configuración y que todavía está en modo demo.

Si `/entrar` muestra un aviso rojo en vez del formulario, dice exactamente
qué variable falta o está corta. Se arregla en **Settings → Environment
Variables** y después **Deployments → ⋯ → Redeploy**: las variables nuevas
sólo entran en un deploy nuevo.

Sobre la rama: el repo tiene una sola rama, `claude/fuego-tiene-project-q2crcs`,
y Vercel la usa como producción porque es la única. Cada vez que yo suba un
cambio ahí, Vercel vuelve a publicar solo. Más adelante se puede renombrar
a `main` desde GitHub, pero no hace falta para nada de esto.

## 2. Probar el clip de muestra como si fuera un capítulo

Con el clip andando, probá lo que después vas a usar de verdad:

- arrastrá la barra al medio y fijate que siga desde ahí,
- el clip dura menos de 30 segundos, así que "seguir desde" no va a
  aparecer con él: eso probalo con el primer capítulo real, cerrando la
  pestaña a los pocos minutos y volviendo a la portada,
- dejalo terminar: ofrece el siguiente y cuenta 12 segundos,
- las teclas: espacio, flechas, `f` para pantalla completa, `n` siguiente.

## 3. Crear el bucket en Cloudflare R2

1. Cuenta gratis en **dash.cloudflare.com**. R2 pide una tarjeta para activarse
   aunque el uso quede dentro de lo gratis (10 GB guardados por mes;
   bajar datos no se cobra nunca). 24 capítulos de 1 GB son unos 24 GB, así
   que va a costar del orden de medio dólar por mes.
2. En el menú, **R2 Object Storage** y **Create bucket**. Nombre
   `fuego-tiene`. Ubicación automática. Dejalo privado: no toques nada de
   "public access" ni dominios.
3. En la pantalla de R2, a la derecha, está el **Account ID**: una tira de 32
   letras y números. Copiala.
4. **Manage R2 API Tokens** (o "API" → "Manage API tokens") → **Create API
   token**:
   - Permissions: **Object Read & Write**.
   - Specify bucket(s): **Apply to specific buckets only** → `fuego-tiene`.
   - TTL: **Forever**.
   - **Create API Token**.
5. Te muestra **Access Key ID** y **Secret Access Key**. Copiá los dos ahora,
   a un lugar seguro: el secret se ve una sola vez. Si lo perdés, se crea otro
   token y listo.

## 4. Conectar el sitio con R2

En Vercel, **Settings → Environment Variables**, cargá cuatro más:

| Name | Value |
|---|---|
| `R2_ACCOUNT_ID` | el Account ID de 32 caracteres |
| `R2_ACCESS_KEY_ID` | el Access Key ID del token |
| `R2_SECRET_ACCESS_KEY` | el Secret Access Key del token. Marcá **Sensitive** si te lo ofrece. |
| `R2_BUCKET` | `fuego-tiene` |

Después **Deployments → ⋯ en el último → Redeploy**. Cuando termina, el
sitio deja el modo demo solo. **/estado** ahora dice "R2 configurado", prueba
el bucket y, si responde, abajo los 24 capítulos figuran como "no está en el
bucket", que es lo esperado porque todavía no subiste nada.

Si el bucket "no responde", el mismo /estado dice por qué: credenciales
rechazadas (revisar las dos claves del token), bucket inexistente (revisar
`R2_BUCKET` y `R2_ACCOUNT_ID`) o error de red. Lo más común es un espacio de
más al pegar una variable.

## 5. Subir un solo capítulo

Hay tres formas, y las tres dejan el archivo en el mismo lugar:

- **El panel de Cloudflare**: entrás al bucket, **Upload**, arrastrás. Sirve
  para archivos de hasta 300 MB. Los más grandes los rechaza.
- **La página /subir del sitio** (escribí la dirección: quedó fuera del menú
  ahora que los 24 están cargados): arrastrás los archivos y van del
  navegador directo a R2, sin límite de 300 MB y sin instalar nada. La primera vez hay
  que pegar una política CORS en el bucket; la página la muestra lista para
  copiar y dice dónde va (Cloudflare, el bucket, **Settings**, **CORS
  Policy**, **Add CORS policy**). Se hace una sola vez.
- **Cyberduck**, un programa con ventanas. Está explicado paso a paso en
  **SUBIR-CON-CYBERDUCK.md**.

Lo importante, en cualquiera de las tres:

- el archivo se tiene que llamar exactamente como el sitio lo busca:
  `s01e01.mp4` para el primero de la primera temporada, `s02e11.mp4` para el
  último de la segunda. La temporada 1 tiene 13, la 2 tiene 11. Se renombra
  con clic derecho en Cyberduck, o antes en la carpeta de Windows;
- **subí uno solo primero.**

Si preferís no renombrar 24 archivos, pasame los nombres que tienen y yo
cambio el campo `key` de cada capítulo en `data/episodes.json`.

## 6. Mirar /estado antes de subir el resto

Abrí **/estado**. La fila del capítulo que subiste va a decir una de estas
cosas, y qué hacer:

| Resultado | Qué significa | Qué hacer |
|---|---|---|
| **listo** | mp4 con video H.264, audio AAC y el índice al principio. | Abrilo y miralo. Subí los otros 23 igual. |
| **sin sonido** | el audio es AC-3 o DTS: se ve pero no se escucha en Chrome. | Hay que convertir el audio a AAC. Avisame y vemos la opción más simple. |
| **arranque lento** | el índice del video está al final del archivo: tarda en arrancar y saltar en la barra se traba. | Hay que remuxar con `+faststart`. Es rápido, no recomprime. Avisame. |
| **no se reproduce** | es .avi, .mkv, DivX/Xvid o H.264 de 10 bits. | Hay que convertirlo. Avisame con lo que dice la fila. |
| **no está en el bucket** | el nombre no coincide. | Arriba de la tabla, /estado lista los archivos "sueltos" del bucket, con el nombre exacto que tienen. Renombralo en Cyberduck, o pasame el nombre para que cambie el `key`. |

Cualquier conversión necesita ffmpeg en alguna compu. No lo demos por hecho
hasta ver el veredicto: puede que tus archivos anden tal cual.

## 7. Subir los otros 23

Mismo Cyberduck, mismos nombres. Cuando /estado muestre los 24 en verde,
terminaste. Los progresos de reproducción quedan en cada navegador, no hace
falta configurar nada más.

## Mientras mirás

- **Seguir donde quedaste**: cada navegador recuerda dónde dejaste cada
  capítulo (a partir de 15 segundos vistos). La portada ofrece "seguir desde"
  con el último que quedó a medias.
- **El reproductor** ocupa la ventana entera, como en las plataformas, y
  arriba del video no hay más que lo necesario para mirar un capítulo. Los
  controles se esconden solos mientras el video anda. Al entrar a un capítulo
  que dejaste a medias arranca solo desde ahí, sin decir nada; si el navegador
  no deja arrancar solo, queda el botón grande de play. Para volver al
  principio, arrastrá la barra hasta el comienzo.
  - **Con el mouse**: se mueve el mouse y vuelven los controles. Un clic pausa
    y sigue, doble clic pone pantalla completa, la flecha de arriba vuelve a
    los capítulos. Hay teclas: espacio pausa, las flechas saltan 10 segundos,
    `j` y `l` 30, `m` silencia, `f` pantalla completa, `n` y `p` cambian de
    capítulo, y los números del 0 al 9 saltan al 0 %…90 %.
  - **Con el dedo**: un toque trae los controles y el siguiente los esconde;
    solos se van a los 5 segundos. Dos toques seguidos en un costado saltan
    10 segundos para ese lado.
- **Portadas**: se generan solas y no hay que tocar nada. La primera vez que
  alguien abre la portada del sitio, el servidor saca un cuadro de cada
  capítulo, pasado el arranque para que no sea la placa negra, y lo guarda;
  tardan unos segundos en aparecer y después quedan. En **estado** hay un
  botón para generarlas de a una y ver si alguna falla. Si alguna quedó fea,
  se borra ese archivo de `art/` en el bucket y se vuelve a generar sola.

## Si un capítulo se escucha pero no se ve

Pasa cuando el video viene en un formato que el navegador no decodifica
(DivX/Xvid, H.264 de 10 bits, HEVC); `/estado` lo dice en la fila del
capítulo, y el reproductor lo avisa arriba del video. Hay que convertirlo, y
lo puede hacer GitHub por vos, con un botón. Una sola vez hay que darle los
mismos cuatro datos de R2 que tiene Vercel:

1. En **github.com**, entrá al repo, pestaña **Settings**, en el menú de la
   izquierda **Secrets and variables**, **Actions**.
2. **New repository secret**, cuatro veces, con los mismos nombres y
   valores que en Vercel: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
   `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`.

Y para convertir un capítulo:

1. Pestaña **Actions** del repo. A la izquierda, **Convertir capítulo**.
2. Botón **Run workflow**, a la derecha. Escribí el nombre del archivo, por
   ejemplo `s02e05.mp4`, dejá tildado "respaldar" y tocá **Run workflow**.
3. Aparece una corrida en la lista; tocala para ver el progreso. Tarda entre
   10 y 30 minutos: baja el archivo, guarda el original como
   `originales/s02e05.mp4`, lo convierte a H.264 + AAC con el índice al
   principio, y lo sube con el mismo nombre.
4. Cuando termina en verde, entrá a `/estado`, **revisar de nuevo**: el
   capítulo tiene que decir **listo**. Abrilo y listo.

GitHub regala 2000 minutos por mes en repos privados, así que hay para
convertir la serie entera si hiciera falta. El respaldo en `originales/`
ocupa lugar en el bucket; cuando estés seguro, lo podés borrar desde el
panel de Cloudflare.

## Las secciones para leer y jugar

- **el expediente**: quiénes son los cuatro, qué hace cada uno, quiénes son los
  actores y quién es Szifrón. Los datos están escritos a mano en
  `lib/serie.ts`: si ves algo mal, se corrige ahí. (Antes se llamaba "la
  serie"; el nombre daba a entender que los capítulos estaban ahí adentro.
  Los enlaces viejos a `/serie` siguen andando.)
- **el origen**: por qué existe el sitio, en cinco capítulos. El texto está
  en `lib/origen.ts`, todo junto: si querés cambiar una frase, es ahí y no
  hace falta tocar nada más.
- **el juego**: te dan un caso, escribís el operativo y se simula cómo sale.
  **Es la puerta a los capítulos**: ver más abajo. Funciona sin configurar
  nada y sin costo: el desenlace lo escribe el propio sitio, no una API que
  cobre por uso.

## La puerta: el juego abre los capítulos

Quien abre la dirección ve el juego y el origen; los capítulos y el
expediente se abren cuando arma un operativo que saca **70 sobre 100 o más**.
Puede intentar las veces que quiera, con cualquiera de los dieciséis casos.

En "capítulos" y en "el expediente" aparece un candado hasta que lo logra. Si
los toca igual, el sitio lo lleva al juego y le explica el trato en una línea.

El pase queda guardado en su navegador y dura seis meses: puede cerrar todo,
volver la semana que viene y los capítulos siguen abiertos. Lo pierde si
limpia las cookies o si entra desde otro dispositivo, y ahí juega de nuevo.
Es el precio de no pedirle que se registre.

El botón **salir** cierra la sesión de un código, pero no le saca a nadie lo
que ganó jugando: si tocás salir seguís viendo los capítulos, lo que perdés
es el acceso a `/estado` y `/subir`.

### Al sitio se entra sin contraseña

Quien abre la dirección ve el juego y el origen. No se le pide nada: ni
código, ni mail, ni registro. Los capítulos y el expediente se abren cuando
gana el juego. **Cualquiera con el link puede llegar a la serie pasando el
juego**: tenelo presente antes de repartir la dirección.

Las claves son la excepción, no la regla. En Vercel, **Settings**,
**Environment Variables**, y **Redeploy** después de tocar cualquiera.

| Variable | Quién es | Qué puede |
| --- | --- | --- |
| *(nadie)* | cualquiera que abra el link | juega, y si gana ve la serie |
| `CODIGOS_LIBRES` | a quien le querés ahorrar el juego | mira la serie sin jugar, y nada más |
| `CODIGOS_DUENO` | vos | además entra a `/estado` y a `/subir` |

**Poné tu código en `CODIGOS_DUENO`.** Es el único que llega a las pantallas
de mantenimiento: a mirar qué hay en el bucket y a subir archivos. Nadie más,
ni siquiera quien ganó el juego con 100, puede escribir en tu bucket.

`ACCESS_CODES` quedó casi sin uso: un código de ahí entra, pero tiene que
jugar como todos. Si a alguien le querés dar la serie sin que juegue, su
código va en `CODIGOS_LIBRES`.

Ninguna de estas variables es obligatoria. La única que no puede faltar es
`SESSION_SECRET`: sin ella no se puede firmar el pase y nadie entra.

### Echar a todos los que ya están adentro

Si le pasaste el link a alguien y querés que deje de entrar, en Vercel,
**Settings**, **Environment Variables**, agregá `VERSION_ACCESO` con el
número **2** y **Redeploy**. Eso tira abajo, de una, todos los pases ganados
y todas las sesiones, incluida la tuya.

Después entrás a `/entrar` con tu clave y estás como siempre, sin jugar. Los
demás vuelven a encontrarse con el juego. La próxima vez que lo necesites,
poné 3, después 4, y así.

Dos cosas que **no** arregla:

- Si le diste una clave de `CODIGOS_LIBRES` a alguien, esa persona sigue
  entrando sin jugar. Para cortarle el acceso hay que sacar su código de esa
  variable (y Redeploy).
- Lo mismo con `CODIGOS_DUENO`, obviamente.

Si 70 te parece mucho o poco, se cambia sin tocar código: variable
`PUNTAJE_PARA_ENTRAR` con otro número, y Redeploy. Para tener una referencia:
un operativo completo y bien contado pasa de 75, uno decente ronda 60, y uno
de dos renglones o uno que resuelve todo a los golpes no llega a 40.

Dónde queda anotado: en un archivo `pases.json` del bucket, al lado de
`marcas.json`. Es el registro de quiénes ganaron y con cuánto, sin ningún dato
personal. Borrarlo no le saca la entrada a nadie: lo que vale es la cookie.

**Esto no te puede generar una factura.** El sitio no llama a ninguna API que
cobre por uso: el desenlace del juego lo escribe código del propio sitio, en
milisegundos. Si alguna vez cargaste `ANTHROPIC_API_KEY` en Vercel, podés
borrarla tranquilo: no se usa.

Lo único con números a mirar son los dos planes gratis, y ninguno te cobra de
un día para el otro:

- **R2** no cobra por lo que la gente baja, que es la parte cara de un sitio
  de video y la razón por la que está ahí. El plan gratis cubre 10 GB
  guardados y la serie ocupa 7,5.
- **Vercel** en plan Hobby es gratis. Si un mes el sitio se hiciera muy
  popular, Vercel avisa y te pide pasar a un plan pago; no te cobra solo.

## Después

- **Dar acceso a alguien**: pasale la dirección, nada más. Va a caer en el
  juego y con un buen operativo entra. Si preferís que entre derecho, su
  código va en `CODIGOS_LIBRES` y Redeploy.
- **Sacarle el acceso a alguien**: borrá su código de la variable donde esté y
  Redeploy. Queda deslogueado en el acto, sin importar la cookie que tenga.
- **Sacarle el acceso a alguien**: borrá su código de la variable y Redeploy.
  Su sesión deja de valer en el acto.
- **Dominio propio**: en Vercel, Settings → Domains. Opcional.
- Lo que falta o queda para decidir está en **TAREAS.md**.
