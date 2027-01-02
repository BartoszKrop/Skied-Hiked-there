/* ---------- błędy aplikacji dla admina ----------
   Nieobsłużony błąd trafia do bazy (`log_error`, social347.sql): treść, miejsce w kodzie, wersja, rodzaj przeglądarki. Bez konta, nicku, adresu strony i położenia.
   Najwyżej 5 na wejście, każdy raz; brak sieci i dodatki przeglądarki pomijamy. Działa tylko na mountained.pl. */
const ERRS = new Set(),
  ERR_SKIP =
    /^Script error|ResizeObserver loop|AbortError|aborted|Failed to fetch|Load failed|NetworkError|network connection|Importing a module|przerwane|siec/i;
function errClean(s) {
  return String(s || "")
    .replace(/https?:\/\/[^\s)]*\/([^\s)/?#]*)[^\s):]*/g, "$1") // z adresu zostaje nazwa pliku
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "(e-mail)")
    .replace(/@[a-z0-9_-]{3,20}\b(?!\()/gi, "@…")
    .replace(/(["'„])[^"'”]{25,}(["'”])/g, "$1…$2")
    .replace(/-?\d+\.\d{3,}/g, "#"); // współrzędne
}
function errEnv() {
  const u = navigator.userAgent,
    os = /iPhone|iPad/.test(u) ? "iOS" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : "inny",
    m = u.match(/(CriOS|FxiOS|EdgA?|Firefox|Chrome)\/(\d+)/) || u.match(/(Version)\/(\d+)/) || ["", "?", ""];
  return `${os}, ${m[1] === "Version" ? "Safari" : m[1]} ${m[2]}, ${typeof MODE === "undefined" ? "" : MODE === "w" ? "zima" : "lato"}`;
}
function errSend(e, where) {
  try {
    const S = window.__SB__,
      msg = errClean((e && e.message) || e).slice(0, 300),
      st = String((e && e.stack) || where || "");
    if (!S || !/(^|\.)mountained\.pl$/.test(location.hostname) || !msg || !navigator.onLine) return;
    if (ERR_SKIP.test(msg) || ERR_SKIP.test((e && e.name) || "") || /(chrome|moz|safari-web)-extension:|user-script/.test(st)) return;
    if (ERRS.size >= 5 || ERRS.has(msg)) return;
    ERRS.add(msg);
    fetch(S.url + "/rest/v1/rpc/log_error", {
      method: "POST",
      keepalive: true,
      headers: { apikey: S.key, "Content-Type": "application/json" },
      body: JSON.stringify({ pver: APPV, pmsg: msg, pstack: errClean(st).slice(0, 1500), penv: errEnv() })
    }).catch(() => {});
  } catch (x) {}
}
addEventListener("error", e => e.error !== undefined && errSend(e.error || e.message, (e.filename || "").split("/").pop() + ":" + e.lineno + ":" + e.colno));
addEventListener("unhandledrejection", e => errSend(e.reason));
