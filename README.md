# Lista del Súper

App para el celular (sin descargar nada de una tienda) para armar la lista del súper **hablando**,
tacharla en el súper y llevar la cuenta de lo gastado por mes. Todo queda guardado **solo en el celular**.

## Cómo se usa

### 📝 Armar lista (en casa)
- **Secciones**: al empezar no hay ninguna. Con **➕ Cargar sección** ella las carga una por una, y quedan en el
  orden en que las cargó (su recorrido del súper, ej. *Limpieza, Comida, Frío*). Son por **dónde está cada cosa en
  su súper**, no por tipo: si tiene "Frío", ahí van jamón, queso, yogur, manteca, etc. "Otros" aparece al final
  solo si hay algo que no encaja (y lo que estaba en Otros pasa solo a una sección nueva si corresponde).
  **🗂 Mis secciones** sirve para cambiar el orden o sacar alguna.
- **Grabar por sección**: cada sección tiene su botón 🎤. Todo lo que dice en esa grabación va a esa sección
  (el modelo no adivina). Tocando otra sección se cambia sin cortar; tocando la misma se pausa.
  También está **🎤 Varias cosas juntas** (ahí sí la app adivina la sección).
- Se habla como sale, con las pausas que quiera: *"café, me queda un Nescafé, tengo que comprar 6"*, *"dos kilos de papa"*.
- Al terminar: **"✅ Listo, armar la lista"**. El audio se pasa a texto (Groq Whisper) y un modelo de texto
  arma la lista, corrige palabras mal entendidas ("vergente" → Detergente) y pone cuánto comprar y cuánto queda.
  Hay **Deshacer**.
- **Solo entran productos claros**: muletillas y frases ("cómo voy", "a ver", "qué más", "listo") se descartan,
  no van a "Otros". El modelo tiene ejemplos de qué descartar y además la app filtra después.
- Si dijo una cantidad pero no se entendió el producto, aparece en **amarillo "¿Qué era?"** con
  **▶ Escuchar** para oír ese pedacito y escribir qué era.
- **📋 Lo que compro siempre**: una sola vez, ella lee su lista de siempre sección por sección (🎤 Leer en cada una)
  y queda guardada. Al armar la lista, el modelo recibe esa lista y usa esos nombres; el diccionario del celular
  también la usa para corregir nombres y elegir la sección. Se puede sacar algo (✕) o escribir uno.
- Si no hay señal o falla, la grabación queda guardada en el celular y se pasa sola cuando vuelve internet.
- También se puede escribir en el cuadro. Sin señal, lo escrito se arma con un diccionario local de productos.
- Tocando un producto se corrige (nombre, cantidades, sección). Si se cambia la sección, la app la recuerda.
  Si se borra el nombre, el producto sale de la lista. Las tres pantallas usan la misma lista, así que
  cualquier cambio se ve también en "En el súper".
- **🔁 Reutilizar la lista anterior**: copia los productos de la última compra (con sus cantidades) como lista nueva,
  para no grabar todo de nuevo cada mes. Lo que ya está anotado no se duplica, y hay **Deshacer**. También se puede
  desde el ticket de cualquier compra del Historial: **"Usar esta lista de nuevo"**.

### 🛒 En el súper (funciona sin señal)
- Tocar un producto lo tacha.
- **%** al lado de cada producto: descuento de 5, 10, 15 o 20 %.
- **+** en cada sección: agregar algo escribiendo (ej. una carne en oferta).
- **🥩 ¡Me tocó el turno!** lleva directo a la carnicería (aparece si tiene una sección de carne, ej. "Carnicería" o "Carnes").
- **🧾 Terminé la compra**: se carga el total gastado. Lo no tachado queda para la próxima.

### 📅 Historial
- Por mes: total gastado y cada compra.
- Cada compra tiene un "ticket" sin precios: qué se compró, con qué descuento y qué no se compró.

### 🧹 Empezar de cero
- Al final del Historial: borra la lista, el historial, las secciones, "Lo que compro siempre" y las grabaciones
  guardadas. Hay que escribir **BORRAR** para confirmar. El código de la app **no** se borra.

### Botón "atrás" del celular
- El atrás de Android cierra lo que esté abierto (ventana, el "+" o el descuento del súper, la pestaña
  Súper/Historial vuelve a Armar) y nunca sale de la app. En la pantalla principal avisa
  "Para salir, usá el botón de inicio del celular".

## Publicarla con Netlify (gratis, repo privado)

