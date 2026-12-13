# Lista del Súper

App para el celular (sin descargar nada de una tienda) para armar la lista del súper **hablando**,
tacharla en el súper y llevar la cuenta de lo gastado por mes. Todo queda guardado **solo en el celular**.

## Cómo se usa

### 📝 Armar lista (en casa)
- Tocar el micrófono y decir lo que hace falta, como sale:
  *"necesito 7 Nescafé, me queda uno"*, *"dos kilos de papa"*, *"detergente, lavandina"*, *"queda poco aceite"*.
- Lo dictado se va sumando en el cuadro. Si el micrófono se corta por una pausa, se toca de nuevo y se sigue.
- Al terminar: **"✅ Listo, armar la lista"**. Recién ahí se cargan los productos, cada uno en su sección,
  con cuánto comprar y cuánto queda. Hay **Deshacer**.
- Tocando un producto se corrige (nombre, cantidades, sección). Si se cambia la sección, la app la recuerda.
- **"Ordenar las secciones como en mi súper"**: se ordena una vez (con flechas o dictando
  *"limpieza, perfumería, almacén…"*) y queda fijo.

### 🛒 En el súper (funciona sin señal)
- Tocar un producto lo tacha.
- **%** al lado de cada producto: descuento de 5, 10, 15 o 20 %.
- **+** en cada sección: agregar algo escribiendo (ej. una carne en oferta).
- **🥩 ¡Me tocó el turno!** lleva directo a la carnicería.
- **🧾 Terminé la compra**: se carga el total gastado. Lo no tachado queda para la próxima.

### 📅 Historial
- Por mes: total gastado y cada compra.
- Cada compra tiene un "ticket" sin precios: qué se compró, con qué descuento y qué no se compró.

## Publicarla con Netlify (gratis, repo privado)

1. Crear una cuenta en https://app.netlify.com/signup con **"Sign up with GitHub"**.
2. **Add new site → Import an existing project → GitHub** y autorizar el acceso al repo `Lista-super`.
3. Elegir la rama **`main`**. No hay que tocar nada más (lo configura `netlify.toml`). **Deploy**.
4. Opcional: **Site configuration → Change site name** para un link lindo, ej. `super-mama.netlify.app`.
5. Abrir el link en el celular (Chrome) → menú ⋮ → **"Agregar a pantalla de inicio" / "Instalar app"**.

Cada cambio que se suba a `main` se publica solo, y la app instalada se actualiza sola.

## Privacidad
- No hay servidor ni base de datos: la lista y el historial están solo en el celular donde se usa.
- La página no aparece en buscadores (`noindex`) y tiene cabeceras de seguridad (`netlify.toml`).
- Si se desinstala la app o se borran los datos de Chrome, se pierde lo guardado.
