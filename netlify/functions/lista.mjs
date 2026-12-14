// Netlify Function: recibe el audio (y/o texto) que dictó la usuaria, lo pasa a texto con
// Groq Whisper y después arma la lista con un modelo de texto de Groq.
// La clave NO está en el código: se lee de la variable de entorno GROQ_API_KEY (configurada en Netlify).
// Además, la app tiene que mandar el código secreto APP_CODE (header x-app-code): sin él no se usa la cuota de Groq.

import { createHash, timingSafeEqual } from "node:crypto";

const GROQ = "https://api.groq.com/openai/v1";
const STT_MODEL = process.env.GROQ_STT_MODEL || "whisper-large-v3-turbo";
const LLM_MODEL = process.env.GROQ_LLM_MODEL || "llama-3.3-70b-versatile";
// Netlify acepta hasta ~6 MB por pedido. A 32 kbps son unos 20 minutos de audio.
const MAX_BYTES = 5.5 * 1024 * 1024;
const MAX_FILES = 12;
const MAX_SEGMENTS = 2000;
const MAX_TEXT = 5000;

const SECCIONES = ["Limpieza", "Perfumería", "Almacén", "Bebidas", "Lácteos", "Fiambrería",
  "Carnicería", "Verdulería", "Panadería", "Congelados", "Mascotas", "Otros"];

// Pista de vocabulario para Whisper (mejora palabras como detergente, suavizante, shampoo)
const VOCAB = "Lista del súper en Argentina. Nescafé, yerba, azúcar, aceite, leche, rollos de cocina, " +
  "detergente, esponjas, papel higiénico, shampoo, acondicionador, pasta de dientes, jabón, lavandina, " +
  "jabón para la ropa, suavizante, carne picada, milanesas, pollo, manzanas, bananas, dulce de leche, galletitas.";

// Lo que hay que descartar: ejemplos reales de cosas que se colaron como "productos"
const DESCARTAR = ["cómo voy", "a ver", "qué más", "qué me falta", "bueno", "listo", "eso es todo", "nada más",
  "dónde estaba", "me parece que", "ya está", "esperá", "no sé", "otra cosa", "después vemos", "qué se yo",
  "arranco por la cocina", "ahora el baño", "lavadero", "está carísimo", "me olvidé"];

