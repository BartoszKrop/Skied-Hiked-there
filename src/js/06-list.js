/* kolejność: kraje alfabetycznie, a w kraju miejsca „po sąsiedzku" (najbliższy kolejny od północnego zachodu) */
function geoOrder(a) {
  const g = {};
  a.forEach(r => {
    (g[r.c.split(",")[0]] = g[r.c.split(",")[0]] || []).push(r);
  });
  const out = [];
  Object.keys(g)
    .sort((x, y) => cname(x).localeCompare(cname(y), "pl"))
    .forEach(c => {
      const L = g[c].filter(r => r.x != null && r.y != null),
        rest = g[c].filter(r => r.x == null || r.y == null);
      if (L.length) {
        let cur = L.reduce((m, r) => (r.x + r.y < m.x + m.y ? r : m), L[0]);
        const left = new Set(L);
        while (left.size) {
          left.delete(cur);
          out.push(cur);
          if (!left.size) break;
          let best = null,
            bd = 1e18;
          left.forEach(r => {
            const d = (r.x - cur.x) ** 2 + (r.y - cur.y) ** 2;
            if (d < bd) {
              bd = d;
              best = r;
            }
          });
          cur = best;
        }
      }
      rest.sort((x, y) => y.k - x.k).forEach(r => out.push(r));
    });
  return out;
}
/* ---------- lista ---------- */
let statRank = { w: "visits", s: "hikerate" },
  fStat = "all",
  fCountry = "",
  fSort = "c",
  fQ = "",
  fMinKm = 0,
  fMinEl = 0,
  fGroup = "",
  fMinR = 0,
  fMinN = 0,
  fMinC = 0,
  fPrice = 0,
  fView = "p",
  fWx = "",
  fCat = "",
  fHd = "" /* lato: trudności celu po przecinku, puste = każda */,
  fHt = "" /* lato: czas celu: 3 (do 3 h), 6 (3–6 h), d (dłużej) */,
  fFilm = "",
  filmMode = false,
  fWd = 0,
  fWs = 0,
  fWc = 0,
  WXFAIL = 0;
const PT_NAMES = ["", "budżetowy", "średni", "drogi", "burżujski"];
const PT_TOP =
  /zermatt|st\.? moritz|courchevel|tignes|val d.is[eè]re|4 vall[eé]es|verbier|lech|z[uü]rs|cortina|kitz|gstaad|meg[eè]ve|m[eé]ribel|val thorens|davos|klosters|parsenn|crans-montana|st\. anton/i;
