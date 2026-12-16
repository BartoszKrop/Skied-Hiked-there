/* === „Pinezki” (tylko admin): punkty bez współrzędnych po kolei, propozycje z OpenStreetMap / pliku z Colaba, klik w mapę lub wpis ręczny.
   Zapis: nakładka extra_places „ovr:<hub>”, pole ll {nazwa punktu: [lon, lat]} (czyta applyExtra) === */
const PIN_REG = { alp: ["CH", "AT", "IT", "FR", "DE", "SI", "LI"], far: ["KG", "NZ", "IS", "NO"], PL: ["PL"] };
const PINS = { auto: null, cc: "alp", skip: new Set(), file: [], n: 0, last: null, front: null };
/* pominięte pamiętane na tym urządzeniu (Pomiń przeżywa zamknięcie okna); „Przywróć pominięte” czyści */
try {
  JSON.parse(localStorage.getItem("pinSkip") || "[]").forEach(k => PINS.skip.add(k));
} catch (e) {}
function pinSkipSave() {
  try {
    localStorage.setItem("pinSkip", JSON.stringify([...PINS.skip]));
  } catch (e) {}
}
const pinKey = h => h.on || h.n;
function pinTodo() {
  const L = SUMMER.R.filter(r => r.hikes && (!PINS.cc || PIN_REG[PINS.cc].includes(r.c.split(",")[0]))).flatMap(r =>
    r.hikes.filter(h => !h.del && !h.rt && !(h.ll && h.ll.length === 2) && !PINS.skip.has(r.id + "|" + pinKey(h))).map(h => ({ r, h }))
  );
  const i = PINS.front ? L.findIndex(x => x.r.id + "|" + pinKey(x.h) === PINS.front) : -1;
  if (i > 0) L.unshift(L.splice(i, 1)[0]);
  return L;
}
/* „49.20, 20.07”, „49,2013 20,0709” albo link z @lat,lon → [lon, lat] */
function pinParse(t) {
  let s = String(t || "").trim();
  if (!/\d\.\d/.test(s)) s = s.replace(/(\d),(\d)/g, "$1.$2");
  const m = s.match(/(-?\d{1,2}\.\d+)\D+?(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const y = +m[1],
    x = +m[2];
  return Math.abs(y) <= 90 && Math.abs(x) <= 180 ? [+x.toFixed(5), +y.toFixed(5)] : null;
}
async function pinSearch(q, r) {
  const vb = [r.x - 0.35, r.y + 0.28, r.x + 0.35, r.y - 0.28].join(",");
  const res = await fetch(
    "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=pl&bounded=1&viewbox=" + vb + "&q=" + encodeURIComponent(q)
  );
  return (await res.json()).map(p => ({ ll: [+(+p.lon).toFixed(5), +(+p.lat).toFixed(5)], name: String(p.display_name).slice(0, 80), type: p.type }));
}
/* tryb automatyczny: zapisuje tylko trafienia o tej samej nazwie, w pobliżu miejsca i bez drugiego, odległego kandydata */
const pinNorm = s =>
  String(s || "")
    .replace(/\([^)]*\)/g, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
const pinKm = (a, b) => Math.hypot((a[0] - b[0]) * 111 * Math.cos((a[1] * Math.PI) / 180), (a[1] - b[1]) * 111);
function pinSure(q, r, res) {
  const want = pinNorm(q),
    ok = res
      .filter(p => ["natural", "water", "waterway", "tourism", "place", "mountain_pass", "aerialway", "historic", "leisure"].includes(p.category))
      .filter(p =>
        [p.name, ...Object.values(p.namedetails || {})].some(n =>
          String(n || "")
            .split(";")
            .some(x => pinNorm(x) === want)
        )
      )
      .map(p => [+(+p.lon).toFixed(5), +(+p.lat).toFixed(5)])
      .filter(ll => pinKm(ll, [r.x, r.y]) <= 25);
  return ok.length && ok.every(ll => pinKm(ll, ok[0]) <= 3) ? ok[0] : null;
}
async function pinAuto() {
  const L = pinTodo().filter(x => x.r.x != null),
    job = (PINS.auto = { stop: false });
  let done = 0,
    hit = 0,
    fail = 0,
    buf = {};
  const say = t => {
    if ($("pnast")) $("pnast").textContent = t;
    if ($("pnauto")) $("pnauto").textContent = "■ Przerwij";
  };
  const flush = async r => {
    const add = buf;
    buf = {};
    if (!Object.keys(add).length) return;
    await ovrApply(r, "s", x => {
      x.ll = Object.assign({}, x.ll, add);
      return x;
    });
    hit += Object.keys(add).length;
    PINS.n += Object.keys(add).length;
  };
  try {
    for (let k = 0; k < L.length && !job.stop && $("pnast") && fail < 5; k++) {
      const { r, h } = L[k],
        q = h.n.replace(/\s*\([^)]*\)/g, "").trim();
      say(`Sprawdzam ${k + 1} / ${L.length}: ${q} · zapisane: ${hit + Object.keys(buf).length}`);
      try {
        const vb = [r.x - 0.35, r.y + 0.25, r.x + 0.35, r.y - 0.25].join(",");
        const res = await fetch(
          "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&namedetails=1&bounded=1&viewbox=" + vb + "&q=" + encodeURIComponent(q)
        );
        if (!res.ok) throw new Error(res.status);
        const ll = pinSure(q, r, await res.json());
        if (ll) buf[pinKey(h)] = ll;
        fail = 0;
      } catch (e) {
        fail++;
      }
      done++;
      if (!L[k + 1] || L[k + 1].r !== r) await flush(r);
      await new Promise(z => setTimeout(z, 1200));
    }
    if (L[done - 1]) await flush(L[done - 1].r);
  } catch (e) {
    toast("Nie udało się zapisać: " + String((e && e.message) || e).slice(0, 60));
  }
  PINS.auto = null;
  if (!$("pnast")) return;
  openPins();
  toast(`Zapisane automatycznie: ${hit} z ${done} sprawdzonych` + (fail >= 5 ? ". Wyszukiwarka przestała odpowiadać, spróbuj później." : ""));
}
function openPins() {
  if (!store.admin) return;
  const L = pinTodo(),
    cur = L[0],
    ov = ovBox();
  ov.innerHTML = `<div class="card hmc rtc"><button type="button" class="ovx" id="pnx" aria-label="Zamknij">✕</button><h3>Pinezki</h3><div class="sub">Zostało ${L.length} · zapisane teraz: ${PINS.n}</div>
<div class="seg" id="pncc" style="margin-bottom:8px">${[
    ["alp", "Alpy"],
    ["far", "KG·NZ·IS·NO"],
    ["PL", "Polska"],
    ["", "Wszystkie"]
  ]
    .map(([k, l]) => `<button type="button" data-c="${k}" class="${PINS.cc === k ? "on" : ""}">${l}</button>`)
    .join("")}</div>
${cur ? `<button type="button" class="btn pri" id="pnauto" style="width:100%">⚡ Uzupełnij automatycznie pewne (${L.length})</button><div class="small" id="pnast" style="margin:4px 2px 10px">Ok. ${Math.ceil((L.length * 1.3) / 60)} min. Zostaw to okno otwarte. Wątpliwe zostaną do ręcznego zatwierdzenia.</div>` : ""}
${
  cur
    ? `<div class="rtit"><span><b>${esc(cur.h.n)}</b><small>${esc(cur.r.n)}</small></span><a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(cur.h.n + " " + cur.r.n.replace(/\s*\([^)]*\)/g, ""))}">Google ↗</a></div>