1. Crear una cuenta en https://app.netlify.com/signup con **"Sign up with GitHub"**.
2. **Add new site → Import an existing project → GitHub** y autorizar el acceso al repo `Lista-super`.
3. Elegir la rama **`main`**. No hay que tocar nada más (lo configura `netlify.toml`). **Deploy**.
4. Opcional: **Site configuration → Change site name** para un link lindo, ej. `super-mama.netlify.app`.
5. Abrir el link en el celular (Chrome) → menú ⋮ → **"Agregar a pantalla de inicio" / "Instalar app"**.

Cada cambio que se suba a `main` se publica solo, y la app instalada se actualiza sola.

## Configurar el dictado (Groq, gratis)

El audio se pasa a texto con Groq. La clave **no está en el código**: la guarda Netlify y la usa
la función `netlify/functions/lista.mjs` (dirección `/api/lista`).

1. Entrar a https://console.groq.com y crear una cuenta (se puede con Google). No pide tarjeta.
2. Menú **API Keys → Create API Key**, ponerle un nombre (ej. "lista-super") y **copiar la clave**
   (empieza con `gsk_`). Se muestra una sola vez.
3. En Netlify, dentro del sitio: **Site configuration → Environment variables → Add a variable →
   Add a single variable**. Key: `GROQ_API_KEY`, Value: la clave. Guardar.
4. **Deploys → Trigger deploy → Deploy site** para que la función tome la clave.
5. Probar: dictar algo y tocar "Listo". Si aparece "Falta configurar el servicio de voz", revisar los pasos 3 y 4.

### Código secreto de la app (para que nadie más use la cuota de Groq)

La función solo responde si la app manda el código correcto. La mamá no escribe nada: se carga una vez con un link.

1. Inventar un código largo, por ejemplo `patricia-super-7f3k9q2m` (mínimo 8 caracteres, sin espacios).
2. En Netlify: **Site configuration → Environment variables → Add a variable**. Key: `APP_CODE`, Value: el código.
3. **Deploys → Trigger deploy → Deploy site**.
4. En el celular de la mamá, abrir **una sola vez** en Chrome:
   `https://TU-SITIO.netlify.app/#codigo=patricia-super-7f3k9q2m`
   Aparece "Código guardado ✔" y el código desaparece de la barra de direcciones. Después instalar la app
   como siempre (queda guardado también para la app instalada).
5. Si alguna vez se cambia el código en Netlify, hay que volver a abrir el link con el código nuevo.

Si falta el código, la app avisa "Falta cargar el código de la app en este celular" y la grabación queda guardada
hasta que se cargue.

### Grabaciones largas y límites
- Para ella es **una sola grabación continua**. Por dentro, la app la parte en pedazos de ~8 minutos
  (unos 2 MB cada uno) que se pisan 2 segundos, los pasa a texto uno por uno, saca lo repetido en los cortes
  y arma **una sola lista** con todo junto.
- Si un pedazo falla o no hay señal, queda guardado y se reintenta solo; los pedazos que ya se pasaron a texto no se repiten.
- Tope de seguridad: a los **55 minutos seguidos** avisa "Te quedan 5 minutos" y a los **60** se pausa sola,
  sin perder nada. Tocando una sección sigue sumando a la misma lista (no hay tope total). Cambiar de sección
  no corta el micrófono: empieza otro pedazo, marcado con esa sección.
- La función rechaza pedidos de más de 5,5 MB (Netlify acepta hasta ~6 MB).

La función tiene dos modos: `stt` (pasa un pedazo de audio a texto) y `lista` (arma la lista con todo el texto, sus secciones y su lista de siempre).

Opcional: si Groq cambia los nombres de los modelos, se pueden cambiar sin tocar el código con las variables
`GROQ_STT_MODEL` (por defecto `whisper-large-v3-turbo`) y `GROQ_LLM_MODEL` (por defecto `llama-3.3-70b-versatile`).

Con el plan gratis de Groq no se cobra nada: si se llegara al límite diario, la grabación queda
esperando y se reintenta después. La función solo acepta pedidos que vienen de la propia app.

## Privacidad
- La lista y el historial están solo en el celular donde se usa (no hay base de datos).
- Lo que se dicta se manda a Groq para pasarlo a texto y armar la lista; no se guarda en ningún servidor propio.
  Los últimos audios quedan en el celular para poder escucharlos ("¿Qué era?").
- La página no aparece en buscadores (`noindex`) y tiene cabeceras de seguridad (`netlify.toml`).
- Si se desinstala la app o se borran los datos de Chrome, se pierde lo guardado.
