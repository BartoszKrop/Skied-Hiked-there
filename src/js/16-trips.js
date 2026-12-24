/* === wyjazdy: dane współdzielone, waluty, pogoda, pomocnicze === */
let SHT = [],
  shTimer = 0,
  shBusy = false;
const meName = () => TOURME || String((store.prof && store.prof.username) || "").toLowerCase();
const newTripId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const allTrips = () => [...SHT.filter(x => !TDEL.has(x.id)), ...TRIPS, ...(TOURDEMO ? [TOURDEMO] : [])];
const shData = t => ({
  name: t.name || "",
  from: t.from || "",
  to: t.to || "",
  note: t.note || "",
  items: t.items || [],
  dn: t.dn || {},
  dnb: t.dnb || {},
  costs: t.costs || [],
  pack: t.pack || [],
  settle: t.settle || [],
  shop: t.shop || [],
  dest: t.dest || "",
  cur: t.cur || "PLN",
  cc: t.cc || [],
  rt: t.rt || {},
  rs: t.rs || {},
  rd: t.rd || 0,
  rsvp: t.rsvp || {},
  cover: t.cover || null,
  ar: t.ar ? 1 : 0,
  mode: t.mode === "w" ? "w" : "s",
  base: t.base || ""
});
const shNorm = r => {
  const d = r.data || {},
    t = {
      id: r.id,
      shared: true,
      owner: r.owner,
      owner_name: r.owner_name || "",
      members: r.members || [],
      invite: r.invite || "",
      ed: d.ed || "",
      _upd: r.updated_at || "",
      name: d.name || "Wyjazd",
      from: d.from || "",
      to: d.to || "",
      note: d.note || "",
      items: d.items || [],
      dn: d.dn || {},
      dnb: d.dnb || {},
      costs: d.costs || [],
      pack: d.pack || [],
      settle: d.settle || [],
      shop: d.shop || [],
      dest: d.dest || "",
      cur: d.cur || "PLN",
      cc: d.cc || [],
      rt: d.rt || {},
      rs: d.rs || {},
      rd: d.rd || 0,
      rsvp: d.rsvp || {},
      cover: d.cover || null,
      ar: d.ar ? 1 : 0,
      mode: d.mode === "w" ? "w" : "s",
      base: d.base || ""
    };
  t._snap = JSON.stringify(shData(t));
  return t;
};
async function loadShared(force) {
  if (!SBC || !store.sb || !store.authed || RO || shBusy) return;
  if (!force && SHT.some(t => JSON.stringify(shData(t)) !== t._snap)) return;
  shBusy = true;
  try {
    const r = await store.sb.from("shared_trips").select("*").order("updated_at", { ascending: false });
    if (r.error) throw r.error;
    const sig = a => JSON.stringify(a.map(t => [t.id, t._snap, t.members]));
    const prev = sig(SHT),
      old = SHT;
    SHT = (r.data || []).map(shNorm).map(n => {
      const o = old.find(x => x.id === n.id);
      if (!o) return n;
      if (JSON.stringify(shData(o)) !== o._snap) {
        /* ktoś zmienił wyjazd, gdy moje zmiany czekały na wysłanie: scal, zamiast nadpisać */
        if (n._snap !== o._snap) {
          Object.assign(o, merge3(JSON.parse(o._snap), JSON.parse(JSON.stringify(shData(o))), JSON.parse(n._snap)));
          o._snap = n._snap;
        }
        saveSharedSoon();
        o.members = n.members;
        o.invite = n.invite;
        o.owner_name = n.owner_name;
        return o;
      }
      const ui = {};
      Object.keys(n).forEach(k => {
        o[k] = n[k];
      });
      return o;
    });
    if (sig(SHT) !== prev || shPend) {
      const ae = document.activeElement,
        vw = $("v-wyjazdy"),
        typing = !!(costEditId || (ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName) && vw && vw.contains(ae)) || document.querySelector("#v-wyjazdy .spblk"));
      if (typing) shPend = true;
      else {
        shPend = false;
        renderTrips();
      }
    }
    acctKeep();
  } catch (e) {}
  shBusy = false;
}
function saveSharedSoon() {
  clearTimeout(shTimer);
  acctKeep();
  shTimer = setTimeout(async () => {
    if (store.mode === "sb" && !SY.att) return; // bez zasięgu: zmiany w kopii, wyśle je loadShared po połączeniu
    for (const t of SHT) {
      const js = JSON.stringify(shData(t));
      if (js === t._snap) continue;
      try {
        const r = await store.sb
          .from("shared_trips")
          .update({ data: Object.assign(shData(t), { ed: meName() }) })
          .eq("id", t.id);
        if (r && r.error) throw r.error;
        t._snap = js;
        t.ed = meName();
        acctKeep();
        setSaveState("wyjazd zapisany ✓");
      } catch (e) {
        setSaveState("nie udało się zapisać wyjazdu");
        if (!t._warned && navigator.onLine && !/fetch|network|load failed/i.test(String((e && e.message) || e))) {
          t._warned = 1;
          alert(
            "Nie udało się zapisać zmian we wspólnym wyjeździe: " +
              String((e && e.message) || e).slice(0, 90) +
              "\nSprawdź, czy SQL dla wyjazdów został uruchomiony."
          );
        }
        setTimeout(saveSharedSoon, 8000);
      }
    }
  }, 700);
}
const tripSave = () => {
  scheduleSave();
  if (SHT.length) saveSharedSoon();
};
let shTick = 0;
setInterval(() => {
  const v = $("v-wyjazdy");
  if (v && v.classList.contains("on") && !document.hidden && (!SOC.live || ++shTick % 30 === 0)) loadShared(false);
}, 20000);
/* zaproszenia linkiem */
(function () {
  const m = /^#trip\/([0-9a-f-]{36})\.([0-9a-z]+)$/i.exec(location.hash);
  if (m) {
    try {
      sessionStorage.setItem("skibeen.join", m[1] + "." + m[2]);
      history.replaceState(null, "", location.pathname + location.search);
    } catch (e) {}
  }
})();
async function tryJoin() {
  let j = null;
  try {
    j = sessionStorage.getItem("skibeen.join");
  } catch (e) {}
  if (!j || !SBC || !store.sb || RO) return;
  if (!store.authed) return;
  const [tid, tok] = j.split(".");
  try {
    const r = await store.sb.rpc("join_trip", { tid, tok });
    if (r.error) throw r.error;
    sessionStorage.removeItem("skibeen.join");
    await loadShared(true);
    tripOpen = tid;
    tripTab = "p";
    {
      const tj = SHT.find(x => x.id === tid),
        mm = (tj && tj.mode) || "s";
      if (MODE !== mm) setMode(mm);
    }
    show("wyjazdy");
    renderTrips();
    alert("Dołączyłeś do wyjazdu ✓");
  } catch (e) {
    try {
      sessionStorage.removeItem("skibeen.join");
    } catch (_) {}
    alert("Nie udało się dołączyć do wyjazdu: " + String((e && e.message) || e).slice(0, 90) + "\nUstaw nazwę użytkownika w koncie i otwórz link jeszcze raz.");
  }
}
if (SBC)
  setTimeout(() => {
    let j = null;
    try {
      j = sessionStorage.getItem("skibeen.join");
    } catch (e) {}
    if (j && !store.authed && typeof openLogin === "function") openLogin();
  }, 3500);