<div id="pnmap" class="rtmap" style="margin-top:8px"></div>
<div style="display:flex;gap:8px"><input type="search" id="pnq" class="rtq" value="${esc(cur.h.n.replace(/\s*\([^)]*\)/g, ""))}"><button type="button" class="btn" id="pngo">Szukaj</button></div>
<div id="pnres" class="small">Szukam…</div>
<input id="pnll" class="rtq" style="margin-top:8px" placeholder="Albo ręcznie: 49.2013, 20.0709" autocomplete="off">
<div class="rtbtns"><button type="button" class="btn" id="pnskip">Pomiń (bez pinezki)</button><button type="button" class="btn pri" id="pnok" disabled>Zapisz i dalej</button></div>`
    : `<p class="small">Nie ma już punktów bez pinezki.</p>`
}
<div class="rtlinks">${PINS.last ? `<a href="#" id="pnundo" class="small">↶ Cofnij: ${esc(PINS.last.h.n)}</a> · ` : ""}${PINS.skip.size ? `<a href="#" id="pnrest" class="small">Przywróć pominięte (${PINS.skip.size})</a> · ` : ""}<label class="small" style="cursor:pointer">Wczytaj plik z Colaba (szlaki_ll.json)<input type="file" id="pnf" accept=".json" hidden></label></div></div>`;
  $("pnx").onclick = closeAccount;
  $("pncc")
    .querySelectorAll("button")
    .forEach(
      b =>
        (b.onclick = () => {
          PINS.cc = b.dataset.c;
          openPins();
        })
    );
  if ($("pnauto")) $("pnauto").onclick = () => (PINS.auto ? (PINS.auto.stop = true) : pinAuto());
  $("pnf").onchange = async e => {
    try {
      PINS.file = JSON.parse(await e.target.files[0].text());
      openPins();
    } catch (x) {
      toast("Nie udało się odczytać pliku");
    }
  };
  if ($("pnundo"))
    $("pnundo").onclick = async e => {
      e.preventDefault();
      const u = PINS.last,
        k = pinKey(u.h);
      try {
        await ovrApply(u.r, "s", x => {
          const l = Object.assign({}, x.ll);
          delete l[k];
          x.ll = l;
          return x;
        });
        delete u.h.ll;
        PINS.n--;
        PINS.front = u.r.id + "|" + k;
        PINS.last = null;
        openPins();
      } catch (x) {
        toast("Nie udało się cofnąć: " + String((x && x.message) || x).slice(0, 60));
      }
    };
  if ($("pnrest"))
    $("pnrest").onclick = e => {
      e.preventDefault();
      PINS.skip.clear();
      pinSkipSave();
      openPins();
    };
  if (!cur) return;
  PINS.front = null;
  const { r, h } = cur,
    id = r.id + "|" + pinKey(h);
  let sel = null,
    map = null,
    mk = null;
  const alive = () => $("pnll") && $("pnll").dataset.id === id;
  $("pnll").dataset.id = id;
  const pick = (ll, fromInput) => {
    sel = ll;
    $("pnok").disabled = !ll;
    if (!ll) return;
    if (!fromInput) $("pnll").value = ll[1] + ", " + ll[0];
    if (!map) return;
    if (!mk) {
      mk = new maplibregl.Marker({ draggable: true, color: "#d2a679" }).setLngLat(ll).addTo(map);
      mk.on("dragend", () => {
        const p = mk.getLngLat();
        pick([+p.lng.toFixed(5), +p.lat.toFixed(5)]);
      });
    } else mk.setLngLat(ll);
    map.easeTo({ center: ll, zoom: Math.max(map.getZoom(), 12.5), duration: 300 });
  };
  /* propozycja z Colaba (jeśli jest) zawsze pierwsza */
  const fromFile = PINS.file.filter(x => x.hub === r.id && x.n === h.n).map(x => ({ ll: x.ll, name: "Colab: " + (x.match || x.n), type: x.type }));
  const search = async () => {
    let found = [];
    try {
      found = await pinSearch($("pnq").value.trim(), r);
    } catch (e) {}
    if (!alive()) return;
    const C = fromFile.concat(found);
    $("pnres").innerHTML = C.length
      ? C.map((c, i) => `<button type="button" class="rtsg" data-i="${i}">${esc(c.name)} <small>${esc(c.type || "")}</small></button>`).join("")
      : "Brak propozycji. Zmień nazwę, kliknij w mapę albo wpisz współrzędne.";
    $("pnres")
      .querySelectorAll("button")
      .forEach(b => (b.onclick = () => pick(C[+b.dataset.i].ll)));
    if (C.length && !sel) pick(C[0].ll);
  };
  $("pngo").onclick = () => {
    sel = null;
    search();
  };
  $("pnq").onkeydown = e => {
    if (e.key === "Enter") $("pngo").onclick();
  };
  $("pnll").oninput = () => pick(pinParse($("pnll").value), true);
  $("pnskip").onclick = () => {
    PINS.skip.add(id);
    pinSkipSave();
    openPins();
  };
  $("pnok").onclick = async () => {
    if (!sel) return;
    $("pnok").disabled = true;
    const ll = sel.slice();
    try {
      await ovrApply(r, "s", x => {
        x.ll = Object.assign({}, x.ll, { [pinKey(h)]: ll });
        return x;
      });
      PINS.n++;
      PINS.last = { r, h };
      openPins();
    } catch (e) {
      $("pnok").disabled = false;
      toast("Nie udało się zapisać: " + String((e && e.message) || e).slice(0, 60));
    }
  };
  search();
  mlLoad()
    .then(() => {
      if (!alive()) return;
      map = new maplibregl.Map({
        container: "pnmap",
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: [r.x, r.y],
        zoom: 11,
        attributionControl: { compact: true },
        dragRotate: false
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      map.on("click", e => pick([+e.lngLat.lng.toFixed(5), +e.lngLat.lat.toFixed(5)]));
      if (sel) pick(sel);
    })
    .catch(() => {});
}
