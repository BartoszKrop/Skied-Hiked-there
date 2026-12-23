/* ===== Staty: „Moje” – góry sezonów (dane składa renderStats w 10g), „Rankingi” – podium i ranking społeczności ===== */
const STSEL = { w: null, s: null }; /* wybrany sezon (zima) / rok (lato); null = najnowszy */
let STM = null; /* dane gór i przycisków z ostatniego renderStats */
let stTierEdit = false; /* tier lista rozwinięta do układania */
const STX = {}; /* przewinięcie gór w bok, osobno zima i lato */
const RKSEL = { w: "cr", s: "ch" }; /* wybrany ranking społeczności */
let comKind = { cv: "h", cp: "h" }; /* lato, „Popularne” i „Planowane”: h = szlaki (domyślnie), p = miejsca */

const rkNm = r => `<span class="rkl" data-id="${esc(r.id)}">${flag(r.c.split(",")[0])} ${esc(r.n)}</span>`;
const rkStars = n => (n ? `<span style="color:var(--warn)">${"★".repeat(n)}</span>` : `<span class="small">bez oceny</span>`);
const rkMoreBtn = (key, tot) =>
  tot > 10
    ? `<button class="btn" data-rkmore="${key}" style="width:100%;margin-top:8px">${RKOPEN[key] ? "Pokaż tylko top 10" : "Pokaż wszystkie (" + tot + ")"}</button>`
    : "";
/* klik w miejsce lub szlak (rankingi i góry): karta miejsca, a latem przy szlaku od razu jego strona */
function rkOpen(k) {
  if (!k || !k.dataset.id || !byId[k.dataset.id]) return;
  openSheet(k.dataset.id);
  if (MODE === "s" && k.dataset.hi != null) trvOpen(k.dataset.id, +k.dataset.hi);
}

/* ---------- góry sezonów ---------- */
const SMT_H = 240,
  SMT_TOP = 112,
  SMT_COL = 58; /* najmniej tyle na szczyt; przy większej liczbie sezonów góry przewija się w bok */
function stMountain() {
  const host = $("stats").querySelector(".smt-scroll");
  if (!host || !STM) return;
  const cw = host.clientWidth,
    L = STM.list,
    W = Math.round(Math.max(cw || 390, L.length * SMT_COL));
  STM.cw = cw;
  host.innerHTML = `<div class="smt-in" style="width:${W}px">${granSvg(
    L.map(x => ({ v: x.val, t: x.peak })),
    { m: MODE, W, H: SMT_H, top: SMT_TOP, seed: 4 }
  )}<div class="smt-cols">${L.map(
    x => `<button type="button" data-sk="${x.k}" aria-pressed="${x.k === STM.sel}" aria-label="${x.aria}"><span>${x.lab}</span></button>`
  ).join("")}</div></div>`;
  if (cw) {
    host.scrollLeft = STX[MODE] ?? host.scrollWidth;
    host.onscroll = () => (STX[MODE] = host.scrollLeft);
  }
}

/* ---------- Rankingi ---------- */
const rkKinds = () =>
  MODE === "w"
    ? [
        [
          ["cr", "Najlepsze"],
          ["cv", "Popularne"],
          ["cp", "Planowane"],
          ["cf", "Trasy"]
        ],
        [
          ["cn", "Najwięcej ocen"],
          ["ck", "Najwięcej km jednego dnia"],
          ["cpl", "Polskie ośrodki"]
        ]
      ]
    : [
        [
          ["ch", "Najlepsze"],
          ["cv", "Popularne"],
          ["cp", "Planowane"]
        ],
        [
          ...(HUBRATE
            ? [
                ["cr", "Najwyżej oceniane miejsca"],
                ["cn", "Najwięcej ocen miejsc"]
              ]
            : []),
          ["chn", "Najwięcej ocen szlaków"],
          ["cs", "Szarlotki (ranking ogólny)"],
          ["cpl", "Polskie szlaki"]
        ]
      ];