/* pomocnicze */
const hrs = t => {
  return 0;
  /* czasy tras wyłączone, dopóki nie zostaną zweryfikowane */ const s = String(t || ""),
    nums = (s.match(/\d+(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(",", ".")));
  if (!nums.length) return 0;
  const a = nums.reduce((p, q) => p + q, 0) / nums.length;
  return /min/i.test(s) && !/h/i.test(s) ? a / 60 : a;
};
const dayISO = (from, k) => {
  if (!from) return "";
  const d = new Date(from + "T12:00:00");
  if (isNaN(d)) return "";
  d.setDate(d.getDate() + k - 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};
const dayDate = (from, k) => {
  const iso = dayISO(from, k);
  if (!iso) return "";
  return new Date(iso + "T12:00:00").toLocaleDateString(LOC(), { weekday: "short", day: "numeric", month: "numeric" });
};
const tripDays = t => {
  let n = 3;
  if (t.from && t.to) {
    const a = new Date(t.from),
      b = new Date(t.to);
    if (!isNaN(a) && !isNaN(b)) n = Math.max(1, Math.min(21, Math.round((b - a) / 864e5) + 1));
  }
  (t.items || []).forEach(i => {
    if (i.day > n) n = i.day;
  });
  return n;
};
const tripHike = it => {
  if (it.custom) return { r: undefined, h: undefined };
  if (it.m === "w") return { r: byIdW[it.p], h: undefined };
  const r = byIdS[it.p];
  const h = r && (r.hikes || []).find(z => hkIs(z, it.n) && !z.del);
  return { r, h };
};
const CSYM = { PLN: "zł", EUR: "€", USD: "$", CHF: "CHF", GBP: "£", NOK: "NOK", NZD: "NZ$", ISK: "ISK", KGS: "KGS" },
  CBUILT = ["PLN", "EUR", "USD", "CHF", "GBP", "NOK", "NZD", "ISK"],
  CMAN = ["KGS"];
const cNorm = c => {
  c = String(c || "").trim();
  const u = c.toUpperCase();
  return !c || c === "zł" || u === "PLN" ? "PLN" : c === "€" ? "EUR" : c === "$" ? "USD" : u.slice(0, 6);
};
const baseC = t => cNorm(t.cur);
const allC = t => [...new Set([...CBUILT, ...CMAN, ...(t.cc || []), baseC(t)])];
const cRate = (t, k) => (k === baseC(t) ? 1 : t.rt && t.rt[k] > 0 ? t.rt[k] : null);
const convC = (t, c) => {
  const k = cNorm(c.cu || t.cur);
  if (k === baseC(t)) return c.a;
  if (c.fr > 0) return c.a * c.fr;
  const r = cRate(t, k);
  return r == null ? null : c.a * r;
};
const money = (n, cur) => {
  const k = cNorm(cur);
  return (Math.round(n * 100) / 100).toLocaleString(LOC(), { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " " + (CSYM[k] || k);
};
const dtNow = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
async function fxAt(t, cu, dt) {
  const b = baseC(t),
    day = String(dt || "").slice(0, 10),
    cur = cRate(t, cu);
  if (cu === b || !day || day >= dtNow().slice(0, 10) || (t.rs && t.rs[cu] === "m") || !CBUILT.includes(b) || !CBUILT.includes(cu))
    return { fr: cu === b ? undefined : cur };
  try {
    const r = await fetch("https://api.frankfurter.dev/v1/" + day + "?base=" + b + "&symbols=" + cu);
    if (!r.ok) throw 0;
    const j = await r.json(),
      v = j.rates && j.rates[cu];
    if (v > 0) return { fr: Math.round(1e6 / v) / 1e6, fd: day };
  } catch (e) {}
  return { fr: cur, fail: true };
}
let FXBUSY = false,
  FXFAIL = 0;
async function fxRefresh(t, force) {
  if (FXBUSY || (!force && Date.now() - FXFAIL < 3e5)) return false;
  const b = baseC(t);
  if (!CBUILT.includes(b)) return false;
  const ks = allC(t).filter(k => k !== b && CBUILT.includes(k) && t.rs[k] !== "m");
  if (!ks.length) return false;
  if (!force && t.rd && Date.now() - t.rd < 432e5 && ks.every(k => t.rt[k] > 0)) return false;
  FXBUSY = true;
  try {
    const r = await fetch("https://api.frankfurter.dev/v1/latest?base=" + b + "&symbols=" + ks.join(","));
    if (!r.ok) throw 0;
    const j = await r.json();
    let ch = false;
    ks.forEach(k => {
      const v = j.rates && j.rates[k];
      if (v > 0) {
        t.rt[k] = Math.round(1e6 / v) / 1e6;
        t.rs[k] = "a";
        ch = true;
      }
    });
    if (ch) {
      t.rd = Date.now();
      return true;
    }
    FXFAIL = Date.now();
  } catch (e) {
    FXFAIL = Date.now();
  } finally {
    FXBUSY = false;
  }
  return false;
}
function tripRange(t) {
  if (!t.from) return "";
  const f = x => new Date(x + "T12:00:00").toLocaleDateString(LOC(), { day: "numeric", month: "short" });
  return t.to && t.to > t.from ? f(t.from) + " – " + f(t.to) : f(t.from);
}
const tripPeople = t => (t.shared ? [t.owner_name, ...(t.members || [])] : [meName() || "ja"]);
const seenGet = () => {
  try {
    return JSON.parse(localStorage.getItem("skibeen.tseen") || "{}");
  } catch (e) {
    return {};
  }
};
const seenSet = (id, ms) => {
  try {
    const m = seenGet();
    m[id] = ms;
    localStorage.setItem("skibeen.tseen", JSON.stringify(m));
  } catch (e) {}
};
const tripIsNew = t => t.shared && t.ed && t.ed !== meName() && t._upd && new Date(t._upd).getTime() > (seenGet()[t.id] || 0);
const km2 = (a, b) => {
  const R0 = 6371,
    rad = Math.PI / 180,
    dl = (b.y - a.y) * rad,
    dn = (b.x - a.x) * rad,
    h = Math.sin(dl / 2) ** 2 + Math.cos(a.y * rad) * Math.cos(b.y * rad) * Math.sin(dn / 2) ** 2;
  return 2 * R0 * Math.asin(Math.sqrt(h));
};
const votes = it => {
  const v = it.v || {};
  let up = 0,
    dn = 0;
  Object.values(v).forEach(x => {
    if (x > 0) up++;
    else if (x < 0) dn++;
  });
  return { up, dn, sc: up - dn };
};
const WX = {};
const WXI = c =>
  c === 0
    ? IC.sun
    : c <= 2
      ? IC.psun
      : c === 3
        ? IC.cloud
        : c <= 48
          ? IC.fog
          : c <= 57
            ? IC.rain
            : c <= 67
              ? IC.rain
              : c <= 77
                ? IC.csnow
                : c <= 82
                  ? IC.rain
                  : c <= 86
                    ? IC.csnow
                    : IC.storm;
async function wxFor(lat, lon, iso, elv) {
  const k = lat.toFixed(2) + "|" + lon.toFixed(2) + "|" + iso + (elv ? "|" + elv : "");
  if (k in WX) return WX[k];
  const EL = elv ? "&elevation=" + elv : "";
  const diff = (new Date(iso + "T12:00:00") - new Date()) / 864e5;
  const q = "&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,windspeed_10m_max&timezone=auto";
  try {
    if (diff >= -1 && diff <= 15) {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}${q}${EL}&start_date=${iso}&end_date=${iso}`);
      const j = await r.json();
      const d = j && j.daily;
      if (d && d.time && d.time.length)
        return (WX[k] = {
          el: j.elevation,
          c: d.weathercode[0],
          hi: d.temperature_2m_max[0],
          lo: d.temperature_2m_min[0],
          p: d.precipitation_probability_max[0],
          w: d.windspeed_10m_max[0]
        });
      return (WX[k] = null);
    }
    if (diff > 15) {
      const y = String(+iso.slice(0, 4) - 1 - Math.max(0, Math.floor((diff - 15) / 365))) + iso.slice(4);
      const r = await fetch(
        `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max&timezone=auto${EL}&start_date=${y}&end_date=${y}`
      );
      const j = await r.json();
      const d = j && j.daily;
      if (d && d.time && d.time.length && d.temperature_2m_max[0] != null)
        return (WX[k] = {
          el: j.elevation,
          c: d.weathercode[0],
          hi: d.temperature_2m_max[0],
          lo: d.temperature_2m_min[0],
          p: null,
          mm: d.precipitation_sum[0],
          w: d.windspeed_10m_max[0],
          est: 1
        });
    }
    return (WX[k] = null);
  } catch (e) {
    return null;
  }
}
const WXN = {};
async function wxNow(r) {
  if (!r || r.y == null || r.x == null) return null;
  const c = WXN[r.id];
  if (c && Date.now() - c.at < 108e5) return c.v;
  try {
    const el = r.e > 0 ? "&elevation=" + Math.round(r.e) : "";
    const j = await (
      await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${r.y}&longitude=${r.x}${el}&current=temperature_2m,weather_code&hourly=snow_depth&daily=snowfall_sum&forecast_days=3&timezone=auto`
      )
    ).json();
    if (!j || !j.current) throw 0;
    let d = null;
    const h = j.hourly;
    if (h && h.snow_depth && h.time) {
      let ix = h.time.indexOf(String(j.current.time).slice(0, 13) + ":00");
      if (ix < 0) ix = 0;
      if (h.snow_depth[ix] != null) d = Math.round(h.snow_depth[ix] * 100);
    }
    const sf = j.daily && j.daily.snowfall_sum ? Math.round(j.daily.snowfall_sum.reduce((q, x) => q + (+x || 0), 0)) : 0;
    const v = { t: j.current.temperature_2m, c: j.current.weather_code, d, s3: sf };
    WXN[r.id] = { at: Date.now(), v };
    return v;
  } catch (e) {
    return null;
  }
}
/* Open-Meteo (CC BY 4.0) wymaga linku przy pogodzie */
const WXSRC = `<a class="wxsrc" href="https://open-meteo.com/" target="_blank" rel="noopener">Pogoda: Open-Meteo.com</a>`;
function wxSrc(box) {
  if (box && !box.querySelector(":scope>.wxsrc")) box.insertAdjacentHTML("beforeend", WXSRC);
}
function wxNowHtml(r, w) {
  return `${WXI(w.c)} ${Math.round(w.t)}°C${w.d != null && w.d >= 1 ? " · śnieg " + w.d + " cm" : ""}${w.s3 >= 1 ? " · +" + w.s3 + " cm w 3 dni" : ""}${r.e > 0 && MODE === "w" ? ` <span style="opacity:.6">(na ${r.e} m)</span>` : ""}`;
}
const PACK_PRESETS = {
  ski: {
    name: "Narty",
    items: [
      "Ubezpieczenie z NNW i ratownictwem",
      "Dowód / paszport / EKUZ",
      "Karnet / ski pass",
      "Rezerwacja noclegu i wypożyczalni",
      "Gotówka / karta",
      "Winiety / łańcuchy na koła (jeśli autem)",
      "Buty narciarskie",
      "Narty / deska + kijki (jeśli własne)",
      "Kask",
      "Gogle (+ zapasowa szyba)",
      "Okulary przeciwsłoneczne",
      "Rękawice (+ zapasowe)",
      "Kurtka narciarska",
      "Spodnie narciarskie",
      "Bielizna termoaktywna",
      "Warstwa środkowa (polar)",
      "Skarpety narciarskie",
      "Komin / kominiarka",
      "Czapka",
      "Krem z filtrem",
      "Pomadka ochronna",
      "Ogrzewacze do rąk i stóp",
      "Ciepłe buty na po nartach",
      "Ubrania na wieczór",
      "Plecak narciarski",
      "Ochraniacz na plecy (opcjonalnie)",
      "Powerbank",
      "Ładowarka + kabel",
      "Apteczka + leki osobiste",
      "Kosmetyki + ręcznik",
      "Strój na basen / saunę"
    ]
  },
  lato: {
    name: "Góry latem",
    items: [
      "Ubezpieczenie (z ratownictwem górskim)",
      "Dowód / paszport / EKUZ",
      "Gotówka / karta",
      "Rezerwacja schroniska / noclegu",
      "Prognoza pogody i plan trasy",
      "Mapa offline + aplikacja Ratunek",
      "Buty trekkingowe",
      "Plecak (20–30 l) + pokrowiec przeciwdeszczowy",
      "Kurtka przeciwdeszczowa",
      "Polar / warstwa ocieplająca",
      "Spodnie trekkingowe",
      "Koszulki szybkoschnące",
      "Zapasowe skarpety + bielizna",
      "Czapka i rękawiczki",
      "Czapka z daszkiem + okulary",
      "Chusta / komin",
      "Krem z filtrem",
      "Środek na komary i kleszcze",
      "Bidon / woda",
      "Przekąski / batony / lunch",
      "Kijki trekkingowe",
      "Czołówka",
      "Powerbank + ładowarka",
      "Apteczka + plastry na odciski",
      "Folia NRC",
      "Strój kąpielowy + szybkoschnący ręcznik",
      "Wkładka do schroniska (jeśli nocleg)"
    ]
  },
  zima: {
    name: "Góry zimą",
    items: [
      "Ubezpieczenie (z ratownictwem górskim)",
      "Dowód / paszport / EKUZ",
      "Gotówka / karta",
      "Prognoza pogody i komunikat lawinowy",
      "Mapa offline + aplikacja Ratunek",
      "Buty zimowe z wysoką cholewką",
      "Raki / raczki",
      "Czekan (jeśli trasa tego wymaga)",
      "Kijki z talerzykami",
      "Stuptuty",
      "Bielizna termoaktywna",
      "Warstwa ocieplająca (polar / puch)",
      "Kurtka hardshell",
      "Spodnie zimowe / softshell",
      "Skarpety wełniane + zapasowe",
      "Czapka + komin",
      "Rękawice cienkie, grube i zapasowe",
      "Gogle / okulary (kat. 3–4)",
      "Krem z filtrem + pomadka",
      "Plecak + pokrowiec",
      "Termos z ciepłą herbatą",
      "Przekąski / batony / lunch",
      "Czołówka + zapasowe baterie",
      "Powerbank + ładowarka",
      "Apteczka + folia NRC",
      "Ogrzewacze do rąk i stóp",
      "Zestaw lawinowy: detektor, sonda, łopata (poza szlakiem)",
      "Ubrania na zmianę do auta"
    ]
  }
};
const PACK_KIND = m => (m === "w" ? "ski" : PACK_PRESETS[m] ? m : "lato");
const packDef = m => PACK_PRESETS[PACK_KIND(m)].items;
function applyTheme() {
  let v = "light";
  try {
    v = localStorage.getItem("skibeen.theme") || "light";
  } catch (e) {}
  const light = v === "light" || (v === "auto" && matchMedia("(prefers-color-scheme: light)").matches);
  document.body.classList.toggle("light", light);
  syncBars();
}
function syncBars() {
  try {
    if (typeof applyAccent === "function") applyAccent();
    let c = getComputedStyle(document.body).getPropertyValue("--bg").trim();
    if (!c) return;
    if (document.getElementById("tour") && /^#[0-9a-f]{6}$/i.test(c))
      c =
        "#" +
        [5, 10, 20]
          .map((d, i) =>
            Math.round(parseInt(c.substr(1 + 2 * i, 2), 16) * 0.22 + d * 0.78)
              .toString(16)
              .padStart(2, "0")
          )
          .join("");
    /* w poradniku paski Safari ciemnieją razem z ekranem */ const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = c;
    document.documentElement.style.backgroundColor = c;
  } catch (e) {}
}
let shPend = false,
  costEditId = null,
  cmOpen = new Set(),
  tripPrev = 0;
const PCOL = ["#ff7b8a", "#5ad1ff", "#ffd35a", "#38e0a0", "#c792ff", "#ff9f5a", "#7ab8ff", "#b6e35a"];
let PCM = {};
const pcHash = n => {
  let h = 0;
  for (const ch of String(n || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % PCOL.length;
};
const pc = n => PCM[n] || PCOL[pcHash(n)];
/* kolor nicku jako tekst: na jasnym tle przyciemniony (--nkm w app.css) */
const pct = n => `color-mix(in srgb, ${pc(n)} var(--nkm, 100%), #0b1526)`;
const pn = n => `<b style="color:${pct(n)}">@${esc(n)}</b>`;
const pcAssign = ppl => {
  PCM = {};
  const used = new Set();
  ppl.forEach(p => {
    let i = pcHash(p),
      k = 0;
    while (used.has(i) && k++ < PCOL.length) i = (i + 1) % PCOL.length;
    used.add(i);
    PCM[p] = PCOL[i];
  });
};
