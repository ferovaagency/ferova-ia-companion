/**
 * Puente entre el acceso de Lovable, que solo admite direcciones de esta web, y la app móvil.
 *
 * 1. La app abre /auth/movil#k=<clave AES de un solo uso>&s=<estado>&p=google.
 * 2. Esta página guarda la clave en la pestaña y va a Google.
 * 3. Al volver cifra la sesión con esa clave y la entrega a la app con su enlace propio.
 *
 * Va cifrada porque en Android otra app podría registrar el mismo enlace: sin la clave no le sirve.
 * Es HTML suelto a propósito: si cargara la web, supabase-js abriría aquí la misma sesión y las dos
 * se cerrarían entre sí al renovarla. Los datos viajan tras «#», así que nunca llegan al servidor.
 */
const SCRIPT = `
(function () {
  var KEY = "koa-movil", APP = "leeconkoa://entrar";
  var hash = new URLSearchParams(location.hash.slice(1)), query = new URLSearchParams(location.search);
  var get = function (n) { return hash.get(n) || query.get(n) || ""; };
  var show = function (text, href) {
    document.getElementById("m").textContent = text;
    var a = document.getElementById("a");
    if (href) { a.href = href; a.hidden = false; }
  };
  var b64 = function (bytes) { var s = ""; bytes.forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, ""); };
  var bytes = function (t) { return Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); }); };
  var back = function (params) { var url = APP + "?" + new URLSearchParams(params); show("Vuelve a la app para continuar.", url); location.replace(url); };
  history.replaceState(null, "", location.pathname);
  try {
    var k = hash.get("k"), s = hash.get("s"), p = hash.get("p");
    if (k && s) {
      if (!/^[\\w-]{43}$/.test(k) || !/^[\\w-]{16,64}$/.test(s) || (p !== "google" && p !== "apple")) return show("El enlace no es válido. Vuelve a la app e inténtalo de nuevo.");
      sessionStorage.setItem(KEY, JSON.stringify({ k: k, s: s }));
      return location.replace("/~oauth/initiate?" + new URLSearchParams({ provider: p, redirect_uri: location.origin + "/auth/movil", state: s }));
    }
    var saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    sessionStorage.removeItem(KEY);
    if (!saved || get("state") !== saved.s) return show("El acceso venció. Vuelve a la app e inténtalo de nuevo.");
    if (get("error")) return back({ s: saved.s, error: get("error").slice(0, 60) });
    if (!get("access_token") || !get("refresh_token")) return back({ s: saved.s, error: "sin_datos" });
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var data = new TextEncoder().encode(JSON.stringify({ a: get("access_token"), r: get("refresh_token") }));
    crypto.subtle.importKey("raw", bytes(saved.k), "AES-GCM", false, ["encrypt"])
      .then(function (key) { return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, data); })
      .then(function (sealed) {
        var out = new Uint8Array(12 + sealed.byteLength); out.set(iv); out.set(new Uint8Array(sealed), 12);
        back({ s: saved.s, d: b64(out) });
      })
      .catch(function () { back({ s: saved.s, error: "cifrado" }); });
  } catch (e) { show("No pudimos completar el acceso. Vuelve a la app e inténtalo de nuevo."); }
})();`;

const PAGE = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Entrando… — Lee con Koa</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;background:#100f31;color:#e1e0fe;font:18px/1.5 system-ui,sans-serif;text-align:center}a{background:#8d96fd;color:#100f2e;padding:14px 24px;border-radius:14px;text-decoration:none;font-weight:700}[hidden]{display:none}</style></head>
<body><p id="m" role="status">Entrando a tu biblioteca…</p><a id="a" hidden>Abrir Lee con Koa</a><noscript>Activa JavaScript para entrar.</noscript><script>${SCRIPT}</script></body></html>`;

export const mobileAuthPage = () =>
  new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