/* pozycje rankingu: {n: nazwa, sub, val, id, hi, vis}; kolejność i liczby jak dotąd (ranking społeczności) */
function rkData(pick) {
  const W = MODE === "w",
    cm = COM[MODE],
    wait = { wait: 1 },
    msg = t => ({ msg: t }),
    out = (L, empty, all) => (L.length ? { L: all ? L : L.slice(0, 50) } : { msg: empty }),
    pl = x => x + " " + plur(x, "osoba", "osoby", "osób"),
    star = a => "★ " + fmtAvg(a),
    cc = r => r.c.split(",")[0],
    seen = id => !RO && isVis(id),
    place = (r, val, sub) => ({ n: r.n, sub: sub ?? esc(cname(cc(r))), val, id: r.id, vis: seen(r.id) }),
    hike = (x, val) => ({
      n: x.h.n,
      sub: esc(x.r.n),
      val,
      id: x.r.id,
      hi: x.i,
      vis: !RO && !!(visits[x.r.id] && visits[x.r.id].done && visits[x.r.id].done[x.i])
    }),
    hikes = (src, ok) => {
      const L = [];
      R.forEach(r => {
        const m = src[r.id] || {};
        Object.keys(m).forEach(i => {
          if (r.hikes[i] && !r.hikes[i].del && ok(m[i], r)) L.push({ h: r.hikes[i], i, r, ...m[i] });
        });
      });
      return L;
    },
    rr = RATE[MODE] || {},
    rated = () => R.filter(r => rr[r.id] && rr[r.id].n > 0);
  if (pick === "cf") {
    if (!PSF.done) return wait;
    const L = Object.entries(PSF.n)
      .map(([k, n]) => {
        const r = psResort(k),
          p = k.split("|");
        if (!r || !(n > 0)) return null;
        const nr = p.length === 3 ? PS_NAMES[k] || p[1] : "",
          name = !nr ? "Trasa bez numeru i nazwy" : psIsNum(nr) ? "Trasa " + nr : nr;
        return {
          n: name,
          at: r.n /* numer trasy bez ośrodka nic nie mówi: na podium dopisujemy ośrodek */,
          sub: (p.length === 3 ? `<i class="rkps ps${p[2]}"></i>` : "") + esc(r.n),
          val: `${n} ${IC.heart}`,
          id: r.id,
          vis: seen(r.id),
          c: n
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, "pl"));
    return out(L, "Jeszcze nikt nie dodał ulubionych tras.");
  }
  if (!cm) return wait;
  if (pick === "ck") {
    if (!COMK) return wait;
    if (COMK.err) return msg("Ten ranking wymaga uruchomienia pliku social13.sql w Supabase.");
    return out(
      COMK.filter(x => byId[x.pid])
        .sort((a, b) => b.km - a.km)
        .map(x => place(byId[x.pid], Math.round(x.km * 10) / 10 + " km")),
      "Jeszcze nikt nie ma zapisanych km z jednego dnia."
    );
  }
  if (cm.err) return msg("Ranking społeczności nie jest jeszcze włączony. Właściciel apki musi uruchomić plik SQL w Supabase.");
  if (pick === "cpl") {
    const PL = R.filter(r => cc(r) === "PL");
    if (W) {
      const q = r => (rr[r.id] && rr[r.id].n ? rr[r.id].a : 0),
        p = r => (cm[r.id] && cm[r.id].v) || 0;
      return out(
        PL.filter(r => q(r) || p(r))
          .sort((a, b) => q(b) - q(a) || p(b) - p(a))
          .map(r => place(r, q(r) ? star(q(r)) : "–", pl(p(r)))),
        "Jeszcze nikt nie zaznaczył polskich ośrodków.",
        true
      );
    }
    return out(
      hikes(RATEH, (m, r) => cc(r) === "PL" && m.n > 0)
        .sort((a, b) => b.a - a.a || b.n - a.n)
        .map(x => hike(x, `${star(x.a)} <small>(${x.n})</small>`)),
      "Jeszcze nikt nie ocenił polskich szlaków.",
      true
    );
  }
  if ((pick === "cv" || pick === "cp") && !W && comKind[pick] === "h") {
    const k = pick === "cv" ? "v" : "p",
      o = k === "v" ? "p" : "v";
    if (!COMH) return wait;
    if (COMH.err) return msg("Ranking szlaków wymaga uruchomienia pliku social10.sql w Supabase.");
    return out(
      hikes(COMH, m => m[k] > 0)
        .sort((a, b) => b[k] - a[k] || b[o] - a[o] || a.h.n.localeCompare(b.h.n, "pl"))
        .map(x => hike(x, pl(x[k]))),
      k === "v" ? "Jeszcze nikt nie odhaczył tu szlaków." : "Jeszcze nikt nie zaplanował tu szlaków."
    );
  }
  if (pick === "cv" || pick === "cp") {
    const k = pick === "cv" ? "v" : "p",
      o = k === "v" ? "p" : "v";
    return out(
      R.filter(r => cm[r.id] && cm[r.id][k] > 0)
        .sort((a, b) => cm[b.id][k] - cm[a.id][k] || cm[b.id][o] - cm[a.id][o] || a.n.localeCompare(b.n, "pl"))
        .map(r => place(r, pl(cm[r.id][k]))),
      k === "v" ? "Jeszcze nikt nie zaznaczył tu odwiedzin." : "Jeszcze nikt nie dodał tu planów."
    );
  }
  if (pick === "cr")
    return out(
      rated()
        .sort((a, b) => rr[b.id].a - rr[a.id].a || rr[b.id].n - rr[a.id].n)
        .map(r => place(r, `${star(rr[r.id].a)} <small>(${rr[r.id].n})</small>`)),
      "Jeszcze nikt nie ocenił miejsc."
    );
  if (pick === "cn")
    return out(
      rated()
        .sort((a, b) => rr[b.id].n - rr[a.id].n || rr[b.id].a - rr[a.id].a)
        .map(r => place(r, `${rr[r.id].n} <small>(${star(rr[r.id].a)})</small>`)),
      "Jeszcze nikt nie ocenił miejsc."
    );
  if (pick === "cs") {
    if (!COMP) return wait;
    if (COMP.err) return msg("Ranking szarlotek wymaga uruchomienia pliku SQL w Supabase.");
    return out(
      COMP.slice()
        .sort((a, b) => (a.a == null) - (b.a == null) || (b.a || 0) - (a.a || 0) || b.nr - a.nr || b.ate - a.ate || a.n.localeCompare(b.n, "pl"))
        .map(x => ({
          n: x.n,
          sub: `${byId[x.pid] ? esc(byId[x.pid].n) + " · " : ""}<span>jadło: ${x.ate}</span>`,
          val: x.a == null ? "<small>bez ocen</small>" : `${star(x.a)} <small>(${x.nr})</small>`,
          vis: !RO && !!(visits[x.pid] && visits[x.pid].sz && visits[x.pid].sz[x.n])
        })),
      "Jeszcze nikt nie zaznaczył szarlotki.",
      true
    );
  }
  const L = hikes(RATEH, m => m.n > 0);
  return pick === "chn"
    ? out(
        L.sort((a, b) => b.n - a.n || b.a - a.a).map(x => hike(x, `${x.n} <small>(${star(x.a)})</small>`)),
        "Jeszcze nikt nie ocenił szlaków."
      )
    : out(
        L.sort((a, b) => b.a - a.a || b.n - a.n).map(x => hike(x, `${star(x.a)} <small>(${x.n})</small>`)),
        "Jeszcze nikt nie ocenił szlaków."
      );
}

/* porównanie ze znajomymi: zimą liczba ośrodków, latem przebyte szlaki */
function rkFriends() {
  if (RO || typeof FRD !== "object") return "";
  const W = MODE === "w",
    count = vs =>
      Object.entries(vs || {}).reduce((n, [id, v]) => {
        const r = byId[id];
        if (!r) return n;
        if (W) return n + (v.s === "v" ? 1 : 0);
        return n + Object.keys(v.done || {}).filter(i => r.hikes[i] && !r.hikes[i].del && !isRoute(r, i)).length;
      }, 0),
    L = Object.keys(FRD).map(u => ({ u, n: count(W ? FRD[u].visits : FRD[u].hvisits) }));
  if (!L.length) return "";
  L.push({ u: "", n: count(visits) });
  const me = String((store.prof && store.prof.username) || store.name || "?"),
    COL = ["#2f6f5e", "#7a4c86", "#2f6a9c", "#7d6118", "#9c4a3c", "#46608f"],
    col = u => COL[[...u].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length];
  return `<h2 class="st-t">Wśród znajomych</h2>${L.sort((a, b) => b.n - a.n || a.u.localeCompare(b.u))
    .map(x => {
      const u = x.u || me,
        av = `<i class="rkav" style="background:${col(u)}">${esc(u.charAt(0).toUpperCase())}</i>`,
        val = `<span class="rkv">${x.n} ${W ? plur(x.n, "ośrodek", "ośrodki", "ośrodków") : plur(x.n, "szlak", "szlaki", "szlaków")}</span>`;
      return x.u
        ? `<button type="button" class="rkrow" data-u="${esc(x.u)}">${av}<span class="rkt"><b data-nt>@${esc(x.u)}</b></span>${val}</button>`
        : `<div class="rkrow">${av}<span class="rkt"><b>Ty</b></span>${val}</div>`;
    })
    .join("")}`;
}

const RKP_H = 264,
  RKP_TOP = 120;
/* podium: trzy szczyty (2., 1., 3.), wysokość = miejsce, podpis nad szczytem */
function rkPodium() {
  const host = $("comrank").querySelector(".rks-art");
  if (!host) return;
  const cw = host.clientWidth,
    W = Math.round(cw || 390),
    T = host._top || [],
    ord = [1, 0, 2].filter(i => T[i]),
    vals = ord.map(i => [10, 7.4, 5.6][i]);
  host._cw = cw;
  host.innerHTML =
    granSvg(ord.length ? vals : [7.4, 10, 5.6], { m: MODE, W, H: RKP_H, top: RKP_TOP, seed: 8 }) +
    `<div class="rks-pk">${ord
      .map((i, k) => {
        const x = T[i],
          y = RKP_H - (RKP_H - RKP_TOP) * (0.34 + (0.66 * vals[k]) / 10); /* jak yOf w granSvg */
        return `<button type="button"${x.id ? ` data-id="${esc(x.id)}"` : ""}${x.hi != null ? ` data-hi="${x.hi}"` : ""}><span class="rks-lab" style="bottom:${Math.round(RKP_H - y + 3)}px"><b>${esc(x.n)}</b>${x.at ? `<em>${esc(x.at)}</em>` : ""}<span>${x.val}${x.vis ? ` <span class="rkok" role="img" aria-label="Byłeś tu">${IC.check}</span>` : ""}</span></span><i>${i + 1}</i></button>`;
      })
      .join("")}</div>`;
}

function renderRank() {
  const el = $("comrank");
  if (!el || !$("v-ranking").classList.contains("on")) return;
  const W = MODE === "w",
    md = MODE,
    ok = !!(SBC && store && store.sb),
    [main, extra] = rkKinds(),
    all = main.concat(extra);
  if (!all.some(k => k[0] === RKSEL[md])) RKSEL[md] = main[0][0];
  const pick = RKSEL[md],
    other = extra.find(k => k[0] === pick);
  if (ok) {
    loadCommunity();
    loadRatings();
    if (pick === "cf") {
      const first = !PSF.done;
      psCounts().then(() => first && PSF.done && renderRank());
    }
  }
  const d = ok ? rkData(pick) : { msg: "Brak połączenia" },
    L = d.L || [],
    key = "c" + md + pick,
    rows = (RKOPEN[key] ? L : L.slice(0, 10)).slice(3);
  const row = (x, k) => {
    const tag = x.id ? "button" : "div";
    return `<${tag}${x.id ? ` type="button" data-id="${esc(x.id)}"` : ""}${x.hi != null ? ` data-hi="${x.hi}"` : ""} class="rkrow"><span class="rkn">${k + 4}</span><span class="rkt"><b>${esc(x.n)}</b><small>${x.sub}</small></span>${x.vis ? `<span class="rkok" role="img" aria-label="Byłeś tu">${IC.check}</span>` : ""}<span class="rkv">${x.val}</span></${tag}>`;
  };
  const v = $("v-ranking"),
    y = v.scrollTop;
  el.innerHTML = `<div class="rks rks-${md}"><div class="rks-art"></div>${
    ok
      ? `<div class="rks-kinds">${main
          .map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${k === pick}"><span>${l}</span></button>`)
          .join(
            ""
          )}<label class="rks-more${other ? " on" : ""}"><span>${IC.chev}</span><select id="rkx" aria-label="Więcej rankingów"><option value="" disabled${other ? "" : " selected"}>Więcej rankingów</option>${extra
          .map(([k, l]) => `<option value="${k}"${k === pick ? " selected" : ""}>${l}</option>`)
          .join("")}</select></label></div>`
      : ""
  }</div>
  <div class="rks-body">${other ? `<h2 class="st-t">${other[1]}</h2>` : ""}${
    ok && !W && (pick === "cv" || pick === "cp")
      ? `<div class="seg" id="rkkind"><button data-k="h" class="${comKind[pick] === "h" ? "on" : ""}">Szlaki</button><button data-k="p" class="${comKind[pick] === "h" ? "" : "on"}">Miejsca</button></div>`
      : ""
  }${d.wait ? `<div class="rks-msg">${skel(6)}</div>` : d.msg ? `<div class="rks-msg">${d.msg}</div>` : rows.map(row).join("") + rkMoreBtn(key, L.length)}${ok ? rkFriends() : ""}</div>`;
  el.querySelector(".rks-art")._top = L.slice(0, 3);
  rkPodium();
  v.scrollTop = y;
}

$("comrank").addEventListener("click", e => {
  const k = e.target.closest("[data-kind]");
  if (k) {
    RKSEL[MODE] = k.dataset.kind;
    renderRank();
    return;
  }
  const s = e.target.closest("#rkkind button");
  if (s) {
    comKind[RKSEL[MODE]] = s.dataset.k;
    renderRank();
    return;
  }
  const m = e.target.closest("[data-rkmore]");
  if (m) {
    RKOPEN[m.dataset.rkmore] = !RKOPEN[m.dataset.rkmore];
    renderRank();
    return;
  }
  const u = e.target.closest("[data-u]");
  if (u) {
    openPerson(u.dataset.u);
    return;
  }
  rkOpen(e.target.closest("[data-id]"));
});
$("comrank").addEventListener("change", e => {
  if (e.target.id !== "rkx" || !e.target.value) return;
  RKSEL[MODE] = e.target.value;
  renderRank();
});
/* rysunki mają szerokość ekranu: po pokazaniu zakładki albo zmianie rozmiaru okna rysujemy je na nowo */
if (window.ResizeObserver) {
  new ResizeObserver(() => {
    const h = $("stats").querySelector(".smt-scroll");
    if (h && h.clientWidth && STM && h.clientWidth !== STM.cw) stMountain();
  }).observe($("stats"));
  new ResizeObserver(() => {
    const h = $("comrank").querySelector(".rks-art");
    if (h && h.clientWidth && h.clientWidth !== h._cw) rkPodium();
  }).observe($("comrank"));
}