function systemPrompt(secciones, base, kind) {
  const lista = secciones.map((s) => "- " + s.n + (s.inc ? " (acá van: " + s.inc + ")" : "")).join("\n");
  const porSeccion = {};
  base.forEach((b) => { (porSeccion[b.s || "Otros"] ||= []).push(b.n); });
  const siempre = base.length
    ? "\nProductos que ella compra siempre (si se refiere a uno de estos, usá EXACTAMENTE este nombre):\n" +
      Object.entries(porSeccion).map(([sec, xs]) => sec + ": " + xs.join(", ")).join("\n")
    : "";
  return `Sos un asistente que arma la lista del súper de una señora argentina a partir de lo que dictó en voz alta.
Devolvé SOLO un JSON con esta forma:
{"items":[{"producto":"...","quedan":"...","comprar":"...","seccion":"...","seg":0}]}

${kind === "base" ? "Esta vez está LEYENDO su lista de siempre (lo que compra habitualmente). Devolvé un item por producto que nombre; comprar y quedan van null.\n" : ""}Reglas:
- SOLO entra un item si es claramente un producto que se vende en un supermercado. Ante la duda, NO lo pongas.
- Descartá muletillas, comentarios y frases que no son productos. NO los devuelvas, ni siquiera en "Otros". Ejemplos de cosas para descartar: ${DESCARTAR.map((x) => '"' + x + '"').join(", ")}. Tampoco nombres de personas, marcas de tiempo ni lugares de la casa (cocina, baño, lavadero), salvo que sean parte del nombre del producto (ej: "rollos de cocina").
- Si dijo una cantidad pero no se entiende de qué producto (ej: "dos de esos", "comprar tres"), devolvé producto null con esa cantidad. No inventes productos.
- Un item por producto. Si nombra el mismo producto varias veces, unificalo (ej: "café, me queda un Nescafé, tengo que comprar 6" -> producto "Nescafé", quedan "1", comprar "6").
- Corregí errores de reconocimiento de voz por el producto de supermercado más parecido (ej: "vergente" -> "Detergente", "avisante" -> "Suavizante", "champú" -> "Shampoo"). Preferí los nombres de la lista de siempre.
- producto: nombre corto con mayúscula inicial, como se dice en Argentina, sin la cantidad. Si aclara algo útil, agregalo entre paréntesis (ej: "Jabón para la ropa (grande)", "Pollo (entero)").
- comprar: cuánto hay que comprar, con la unidad si la dijo ("6", "2 kilos", "1 kilo y medio", "1 paquete"). null si no lo dijo.
- quedan: cuánto le queda en casa ("1", "medio paquete", "2"). Si dijo que no hay, "0". null si no lo dijo.
- seccion: exactamente una de sus secciones, que están ordenadas según dónde está cada cosa en SU súper (no por tipo de producto):
${lista}
- Otros
  Si la línea dice {Sección: X}, todo lo de esa línea va en X.
- seg: el número de la línea [n] donde lo dijo (o -1 si viene de la línea [T]).${siempre}`;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function extFor(type) {
  if (/mp4|m4a|aac/.test(type)) return ".m4a";
  if (/ogg/.test(type)) return ".ogg";
  if (/wav/.test(type)) return ".wav";
  return ".webm";
}

async function transcribe(file, key) {
  const fd = new FormData();
  const type = (file.type || "audio/webm").split(";")[0];
  fd.append("file", new Blob([await file.arrayBuffer()], { type }), "audio" + extFor(type));
  fd.append("model", STT_MODEL);
  fd.append("language", "es");
  fd.append("response_format", "verbose_json");
  fd.append("temperature", "0");
  fd.append("prompt", VOCAB);
  const r = await fetch(GROQ + "/audio/transcriptions", {
    method: "POST", headers: { Authorization: "Bearer " + key }, body: fd,
  });
  if (!r.ok) {
    const detail = (await r.text()).slice(0, 300);
    throw Object.assign(new Error("stt"), { code: r.status === 401 ? "bad_key" : "stt", status: r.status, detail });
  }
  return r.json();
}

async function armarLista(text, segments, key, ctx = {}) {
  const secciones = Array.isArray(ctx.secciones) ? ctx.secciones : SECCIONES.filter((x) => x !== "Otros").map((n) => ({ n }));
  const lines = [];
  if (text) lines.push("[T] " + text);
  segments.forEach((s, i) => lines.push(`[${i}] ${s.sec ? "{Sección: " + s.sec + "} " : ""}${s.text}`));
  const r = await fetch(GROQ + "/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "content-type": "application/json" },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt(secciones, ctx.base || [], ctx.kind) },
        { role: "user", content: "Lo que dictó:\n" + lines.join("\n") },
      ],
    }),
  });
  if (!r.ok) return null;
  const d = await r.json();
  try {
    const out = JSON.parse(d.choices[0].message.content);
    return Array.isArray(out.items) ? out.items : null;
  } catch (e) {
    return null;
  }
}

