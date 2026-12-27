/* === „Pomoc w górach”: pełny ekran z pozycją i numerami ratunkowymi; działa bez sieci, położenia nigdzie nie wysyła === */
const SOSNUM = { PL: "601 100 300", SK: "18300", CZ: "+420 1210", AT: "140", CH: "1414" },
  SOSTEL = { PL: "+48601100300", SK: "18300", CZ: "+4201210", AT: "140", CH: "1414" };
const sosE = () => $("sos");
function sosClose() {
  const b = sosE();
  if (!b) return;
  if (b._w != null) navigator.geolocation.clearWatch(b._w);
  b.remove();
  lwSync();
}
/* najbliższy cel (latem punkt, zimą ośrodek) i jego kraj */
function sosNear(q) {
  let best = null;
  R.forEach(r => {
    const L = MODE === "w" ? [[r, [r.x, r.y], r.n]] : (r.hikes || []).filter(onMap).map(g => [r, g.ll, g.n]);
    L.forEach(([r, ll, n]) => {
      if (!ll || Math.abs(ll[1] - q.y) > 1.5) return;
      const d = km2(q, { x: ll[0], y: ll[1] });
      if (!best || d < best.d) best = { r, n, d };
    });
  });
  return best;
}
/* c = kraj strony, z której otwarto ekran (zanim przyjdzie położenie) */
function sosOpen(c) {
  if (sosE()) return;
  hideNickPop();
  const b = document.createElement("section");
  b.id = "sos";
  b.setAttribute("role", "dialog");
  b.setAttribute("aria-label", tr("Pomoc w górach"));
  b._x = sosClose;
  document.body.append(b);
  let q = ME ? { x: ME.x, y: ME.y } : null,
    err = "";
  const draw = () => {
    const n = q && sosNear(q),
      cc = String((n && n.d < 50 ? n.r.c : q ? "" : c) || "").slice(0, 2),
      num = SOSNUM[cc],
      pos = q ? `${q.y.toFixed(5)}, ${q.x.toFixed(5)}` : "";
    b.innerHTML = `<div class="sosin"><div class="sosh"><h2>${tr("Pomoc w górach")}</h2><button type="button" id="sosx" aria-label="${tr("Zamknij")}">✕</button></div>
<div class="sospos">${pos || tr(err || "Ustalam położenie…")}</div>${
      q
        ? `<dl>${q.acc ? `<div><dt>${tr("Dokładność")}</dt><dd>±${Math.round(q.acc)} m</dd></div>` : ""}${q.alt != null ? `<div><dt>${tr("Wysokość")}</dt><dd>${Math.round(q.alt)} m</dd></div>` : ""}${n ? `<div><dt>${tr("Najbliżej")}</dt><dd>${esc(n.n)} · ${kmTxt(n.d)}</dd></div>` : ""}</dl>`
        : ""
    }
<a class="soscall" href="tel:${num ? SOSTEL[cc] : "112"}"><small>${tr(num ? "Ratownictwo górskie" : "Numer alarmowy")}${num ? " · " + esc(tr(CN[cc] || cc)) : ""}</small>${tr("Zadzwoń")} ${num || "112"}</a>
<div class="sosrow">${num ? `<a href="tel:112">112</a>` : ""}<button type="button" id="soscp"${pos ? "" : " disabled"}>${tr("Kopiuj pozycję")}</button></div>
<h3>${tr("Powiedz po kolei:")}</h3><ol><li>${tr("gdzie jesteś i co się stało")}</li><li>${tr("ile osób")}</li><li>${tr("jaka pogoda")}</li></ol></div>`;
    $("sosx").onclick = sosClose;
    $("soscp").onclick = () =>
      navigator.clipboard
        .writeText(pos)
        .then(() => toast(tr("Skopiowano pozycję")))
        .catch(() => toast(tr("Nie udało się skopiować")));
  };
  draw();
  if (navigator.geolocation)
    b._w = navigator.geolocation.watchPosition(
      p => {
        q = { x: p.coords.longitude, y: p.coords.latitude, acc: p.coords.accuracy, alt: p.coords.altitude };
        draw();
      },
      e => {
        err = e.code === 1 ? "Brak zgody na położenie" : "Nie udało się ustalić położenia";
        if (!q) draw();
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  else {
    err = "Ta przeglądarka nie podaje położenia";
    draw();
  }
  lwSync();
}