function priceTier(r) {
  if (r.pt) return +r.pt;
  if (r._pt) return r._pt;
  const cs = String(r.c).split(","),
    c = cs[0],
    big = r.k >= 100;
  let t;
  if (cs.includes("CH")) t = r.k < 40 ? 2 : 3;
  else if (["PL", "SK", "CZ", "SI"].includes(c)) t = 1;
  else if (["AT", "IT", "FR"].includes(c)) t = r.k < 30 ? 1 : big ? 3 : 2;
  else t = 2;
  if (PT_TOP.test(r.n + " " + (r.l || ""))) t = 4;
  return (r._pt = t);
}
const pbadge = r => {
  return "";
  const t = priceTier(r);
  return `<span class="pbadge p${t}" title="Szacunkowa kategoria cen: ${PT_NAMES[t]}"><b>${"$".repeat(t)}</b><i>${"$".repeat(4 - t)}</i></span>`;
};
const WXA = {};
let WXL = null;
const wxa = id => WXA[MODE + ":" + id];
const wxOn = () => !!fWx || !!fWs || !!fWc || fSort === "ws" || fSort === "wd" || fSort === "wp" || fSort === "wc";
const wxAvg = a => {
  const v = (a || []).slice(0, 7).filter(x => x != null);
  return v.length ? v.reduce((q, x) => q + x, 0) / v.length : null;
};
const wxV = (w, k) => (fWd === 7 ? (k === "s" ? (w.s || []).slice(0, 7).reduce((q, x) => q + (+x || 0), 0) : wxAvg(w[k])) : w[k] ? w[k][fWd] : null);
const wxOk = r => {
  if (!fWx && !fWs && !fWc) return true;
  const w = wxa(r.id);
  if (!w) return false;
  if (fWs && !(w.d != null && w.d >= fWs)) return false;
  if (fWc && !(wxV(w, "c") != null && wxV(w, "c") <= fWc)) return false;
  if (!fWx) return true;
  return fWx === "dry" ? wxV(w, "p") != null && wxV(w, "p") <= (fWd === 7 ? 30 : 10) : (wxV(w, "s") || 0) >= 1;
};
const wxChip = r => {
  const w = wxa(r.id);
  if (!w) return "";
  const p = wxV(w, "p"),
    sn = wxV(w, "s"),
    cl = wxV(w, "c");
  return (
    " · " +
    (p == null ? "" : (fWd === 7 ? "Ø " : "") + (MODE === "w" ? IC.csnow : IC.rain) + " " + Math.round(p) + "%") +
    (cl != null ? " · " + IC.cloud + " " + Math.round(cl) + "%" : "") +
    (sn >= 0.5 ? " · " + IC.snow + " " + Math.round(sn) + " cm" : "") +
    (MODE === "w" && w.d != null ? " · " + IC.ski + " " + w.d + " cm" : "")
  );
};
const wxMetric = (r, k) => {
  const w = wxa(r.id);
  if (!w) return null;
  return k === "wc"
    ? wxV(w, "c") != null
      ? -wxV(w, "c")
      : null
    : k === "wd"
      ? w.d == null
        ? -1
        : w.d
      : k === "ws"
        ? wxV(w, "s") || 0
        : -(wxV(w, "p") == null ? 101 : wxV(w, "p"));
};
const fixWxOpts = m => {
  const fs = $("fwsort"),
    fx = $("fwx");
  [
    ["ws", "Najwięcej świeżego śniegu"],
    ["wd", "Największa pokrywa"]
  ].forEach(([v, t]) => {
    const o = fs.querySelector(`option[value="${v}"]`);
    if (m === "w" && !o) {
      const n = document.createElement("option");
      n.value = v;
      n.textContent = t;
      fs.insertBefore(n, fs.querySelector('option[value="wp"]'));
    } else if (m !== "w" && o) o.remove();
  });
  fs.querySelector('option[value="wp"]').textContent = "Najmniejsza szansa opadów";
  ddShow($("fws"), m === "w");
  {
    const o = fs.querySelector('option[value="wc"]');
    if (!o) {
      const n = document.createElement("option");
      n.value = "wc";
      n.textContent = "Najmniej chmur";
      fs.append(n);
    }
  }
  const so = fx.querySelector('option[value="snow"]');
  if (m === "w" && !so) {
    const n = document.createElement("option");
    n.value = "snow";
    n.textContent = "Będzie śnieg (≥1 cm)";
    fx.append(n);
  } else if (m !== "w" && so) so.remove();
};
async function wxAllLoad() {
  const key = "sht-wxa4-" + MODE,
    list = R.filter(r => r.y != null && r.x != null);
  try {
    const c = JSON.parse(localStorage.getItem(key) || "null");
    if (c && Date.now() - c.t < 108e5) Object.assign(WXA, c.d);
  } catch (e) {}
  const need = list.filter(r => !wxa(r.id));
  if (!need.length) return;
  if (WXL) return WXL;
  const M = MODE;
  WXL = (async () => {
    /* wysokość ośrodka jak w wxNow (śnieg na górze, nie w dolinie); zapytanie ma ją dla wszystkich albo dla żadnego */
    const chunks = [];
    [need.filter(r => r.e > 0), need.filter(r => !(r.e > 0))].forEach(L => {
      for (let i = 0; i < L.length; i += 50) chunks.push(L.slice(i, i + 50));
    });
    for (const ch of chunks) {
      try {
        const j = await (
          await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${ch.map(r => r.y.toFixed(3)).join(",")}&longitude=${ch.map(r => r.x.toFixed(3)).join(",")}${ch[0].e > 0 ? "&elevation=" + ch.map(r => Math.round(r.e)).join(",") : ""}&daily=precipitation_probability_max,snowfall_sum&hourly=snow_depth,cloud_cover&forecast_days=7&timezone=auto`
          )
        ).json();
        (Array.isArray(j) ? j : [j]).forEach((o, k) => {
          const r = ch[k];
          if (!r || !o || !o.daily) return;
          let d = null;
          const h = o.hourly;
          if (h && h.snow_depth && h.time) {
            const nowL = new Date(Date.now() + (o.utc_offset_seconds || 0) * 1000).toISOString().slice(0, 13) + ":00";
            let ix = h.time.indexOf(nowL);
            if (ix < 0) ix = 0;
            if (h.snow_depth[ix] != null) d = Math.round(h.snow_depth[ix] * 100);
          }
          let cc = null;
          if (h && h.cloud_cover && h.time) {
            const ds = [...new Set(h.time.map(t => t.slice(0, 10)))];
            cc = [0, 1, 2, 3, 4, 5, 6].map(di => {
              const v = [];
              h.time.forEach((t, hi) => {
                const hh = +t.slice(11, 13);
                if (t.slice(0, 10) === ds[di] && hh >= 8 && hh <= 17 && h.cloud_cover[hi] != null) v.push(h.cloud_cover[hi]);
              });
              return v.length ? Math.round(v.reduce((q, x) => q + x, 0) / v.length) : null;
            });
          }
          WXA[M + ":" + r.id] = { c: cc, p: o.daily.precipitation_probability_max || [], s: (o.daily.snowfall_sum || []).map(x => +x || 0), d };
        });
      } catch (e) {}
      if (MODE === M) {
        renderList();
        mapRefresh();
      }
    }
    try {
      const dd = {};
      Object.keys(WXA).forEach(k => {
        if (k.startsWith(M + ":")) dd[k] = WXA[k];
      });
      localStorage.setItem("sht-wxa4-" + M, JSON.stringify({ t: Date.now(), d: dd }));
    } catch (e) {}
    if (need.some(r => !wxa(r.id))) WXFAIL = Date.now();
  })().finally(() => {
    WXL = null;
    if (MODE === M) renderList();
  });
  return WXL;
}
const passF = r =>
  passF0(r) && (!RO || showAll || fStat === "no" || marked(r.id)); /* na cudzym profilu filtry zawężają jego miejsca (chyba że pokazujesz wszystkie) */
/* lista: mapa domyślnie chowa nieodwiedzone („mine”), a lista pokazuje wtedy wszystko, żeby widać było, ile jest w kraju */
const passL = r => {
  if (fStat !== "mine") return passF(r);
  fStat = "all";
  const x = passF(r);
  fStat = "mine";
  return x;
};
const nOk = r => {
  const k = fMinN;
  if (MODE === "w") {
    const q = rateOf(r.id);
    return !!(q && q.n >= k);
  }
  const hh = RATEH[r.id] || {};
  return (r.hikes || []).some((h, i) => !h.del && hh[i] && hh[i].n >= k);
};
const passF0 = r => {
  if (!fStat.includes(",")) return passF1(r);
  const o = fStat;
  const x = o.split(",").some(s => {
    fStat = s;
    return passF1(r);
  });
  fStat = o;
  return x;
};
const passF1 = r =>
  (!OUTF || OUTF.has(r.id)) &&
  (fStat === "all" ||
    (frMode && (fStat === "mine" || fStat === "yes" || fStat === "plan" || fStat === "no")) ||
    (fStat === "mine" && (marked(r.id) || !!fQ)) ||
    (fStat === "yes" && isVis(r.id)) ||
    (fStat === "plan" && (isPlan(r.id) || hasPlanTrail(r.id))) ||
    (fStat === "no" && !visits[r.id]) ||
    (fStat === "fp" && friendsPlan(r.id).length > 0) ||
    (fStat === "tog" && isPlan(r.id) && friendsPlan(r.id).length > 0) ||
    (fStat === "pfv" && isPlan(r.id) && !isVis(r.id) && friendsAt(r.id).length > 0) ||
    (fStat === "fv" && !isVis(r.id) && friendsAt(r.id).length > 0)) &&
  (!fCountry || r.c.split(",").includes(fCountry)) &&
  (!fMinKm || r.k >= fMinKm) &&
  (!fMinEl || (r.e || 0) >= fMinEl) &&
  (!fGroup || !G[+fGroup] || G[+fGroup].m.includes(r.id)) &&
  (!fMinN || nOk(r)) &&
  (!fMinC || comN(r.id) >= fMinC) &&
  (!fMinR || !rateOn() || (((rateOf(r.id) || {}).n || 0) > 0 && rateOf(r.id).a >= fMinR)) &&
  (!fPrice || (MODE === "w" && priceTier(r) === fPrice)) &&
  (!fCat || MODE === "w" || (r.cs || ["g"]).includes(fCat)) &&
  (!hkFon() || r.hikes.some(h => !h.del && !isLink(h) && hkFok(h))) &&
  (MODE === "w" || (filmMode ? (r.fm || []).length > 0 && (!fFilm || r.fm.includes(fFilm)) : !r.fo)) &&
  wxOk(r);
/* czas i trudność celu (tylko lato): działają na miejsca, listę szczytów i punkty na mapie; cel bez podanego czasu odpada, gdy wybrano czas */
const hkFon = () => MODE === "s" && !!(fHd || fHt);
function hkHours(t) {
  t = String(t || "").replace(/,/g, ".");
  const n = (t.match(/\d+(\.\d+)?/g) || []).map(Number);
  if (!n.length) return 0;
  return /d(ni|zień)/.test(t) ? 24 : /min/.test(t) && !/h/.test(t) ? Math.max(...n) / 60 : Math.max(...n);
}
function hkFok(h) {
  if (MODE !== "s") return true;
  if (fHd && !fHd.split(",").includes(h.d)) return false;
  if (!fHt) return true;
  const t = hkHours(h.t);
  return t > 0 && (fHt === "3" ? t <= 3 : fHt === "6" ? t > 3 && t <= 6 : t > 6);
}
const filtN = () =>
  !!OUTF +
  !!fHd +
  !!fHt +
  !!fCat +
  !!fWx +
  !!fWs +
  !!fWc +
  (fStat !== "all" && fStat !== "mine") +
  !!fCountry +
  !!fGroup +
  !!fMinKm +
  !!fMinEl +
  !!fMinR +
  !!fMinN +
  !!fMinC +
  !!fPrice;
const ctryCnt = r => (MODE === "w" ? 1 : liveN(r) || 1); // zima: ośrodki, lato: szlaki (nie huby)
/* kolejność państw w listach wyboru: Polska, kraje alpejskie (wg liczby), Islandia, Norwegia, Nowa Zelandia, Kirgistan, Kanada, Hiszpania, Portugalia, reszta wg liczby miejsc (lato: szlaków) */
function ctryOrder(cs) {
  const by = (a, b) => (cs[b] || 0) - (cs[a] || 0) || cname(a).localeCompare(cname(b), "pl"),
    has = c => cs[c] > 0;
  const main = ["PL"].filter(has).concat(["CH", "IT", "AT"].filter(has), ["IS", "NO", "NZ", "KG", "KZ", "CA", "PT", "US", "GE"].filter(has));
  const rest = Object.keys(cs)
    .filter(c => !main.includes(c) && c !== "LI" && has(c))
    .sort(by);
  if (has("LI")) {
    const cl = rest.indexOf("CL"),
      ro = rest.indexOf("RO");
    rest.splice(cl >= 0 ? cl + 1 : ro >= 0 ? ro : rest.length, 0, "LI");
  }
  return { main, rest };
}
/* kraje w kolejności jak w filtrze (najpierw główne), w kraju od siebie do siebie */
function ctryGeo(a) {
  const c0 = r => r.c.split(",")[0],
    cc = {};
  a.forEach(r => (cc[c0(r)] = (cc[c0(r)] || 0) + 1));
  const co = ctryOrder(cc),
    o = new Map(co.main.concat(co.rest).map((c, i) => [c, i]));
  return geoOrder(a).sort((x, y) => o.get(c0(x)) - o.get(c0(y)));
}
function buildCountrySelect() {
  const cs = {};
  R.forEach(r => r.c.split(",").forEach(c => (cs[c] = (cs[c] || 0) + ctryCnt(r))));
  const opt = c => `<option value="${c}">${flag(c)} ${esc(cname(c))}</option>`,
    { main, rest } = ctryOrder(cs);
  $("fcountry").innerHTML = `<option value="">Wszystkie kraje</option>` + main.concat(rest).map(opt).join("");
}
function buildGroupSelect() {
  $("fgroup").innerHTML = `<option value="">Grupa</option>` + G.map((g, i) => (g.m.length >= 2 ? `<option value="${i}">${esc(g.n)}</option>` : "")).join("");
  $("fgroup").value = fGroup;
  $("frow3").style.display = MODE === "w" && G.length ? "" : "none";
}
function setFStat(v) {
  fStat = v;
  $("fstat").value = v;
}
function updMore() {}
function ownTxt(id) {
  const v = visits[id];
  if (!v) return "";
  return norm(
    [v.n]
      .concat(Object.values(v.hn || {}))
      .filter(Boolean)
      .join(" ")
  );
}
/* lato: miejsce można znaleźć też po nazwie punktu lub szlaku, który w nim jest */
function pointHit(r, q) {
  if (!q || q.length < 3 || !r.hikes) return "";
  const hit = h => !h.del && matchT((h._q = h._q || norm(h.n)), q),
    h = r.hikes.find(h => !h.rt && hit(h)) || r.hikes.find(hit);
  return h ? h.n : "";
}
const matchP = (r, q) => matchR(r, q) || !!pointHit(r, q) || !!regHit(q)?.ids.has(r.id);
/* regiony pod polskimi nazwami: zimą grupa skipassów (g) albo ośrodki po nazwie (re), latem ręczna lista miejsc (h) */
const REGS = [
  { n: "Dolomiti Superski", q: ["dolomity", "dolomiti"], g: "Dolomiti Superski" },
  { n: "Les Trois Vallées", q: ["trzy doliny", "3 doliny", "trois vallees"], g: "Les Trois Vallées" },
  { n: "Ski Arlberg", q: ["arlberg"], g: "Ski Arlberg" },
  { n: "Białka Tatrzańska", q: ["bialka", "bialka tatrzanska"], re: /kotelnica bia|bania|kaniowka/ },
  { n: "Tatry", q: ["tatry"], h: "zakopane strbske podbanske tlomnica smokovec zdiar zuberec ziarska" },
  { n: "Karkonosze", q: ["karkonosze"], h: "karpacz pec" },
  { n: "Beskidy", q: ["beskidy"], h: "szczyrk zawoja pilsko szczawnica rabka krynica lackowa" }
];
let REGQ = "",
  REGR = null;
function regHit(q) {
  if (!q || q.length < 4) return null;
  if (REGQ === MODE + q && (!REGR || REGR.R === R)) return REGR;
  REGQ = MODE + q;
  REGR = null;
  for (const x of REGS) {
    if ((MODE === "w") === !!x.h || !x.q.some(k => k.startsWith(q))) continue;
    const gi = x.g ? G.findIndex(g => g.n === x.g) : -1,
      hubs = x.h && x.h.split(" ").map(k => "h-" + k),
      ids = new Set(R.filter(r => (gi >= 0 ? G[gi].m.includes(r.id) : hubs ? hubs.includes(r.id) : x.re && x.re.test(norm(r.n)))).map(r => r.id));
    if (ids.size) return (REGR = { n: x.n, gi, ids, R });
  }
  return null;
}
const regCnt = g => g.ids.size + " " + (MODE === "w" ? plur(g.ids.size, "ośrodek", "ośrodki", "ośrodków") : plur(g.ids.size, "miejsce", "miejsca", "miejsc"));
const regRow = g =>
  `<div class="lreg"><span><b>${esc(g.n)}</b><small>${regCnt(g)}</small></span><button type="button" class="btn sm" data-reg="1">${IC.map}<span>${tr("Na mapie")}</span></button></div>`;
/* „Na mapie” przy regionie: filtr grupy (albo zbiór miejsc), mapa i kadr */
function regMap(g) {
  if (!g) return;
  fQ = "";
  $("q").value = "";
  $("qsug").style.display = "none";
  if (g.gi >= 0) {
    fGroup = String(g.gi);
    $("fgroup").value = fGroup;
  } else OUTF = new Set(g.ids);
  show("mapa");
  renderAll();
  setTimeout(() => rtFit(R.filter(r => g.ids.has(r.id)).map(r => ({ r }))), 150);
}
/* „może chodziło o”: do trzech nazw z literówką (ta sama miara co w lupce na mapie, typoScore) */
function nearNames(q) {
  if (!q || q.length < 4) return [];
  const words = q.split(/[^a-z0-9]+/).filter(Boolean),
    L = [],
    add = (n, k) => {
      const d = typoScore(norm(n), words);
      if (d >= 0) L.push({ d, k, n });
    };
  R.filter(r => passL(r)).forEach(r => {
    add(r.n, r.k || 0);
    (r.hikes || []).forEach(h => !h.del && !h.rt && add(h.n, 0));
  });
  return [...new Set(L.sort((a, b) => a.d - b.d || b.k - a.k).map(x => x.n))].slice(0, 3);
}
/* pusta lista: propozycje nazw, a „Zdejmij” tylko dla prawdziwego filtra */
function emptyHtml() {
  const q = fQ && $("q").value.trim(),
    near = q ? nearNames(fQ) : [];
  return `<div class="empty">${
    q
      ? `${tr("Brak")} „${esc(q)}”.${near.length ? `<div class="near">${tr("Może chodziło o:")}<div>${near.map(n => `<button type="button" class="btn sm" data-near="${esc(n)}">${esc(n)}</button>`).join("")}</div></div>` : ""}`
      : "Nic nie pasuje do filtrów."
  }${emptyFix()}</div>`;
}
/* wynik wyszukiwania, który jest punktem lub szlakiem: od razu jego strona, a mapa leci w to miejsce */
/* stay: stuknięcie na mapie otwiera podstronę bez ruszania mapy */
function goHike(id, i, stay) {
  openSheet(id);
  const h = byId[id] && byId[id].hikes[i];
  if (MODE !== "s" || !h) return;
  trvOpen(id, i);
  if (!stay && ML && h.ll) ML.flyTo({ center: h.ll, zoom: Math.max(ML.getZoom(), 12), duration: 1200 });
}
function matchR(r, q) {
  return matchT(r.s, q) || (!!visits[r.id] && matchT(ownTxt(r.id), q));
}
function qSug() {
  const bx = $("qsug"),
    q = fQ || "";
  if (q.length < 2) {
    bx.style.display = "none";
    return;
  }
  const out = [],
    seen = new Set();
  const sc = (t, w) => {
    t = norm(t);
    return t.startsWith(q) ? 0 : t.split(/\s+/).some(x => x.startsWith(q.split(/\s+/)[0])) ? 1 : 2;
  };
  R.filter(r => matchR(r, q))
    .sort((a, b) => sc(a.n) - sc(b.n) || b.k - a.k)
    .slice(0, 4)
    .forEach(r => {
      out.push({ id: r.id, t: r.n, sub: r.c.split(",").map(cname).join(", "), hub: 1 });
      seen.add(r.id);
    });
  let nt = 0;
  for (const r of R) {
    if (nt >= 3) break;
    for (const h of r.hikes || []) {
      if (h.del) continue;
      if (matchT(norm(h.n), q)) {
        out.push({ id: r.id, t: h.n, sub: r.n, i: r.hikes.indexOf(h) });
        nt++;
        break;
      }
    }
  }
  const reg = regHit(q);
  if (!out.length && !reg) {
    bx.style.display = "none";
    return;
  }
  bx.innerHTML =
    (reg
      ? `<div class="qr"><button type="button" class="qs" data-reg="1"><b>${esc(reg.n)}</b><span>${regCnt(reg)} · ${tr("Na mapie")}</span></button></div>`
      : "") +
    out
      .slice(0, 7)
      .map(
        o =>
          `<div class="qr"><button type="button" class="qs" data-id="${esc(o.id)}" data-i="${o.hub ? "" : o.i}"><b>${esc(o.t)}</b><span>${esc(o.sub)}</span></button>${o.hub ? `<button type="button" class="qt ${isVis(o.id) ? "on" : ""}" data-id="${esc(o.id)}" aria-label="Byłem">✓</button>` : ""}</div>`
      )
      .join("");
  bx.querySelectorAll(".qt").forEach(
    b =>
      (b.onpointerdown = e => {
        e.preventDefault();
        e.stopPropagation();
        const i = b.dataset.id;
        if (isVis(i)) {
          toast("Już zaznaczone ✓");
          return;
        }
        setStatus(i, "v");
        b.classList.add("on");
      })
  );
  bx.style.display = "block";
  bx.querySelectorAll(".qs").forEach(
    b =>
      (b.onpointerdown = e => {
        e.preventDefault();
        bx.style.display = "none";
        $("q").blur();
        if (b.dataset.reg) return regMap(reg);
        if (b.dataset.i) goHike(b.dataset.id, +b.dataset.i);
        else openSheet(b.dataset.id);
      })
  );
}
function initListControls() {
  buildCountrySelect();
  buildGroupSelect();
  $("fgroup").addEventListener("change", e => {
    fGroup = e.target.value;
    renderList();
    mapRefresh();
  });
  $("q").addEventListener("input", e => {
    fQ = norm(e.target.value.trim());
    renderList();
    qSug();
  });
  $("q").addEventListener("focus", qSug);
  $("q").addEventListener("blur", () =>
    setTimeout(() => {
      $("qsug").style.display = "none";
    }, 180)
  );
  $("fcat").addEventListener("change", e => {
    fCat = e.target.value;
    renderList();
    mapRefresh();
  });
  $("fview").addEventListener("change", e => setView(e.target.value));
  $("fcountry").addEventListener("change", e => {
    fCountry = e.target.value;
    renderList();
    mapRefresh();
  });
  $("fsort").addEventListener("change", e => {
    fSort = e.target.value;
    $("fwsort").value = "";
    renderList();
  });
  $("fwsort").addEventListener("change", e => {
    const v = e.target.value;
    fSort = v || "c";
    $("fsort").value = v ? "_w" : "c";
    renderList();
  });
  $("fwc").addEventListener("change", e => {
    fWc = +e.target.value;
    renderList();
    mapRefresh();
  });
  $("fws").addEventListener("change", e => {
    fWs = +e.target.value;
    renderList();
    mapRefresh();
  });
  $("lview").style.display = MODE === "s" ? "" : "none";
  $("q").placeholder = tr(MODE === "s" ? "Szukaj miejsca lub celu" : "Szukaj ośrodka");
  $("lview").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    fView = b.dataset.v;
    document.querySelectorAll("#lview button").forEach(x => x.classList.toggle("on", x === b));
    renderList();
  });
  $("fopen").onclick = openMapFilters;
  $("fwx").addEventListener("change", e => {
    fWx = e.target.value;
    renderList();
    mapRefresh();
  });
  $("fwd").addEventListener("change", e => {
    fWd = +e.target.value;
    renderList();
    mapRefresh();
  });
  fixWxOpts(MODE);
  document.querySelectorAll(".legend [data-c]").forEach(sp => (sp.onclick = () => legToggle(sp.dataset.c)));
  {
    document.querySelectorAll(".legend span.lgf[data-f]").forEach(
      c =>
        (c.onclick = () => {
          if (frOff.has(c.dataset.f)) frOff.delete(c.dataset.f);
          else frOff.add(c.dataset.f);
          legSync();
          applyVB();
        })
    );
  }
  legSync();
  $("fminr").addEventListener("change", e => {
    fMinR = +e.target.value;
    renderList();
    mapRefresh();
  });
  $("fminc").addEventListener("change", e => {
    fMinC = +e.target.value;
    renderList();
    mapRefresh();
  });
  $("fminn").addEventListener("change", e => {
    fMinN = +e.target.value;
    renderList();
    mapRefresh();
  });
  $("fminkm").addEventListener("change", e => {
    fMinKm = +e.target.value;
    renderList();
    mapRefresh();
  });
  $("fminel").addEventListener("change", e => {
    fMinEl = +e.target.value;
    renderList();
    mapRefresh();
  });
  $("fstat").addEventListener("change", e => {
    setFStat(e.target.value);
    if (e.target.value === "plan") {
      fSort = "p";
      $("fsort").value = "p";
    } else if (fSort === "p") {
      fSort = "c";
      $("fsort").value = "c";
    }
    renderList();
    mapRefresh();
  });
  $("list").addEventListener("click", e => {
    const lc = e.target.closest(".ctr");
    if (lc) {
      const o = LCO[MODE],
        c = lc.dataset.c;
      if (o.has(c)) o.delete(c);
      else o.add(c);
      return renderList();
    }
    if (e.target.closest("[data-reg]")) return regMap(regHit(fQ));
    const nb = e.target.closest("[data-near]");
    if (nb) {
      $("q").value = nb.dataset.near;
      fQ = norm(nb.dataset.near);
      renderList();
      return mapRefresh();
    }
    const ef = e.target.closest("#efix");
    if (ef) {
      const el = $(ef.dataset.id);
      el.value = ef.dataset.d;
      el.dispatchEvent(new Event("change"));
      return;
    }
    const t = e.target.closest(".tick"),
      it = e.target.closest(".item");
    if (!it) return;
    const id = it.dataset.id;
    if (t && !visits[id]) setStatus(id, "v");
    /* lista szlaków → strona klikniętego szlaku; miejsce znalezione tylko po nazwie punktu → od razu ten punkt */
    const r = byId[id],
      hit = !t && MODE === "s" && fQ && !matchR(r, fQ) ? pointHit(r, fQ) : "";
    if (MODE === "s" && it.dataset.hi != null) {
      openSheet(id);
      trvOpen(id, +it.dataset.hi);
    } else if (hit)
      goHike(
        id,
        r.hikes.findIndex(h => !h.del && h.n === hit)
      );
    else openSheet(id);
  });
}
function emptyFix() {
  const F = {
    fstat: [
      () => fStat,
      v => {
        fStat = v;
      },
      "all"
    ],
    fcountry: [
      () => fCountry,
      v => {
        fCountry = v;
      },
      ""
    ],
    fgroup: [
      () => fGroup,
      v => {
        fGroup = v;
      },
      ""
    ],
    fminr: [
      () => fMinR,
      v => {
        fMinR = v;
      },
      0
    ],
    fminn: [
      () => fMinN,
      v => {
        fMinN = v;
      },
      0
    ],
    fminc: [
      () => fMinC,
      v => {
        fMinC = v;
      },
      0
    ],
    fminkm: [
      () => fMinKm,
      v => {
        fMinKm = v;
      },
      0
    ],
    fminel: [
      () => fMinEl,
      v => {
        fMinEl = v;
      },
      0
    ],
    fprice: [
      () => fPrice,
      v => {
        fPrice = v;
      },
      0
    ],
    fwx: [
      () => fWx,
      v => {
        fWx = v;
      },
      ""
    ],
    fws: [
      () => fWs,
      v => {
        fWs = v;
      },
      0
    ],
    fwc: [
      () => fWc,
      v => {
        fWc = v;
      },
      0
    ]
  };
  let best = null;
  const cnt = () => R.filter(r => passL(r) && matchP(r, fQ)).length;
  Object.keys(F).forEach(id => {
    const [g, st, d] = F[id],
      cur = g();
    if (cur === d || cur === "" || cur == null || (id === "fstat" && cur === "mine")) return;
    const el = $(id),
      o = el && [...el.options].find(x => x.value === String(cur));
    st(d);
    const n = cnt();
    st(cur);
    if (n > 0 && (!best || n > best.n)) best = { n, id, d, t: o ? o.textContent.trim() : id };
  });
  if (!best) return "";
  return `<br><button type="button" class="btn sm" id="efix" data-id="${best.id || ""}" data-d="${best.d == null ? "" : best.d}" style="margin-top:10px">Zdejmij: ${esc(best.t)} → ${best.n}</button>`;
}
const stayTot = (id, k) => {
  const v = visits[id];
  return v && v.s === "v" ? v.stays.reduce((q, x) => q + (+x[k] || 0), 0) : 0;
};
function renderList() {
  setTimeout(syncDD, 0);
  {
    const on = rateOn();
    const r4 = $("fminr");
    if (r4) ddShow(r4, on);
    $("fsecO").style.display = MODE === "w" ? "" : "none";
    const fs = $("fsort");
    if (fs) {
      [...fs.options].forEach(o => {
        if (o.value === "mr" || o.value === "r") {
          o.hidden = !on;
          o.disabled = !on;
        }
      });
      if (!on && (fSort === "mr" || fSort === "r") && fView !== "h") {
        fSort = "k";
        fs.value = "k";
      }
    }
  }
  {
    const n = filtN() - (fStat !== "all" && fStat !== "mine"),
      b = $("fopen");
    b.classList.toggle("on", n > 0 || fSort !== "c");
    b.querySelector("i").textContent = n > 0 ? n : "";
    lstChips();
  }
  if (wxOn() && !WXL && Date.now() - WXFAIL > 6e4 && R.some(r => r.y != null && !wxa(r.id))) wxAllLoad().then(() => {});
  try {
    updMore();
  } catch (e) {}
  try {
    fChips();
  } catch (e) {}
  let a = R.filter(r => passL(r) && matchP(r, fQ) && inView(r));
  LISTIDS = a.map(r => r.id);
  const pr = id => (visits[id] && visits[id].s === "p" ? visits[id].pr : -1);
  if (fSort === "k") a.sort((x, y) => y.k - x.k);
  else if (fSort === "n") a.sort((x, y) => x.n.localeCompare(y.n, "pl"));
  else if (fSort === "ws" || fSort === "wd" || fSort === "wp" || fSort === "wc") {
    const mt = r => {
      const x = wxMetric(r, fSort);
      return x == null ? -1e9 : x;
    };
    a.sort((x, y) => mt(y) - mt(x) || y.k - x.k);
  } else if (fSort === "mr") {
    const mi = r => (visits[r.id] && visits[r.id].r) || 0,
      sc = r => {
        const q = rateOf(r.id);
        return q && q.n ? q.a : -1;
      };
    a.sort((x, y) => mi(y) - mi(x) || sc(y) - sc(x) || y.k - x.k);
  } else if (fSort === "r") {
    const sc = r => {
      const q = rateOf(r.id);
      return q && q.n ? q.a : -1;
    };
    a.sort((x, y) => sc(y) - sc(x) || ((rateOf(y.id) || {}).n || 0) - ((rateOf(x.id) || {}).n || 0) || y.k - x.k);
  } else if (fSort === "kom") {
    a.sort((x, y) => comN(y.id) - comN(x.id) || ((rateOf(y.id) || {}).n || 0) - ((rateOf(x.id) || {}).n || 0) || y.k - x.k);
  } else if (fSort === "fr") {
    const fc = r => friendsAt(r.id).length * 2 + friendsPlan(r.id).length;
    a.sort((x, y) => fc(y) - fc(x) || y.k - x.k);
  } else if (fSort === "p") a.sort((x, y) => pr(y.id) - pr(x.id) || y.k - x.k);
  else if (fSort === "mkm" || fSort === "mdd") {
    const q = r => stayTot(r.id, fSort === "mkm" ? "km" : "d");
    a.sort((x, y) => q(y) - q(x) || y.k - x.k);
  } else {
    a = ctryGeo(a);
  }
  LISTIDS = a.map(r => r.id);
  viewLater("lista", () => listDraw(a));
}
/* długa lista: 50 wierszy od razu, kolejne po 100 dopiero, gdy zbliżasz się do końca; przy przewiniętej liście zostaje tyle, ile było */
function listRows(rows, end) {
  const el = $("list"),
    no = (listRows.no = (listRows.no || 0) + 1),
    lim = $("v-lista").scrollTop < 400 ? 50 : Math.max(50, el.querySelectorAll(":scope > .item").length + 20);
  let at = lim,
    wx = 0;
  const wxOf = els =>
    els.forEach(x => {
      if (wx++ >= 25) return;
      const r = R.find(q => q.id === x.dataset.r);
      wxNow(r).then(w => {
        if (w && x.isConnected) {
          x.innerHTML = " · " + wxNowHtml(r, w);
          wxSrc($("list"));
        }
      });
    });
  if (listRows.io) listRows.io.disconnect();
  el.innerHTML = rows.slice(0, lim).join("");
  odcLazy(el);
  wxOf(el.querySelectorAll(".lwx"));
  if (at >= rows.length) return end && end(el);
  const stop = document.createElement("div");
  stop.className = "lmore";
  el.append(stop);
  const io = (listRows.io = new IntersectionObserver(
    E => {
      if (no !== listRows.no || !stop.isConnected) return io.disconnect();
      if (!E.some(e => e.isIntersecting)) return;
      const last = stop.previousElementSibling,
        fresh = [];
      stop.insertAdjacentHTML("beforebegin", rows.slice(at, (at += 100)).join(""));
      for (let x = last.nextElementSibling; x && x !== stop; x = x.nextElementSibling) fresh.push(x);
      const q = c => fresh.flatMap(x => [...x.querySelectorAll(c)]);
      odcLazy(q(".oi"), true);
      wxOf(q(".lwx"));
      if (at >= rows.length) {
        io.disconnect();
        stop.remove();
        return end && end(el);
      }
      io.unobserve(stop); // ponowna obserwacja: gdy koniec nadal jest blisko, dokłada kolejną partię
      io.observe(stop);
    },
    { root: $("v-lista"), rootMargin: "800px" }
  ));
  io.observe(stop);
}
/* jeden wiersz listy */
/* lato, sortowanie krajami: zamiast flagi (kraj jest w nagłówku) pierścień postępu — zdobyte cele i łuk; przy zerze liczba wszystkich */
function ringHtml(r, v) {
  const n = liveN(r),
    d = doneIx(r, v).length,
    o = 2 * Math.PI * 16;
  return `<div class="flg ring" role="img" aria-label="${d}/${n}"><svg viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="16"/>${d ? `<circle class="on" cx="19" cy="19" r="16" stroke-dasharray="${(o * Math.min(1, d / n)).toFixed(1)} ${o.toFixed(1)}" transform="rotate(-90 19 19)"/>` : ""}<text x="19" y="19" text-anchor="middle" dominant-baseline="central"${d ? "" : ' class="z"'}>${d || n}</text></svg></div>`;
}
function listItem(r) {
  const W = MODE === "w";
  const v = visits[r.id];
  let extra = "";
  const rc = r.c.split(",")[0];
  if (v && v.s === "v") {
    const n = v.stays.length;
    const ly = lastYear(r.id),
      km = fSort === "mkm" ? Math.round(stayTot(r.id, "km")) : 0,
      dd = fSort === "mdd" ? stayTot(r.id, "d") : 0;
    extra =
      " · " +
      (ly ? "ostatnio " + ly : "byłem") +
      (km ? " · " + km + " km" : "") +
      (dd ? " · " + dd + " " + plur(dd, "dzień", "dni", "dni") : "") +
      (v.t ? " · tier " + v.t : "");
    if (!W) {
      const dn = doneIx(r, v).length;
      if (dn) extra += " · " + dn + "/" + liveN(r) + " celów";
    }
  } else if (v && v.s === "p")
    extra = " · planuję" + (v.pr ? " · priorytet " + v.pr : "") + (v.pd ? " · " + esc(fmtPd(v.pd)) : "") + `<span class="lwx" data-r="${esc(r.id)}"></span>`;
  if (rateOn()) {
    const q = rateOf(r.id);
    if (q && q.n) extra += " · ★ " + fmtAvg(q.a);
  }
  if (wxOn()) extra += wxChip(r);
  return `<div class="item ${v ? (v.s === "v" && !asPlan(r.id) ? "v" : "p") : ""}" data-id="${esc(r.id)}">
      ${W ? `<div class="flg oi">${odcHtml({ id: r.id, c: rc })}</div>` : fSort === "c" ? ringHtml(r, v) : `<div class="flg">${flag(rc)}</div>`}
      <div class="t"><b>${esc(sname(r))}</b>${mrest(r) ? `<small class="mrest">${esc(mrest(r))}</small>` : ""}<small>${(() => {
        const hd = W ? (r.e ? "do " + r.e + " m" : "") : esc(r.r || "");
        const ex = extra || "";
        /* zimą zamiast flagi jest odcisk: bez nagłówków krajów mała flaga w opisie */
        const fl = W && fSort !== "c" ? flag(rc) + " " : "";
        return fl + hd + (hd ? ex : ex.replace(/^ · /, ""));
      })()}</small>${fQ && !matchR(r, fQ) ? `<small>${IC.pin} ${esc(pointHit(r, fQ))}</small>` : ""}${friendChips(r.id)}</div>
      ${!W && fSort === "c" && doneIx(r, v).length ? "" : `<div class="kmb"><b>${W ? Math.round(r.k) : liveN(r)}</b>${W ? "km" : plur(liveN(r), "cel", "cele", "celów")}</div>`}
      <button class="tick ${isVis(r.id) && !asPlan(r.id) ? "on" : isPlan(r.id) || asPlan(r.id) ? "plan" : ""}" aria-label="Byłem">${isPlan(r.id) || asPlan(r.id) ? IC.plan : "✓"}</button>
    </div>`;
}
/* kraje jako zwinięte wiersze z postępem (domyślna kolejność, bez szukania); LCO = rozwinięte, na start pierwszy kraj z listy */
const LCO = { w: null, s: null };
function listCtry(a, hdr) {
  const W = MODE === "w",
    G = [];
  a.forEach(r => {
    const c = r.c.split(",")[0];
    let g = G[G.length - 1];
    if (!g || g.c !== c) G.push((g = { c, L: [], n: 0 }));
    g.L.push(r);
    if (isVis(r.id)) g.n++;
  });
  const o = (LCO[MODE] = LCO[MODE] || new Set([G[0].c])),
    one = G.length === 1,
    rows = [],
    tot = {};
  R.forEach(r => {
    const c = r.c.split(",")[0];
    tot[c] = (tot[c] || 0) + 1;
  });
  G.forEach(g => {
    const on = one || o.has(g.c),
      all = tot[g.c];
    rows.push(
      `<button type="button" class="ctr" data-c="${g.c}" aria-expanded="${on}"><span>${flag(g.c)}</span><span class="ctn"><b>${esc(cname(g.c))}</b><span class="ctp"><i style="width:${g.n ? Math.max(3, (100 * g.n) / all) : 0}%"></i></span></span><span class="ctv"><b class="${g.n ? "ok" : ""}">${g.n}</b> ${tr("z")} ${all}</span>${IC.chev}</button>`
    );
    if (on) g.L.forEach(r => rows.push(listItem(r)));
  });
  listRows(rows, listEnd);
  listCnt(a);
}
/* „Tylko widoczne na mapie” (szeroki ekran): lista idzie za kadrem obu map */
let LVIS = false,
  lvisT = 0;
const onlyView = () => LVIS && document.body.classList.contains("wide");
function inView(r) {
  if (!onlyView()) return true;
  if (ML) return ML.getBounds().contains([r.x, r.y]);
  const x = px(r.x),
    y = py(r.y);
  return x >= vb.x && x <= vb.x + vb.w && y >= vb.y && y <= vb.y + vb.h;
}
function listMoved() {
  if (!onlyView()) return;
  clearTimeout(lvisT);
  lvisT = setTimeout(renderList, 250);
}
/* najechanie na wiersz listy pokazuje to miejsce na mapie (obwódka), bez ruszania kadru */
{
  let mk = null,
    cur = "";
  const off = () => {
    if (mk) mk.remove();
    mk = null;
    cur = "";
  };
  const on = id => {
    if (id === cur) return;
    off();
    const r = R.find(q => q.id === id);
    if (!r || r.y == null) return;
    cur = id;
    if (ML) {
      const e = document.createElement("div");
      e.className = "lhov";
      mk = new maplibregl.Marker({ element: e }).setLngLat([r.x, r.y]).addTo(ML);
    } else {
      mk = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      mk.setAttribute("cx", px(r.x));
      mk.setAttribute("cy", py(r.y));
      mk.setAttribute("r", 14 / scale());
      mk.setAttribute("class", "lhovs");
      $("map").append(mk);
    }
  };
  $("list").addEventListener("mouseover", e => {
    const it = e.target.closest(".item[data-id]");
    if (it && document.body.classList.contains("wide")) on(it.dataset.id);
    else off();
  });
  $("list").addEventListener("mouseleave", off);
}
function lstChips() {
  const box = $("lstat"),
    on = stSet(),
    cnt = s => R.filter(r => (s === "v" ? isVis(r.id) : isPlan(r.id))).length,
    B = (v, t, k) =>
      `<button type="button" class="fc2${k ? " on" : ""}" data-v="${v}">${tr(t)}${v === "yes" || v === "plan" ? ` <i>${cnt(v === "yes" ? "v" : "p")}</i>` : ""}</button>`;
  box.innerHTML =
    B("", "Wszystkie", !on.size) +
    STK.map(([v, l]) => B(v, l, on.has(v))).join("") +
    (document.body.classList.contains("wide") ? B("view", "Tylko widoczne na mapie", LVIS) : "");
  box.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.v === "view") {
      LVIS = !LVIS;
      return renderList();
    }
    if (b.dataset.v) return stToggle(b.dataset.v);
    if (on.size) stClear();
  };
}
function stClear() {
  lgOff.clear();
  showAll = true;
  try {
    localStorage.setItem("sht-lgoff", "");
  } catch (e) {}
  setFStat("all");
  legSync();
  renderList();
  mapRefresh();
  stPaint();
}
function listDraw(a) {
  const W = MODE === "w";
  if (!W && fView === "h") {
    renderHikeList();
    return;
  }
  const hdr = {};
  if (fSort === "c")
    a.forEach(r => {
      const c = r.c.split(",")[0];
      hdr[c] = (hdr[c] || 0) + 1;
    });
  let prevC = null;
  if (a.length && fSort === "c" && !fQ && !filmMode && !onlyView()) return listCtry(a, hdr);
  const rows = a.length
    ? a.map(r => {
        const rc = r.c.split(",")[0],
          head = fSort === "c" && rc !== prevC ? `<div class="lch">${flag(rc)} <span>${esc(cname(rc))}</span><i>${hdr[rc]}</i></div>` : "";
        prevC = rc;
        return head + listItem(r);
      })
    : [emptyHtml()];
  const reg = a.length && regHit(fQ);
  if (reg) rows.unshift(regRow(reg));
  listRows(rows, listEnd);
  listCnt(a);
}
function listEnd(el) {
  if (!RO && SBC)
    el.insertAdjacentHTML(
      "beforeend",
      `<div class="sugg"><button class="btn sm" id="sgbtn">${MODE === "s" ? "+ Brakuje czegoś? Dodaj" : "+ Brakuje miejsca? Zgłoś"}</button></div>`
    );
}
function listCnt(a) {
  {
    const qb = $("qvadd");
    if (qb) qb.style.display = fQ && !a.length ? "" : "none";
  }
  const fc = $("fcount");
  if (fc) fc.textContent = a.length + " " + (MODE === "w" ? plur(a.length, "ośrodek", "ośrodki", "ośrodków") : plur(a.length, "miejsce", "miejsca", "miejsc"));
}

function hikeFriendsRow(r, i) {
  if (RO || !Object.keys(FRD).length) return "";
  const v = visits[r.id] || {},
    meD = !!(v.done && v.done[i]),
    me = !!(v.hp && v.hp[i]),
    d = [],
    pl = [];
  Object.keys(FRD).forEach(f => {
    const e = frEntry(f, r.id);
    if (!e) return;
    if (e.done && e.done[i]) d.push({ u: f, st: (e.hr && e.hr[i]) || 0 });
    else if (e.hp && e.hp[i]) pl.push({ u: f });
  });
  let h = "";
  if (d.length && !meD && true)
    h += `<span class="fc ${me ? "pv" : "fr"}">byli: ${d
      .slice(0, 3)
      .map(x => "@" + esc(x.u) + (x.st ? " ★" + x.st : ""))
      .join(", ")}${d.length > 3 ? " +" + (d.length - 3) : ""}</span>`;
  if (pl.length && !meD && !me) h += `<span class="fc pl">${"chcą: "}${nickList(pl)}</span>`;
  return h ? `<div class="frl">${h}</div>` : "";
}
function renderHikeList() {
  const E = [];
  R.filter(r => passL(r) && inView(r)).forEach(r => {
    const v = visits[r.id] || {};
    (r.hikes || []).forEach((h, i) => {
      if (h.del) return;
      if (fCat && (h.ct || "g") !== fCat) return;
      if (hkFon() && (isLink(h) || !hkFok(h))) return;
      if (fMinC && comN(r.id) < fMinC) return;
      if (fMinN && !(RATEH[r.id] && RATEH[r.id][i] && RATEH[r.id][i].n >= fMinN)) return;
      if (filmMode && !(h.fm || []).length) return;
      if (fFilm && !(h.fm || []).includes(fFilm)) return;
      if (fQ && !matchR(r, fQ) && !matchT(norm(h.n), fQ) && !regHit(fQ)?.ids.has(r.id)) return;
      const g = RATEH[r.id] && RATEH[r.id][i];
      E.push({ r, h, i, my: (v.hr && v.hr[i]) || 0, g: g && g.n ? g : null, done: !!(v.done && v.done[i]) });
    });
  });
  const ga = e => (e.g ? e.g.a : -1),
    gn = e => (e.g ? e.g.n : 0);
  if (fSort === "ws" || fSort === "wd" || fSort === "wp" || fSort === "wc") {
    const mt = e => {
      const x = wxMetric(e.r, fSort);
      return x == null ? -1e9 : x;
    };
    E.sort((x, y) => mt(y) - mt(x));
  } else if (fSort === "mr") E.sort((x, y) => y.my - x.my || ga(y) - ga(x) || gn(y) - gn(x));
  else if (fSort === "r") E.sort((x, y) => ga(y) - ga(x) || gn(y) - gn(x) || y.my - x.my);
  else if (fSort === "kom") E.sort((x, y) => comN(y.r.id) - comN(x.r.id) || gn(y) - gn(x));
  else if (fSort === "n") E.sort((x, y) => x.h.n.localeCompare(y.h.n, "pl"));
  else if (fSort === "c") {
    const o = new Map(ctryGeo([...new Set(E.map(e => e.r))]).map((r, i) => [r, i]));
    E.sort((x, y) => o.get(x.r) - o.get(y.r) || x.h.n.localeCompare(y.h.n, "pl"));
  } else if (fSort === "p") {
    const pr = r => (visits[r.id] && visits[r.id].s === "p" ? visits[r.id].pr : -1);
    E.sort((x, y) => pr(y.r) - pr(x.r) || x.r.n.localeCompare(y.r.n, "pl"));
  } else E.sort((x, y) => (y.r.hikes || []).length - (x.r.hikes || []).length || x.r.n.localeCompare(y.r.n, "pl"));
  listRows(
    E.length
      ? E.map(
          e => `<div class="item ${e.done ? "v" : ""}" data-id="${esc(e.r.id)}" data-hi="${e.i}">
      <div class="flg">${flag(e.r.c.split(",")[0])}</div>
      <div class="t"><b>${esc(e.h.n)}</b><small>${esc(e.r.n)}${wxOn() ? wxChip(e.r) : ""} · <span class="d${DIFF.indexOf(e.h.d)}">${esc(e.h.d)}</span>${e.h.t ? " · " + esc(e.h.t) : ""}${e.done ? " · <span>zrobiony</span> ✓" : ""}${e.my ? ` · <span>moja</span> <span style="color:var(--warn)">★ ${e.my}</span>` : ""}${e.g ? ` · <span>wszyscy</span> <span style="color:var(--warn)">★ ${fmtAvg(e.g.a)}</span> <span>(${e.g.n})</span>` : ""}</small>${hikeFriendsRow(e.r, e.i)}</div>
      ${e.my ? `<div class="kmb"><b>★ ${e.my}</b>moja</div>` : ""}
    </div>`
        )
      : [emptyHtml()]
  );
  {
    const qb = $("qvadd");
    if (qb) qb.style.display = fQ && !E.length ? "" : "none";
  }
  const fc = $("fcount");
  if (fc) fc.textContent = E.length + " " + plur(E.length, "cel", "cele", "celów");
}

/* status: wybór wielokrotny (Byłem / Planuję / Nie byłem), wspólny z legendą mapy; nic nie zaznaczone = wszystkie */
const STK = [
  ["yes", "Byłem"],
  ["plan", "Planuję"],
  ["no", "Nie byłem"]
];
const stSet = () => new Set(fStat.split(",").filter(s => STK.some(k => k[0] === s)));
function stPaint() {
  const on = stSet();
  document.querySelectorAll(".stch").forEach(box => {
    if (!box.firstChild) box.innerHTML = STK.map(([v, l]) => `<button type="button" class="fc2" data-v="${v}">${esc(tr(l))}</button>`).join("");
    box.querySelectorAll("button").forEach(b => {
      b.classList.toggle("on", on.has(b.dataset.v));
      b.onclick = () => stToggle(b.dataset.v);
    });
  });
}
function stToggle(v) {
  const on = stSet();
  if (on.has(v)) on.delete(v);
  else on.add(v);
  if (on.size === 3) on.clear();
  ["v", "p"].forEach(c => lgOff.delete(c));
  if (on.size) {
    if (!on.has("yes")) lgOff.add("v");
    if (!on.has("plan")) lgOff.add("p");
    showAll = on.has("no");
  }
  try {
    localStorage.setItem("sht-lgoff", [...lgOff].join(","));
  } catch (e) {}
  setFStat([...on].join(",") || "all");
  legSync();
  renderList();
  mapRefresh();
  stPaint();
  const n = $("mfok");
  if (n) n.textContent = "Pokaż (" + R.filter(passF).length + ")";
}
function stFromLegend() {
  if (frMode || RO) return;
  const on = [];
  if (!lgOff.has("v")) on.push("yes");
  if (!lgOff.has("p")) on.push("plan");
  if (showAll) on.push("no");
  const def = !on.length || on.length === 3 || on.join() === "yes,plan";
  setFStat(def ? "all" : on.join(","));
  renderList();
  mapRefresh();
  stPaint();
}
{
  const s = $("fstat");
  if (s) {
    const m = [...s.options].find(o => o.value === "mine");
    if (m) m.hidden = true;
    const d = document.createElement("div");
    d.className = "stch stlist";
    const row = s.closest(".frowm");
    if (row) row.before(d);
    setTimeout(stPaint, 0);
  }
}