// texto corto de una sola línea (lo que manda la app va dentro del prompt)
function clean(v, max) {
  return String(v == null ? "" : v).replace(/[\r\n{}\[\]]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function sameCode(a, b) {
  const ha = createHash("sha256").update(String(a)).digest();
  const hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);

  // Solo se acepta desde la propia app (mismo sitio)
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin) {
    try { if (new URL(origin).host !== host) return json({ error: "origin" }, 403); }
    catch (e) { return json({ error: "origin" }, 403); }
  }

  // Código secreto de la app (se carga una sola vez en el celular)
  const appCode = process.env.APP_CODE;
  if (!appCode || appCode.length < 8) return json({ error: "no_app_code" }, 500);
  const sent = req.headers.get("x-app-code") || "";
  if (!sent || !sameCode(sent, appCode)) return json({ error: "bad_code" }, 401);

  const key = process.env.GROQ_API_KEY;
  if (!key) return json({ error: "no_key" }, 500);

  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BYTES) return json({ error: "too_big" }, 413);

  let form;
  try { form = await req.formData(); } catch (e) { return json({ error: "bad_request" }, 400); }
  const mode = String(form.get("mode") || "");
  const text = String(form.get("text") || "").slice(0, MAX_TEXT).trim();
  const files = form.getAll("audio").filter((f) => f && typeof f !== "string" && f.size > 0);
  const total = files.reduce((n, f) => n + f.size, 0);
  if (files.length > MAX_FILES || total > MAX_BYTES) return json({ error: "too_big" }, 413);

  // Modo "lista": la app ya pasó a texto cada pedazo y manda todo junto para armar una sola lista
  if (mode === "lista") {
    let segs = [];
    try { segs = JSON.parse(String(form.get("segments") || "[]")); } catch (e) { return json({ error: "bad_request" }, 400); }
    if (!Array.isArray(segs) || segs.length > MAX_SEGMENTS) return json({ error: "too_big" }, 413);
    segs = segs.map((x) => ({ text: String((x && x.text) || "").slice(0, 600).trim(), sec: clean((x && x.sec) || "", 40) }));
    // si la app no manda sus secciones (versión vieja) se usan las de fábrica; si manda [] es que todavía no cargó ninguna
    const ctx = { kind: form.get("kind") === "base" ? "base" : "list", secciones: form.has("sections") ? [] : null, base: [] };
    try {
      const sc = JSON.parse(String(form.get("sections") || "[]"));
      if (Array.isArray(sc)) ctx.secciones = sc.slice(0, 20).map((x) => ({ n: clean(x && x.n, 40), inc: clean(x && x.inc, 200) })).filter((x) => x.n);
      const bs = JSON.parse(String(form.get("base") || "[]"));
      if (Array.isArray(bs)) ctx.base = bs.slice(0, 400).map((x) => ({ n: clean(x && x.n, 60), s: clean(x && x.s, 40) })).filter((x) => x.n);
    } catch (e) { return json({ error: "bad_request" }, 400); }
    const all = [text, ...segs.map((x) => x.text)].filter(Boolean).join(" ");
    if (!all) return json({ text: "", items: [] });
    let its = null;
    try { its = await armarLista(text, segs, key, ctx); } catch (e) { its = null; }
    return json({ text: all, items: its });
  }

  const segments = [];
  try {
    for (let t = 0; t < files.length; t++) {
      const d = await transcribe(files[t], key);
      const segs = Array.isArray(d.segments) && d.segments.length
        ? d.segments : [{ start: 0, end: d.duration || 0, text: d.text || "" }];
      segs.forEach((s) => {
        const tx = String(s.text || "").trim();
        if (tx) segments.push({ take: t, start: s.start || 0, end: s.end || 0, text: tx });
      });
    }
  } catch (e) {
    return json({ error: e.code || "stt", status: e.status, detail: e.detail }, 502);
  }

  // Modo "stt": solo pasar un pedazo de audio a texto
  if (mode === "stt") return json({ text: segments.map((s) => s.text).join(" "), segments });

  const fullText = [text, ...segments.map((s) => s.text)].filter(Boolean).join(" ");
  if (!fullText) return json({ text: "", segments, items: [] });

  let items = null;
  try { items = await armarLista(text, segments, key); } catch (e) { items = null; }
  return json({ text: fullText, segments, items });
};

export const config = { path: "/api/lista" };
