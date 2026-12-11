/* === Kolekcje (lato): Korona Gór Polski i pieczątki schronisk (wersja testowa) — w Statystyki → Rankingi → Moje === */
/* szczyt zdobyty = odhaczony („Byłem”) którykolwiek z podanych szlaków [hub, nazwa szlaku] */
const KGP = [
  [
    "Rysy",
    2499,
    "Tatry",
    [
      ["h-zakopane", "Rysy"],
      ["h-strbske", "Rysy ze strony słowackiej"]
    ]
  ],
  [
    "Babia Góra",
    1725,
    "Beskid Żywiecki",
    [
      ["h-zawoja", "Babia Góra z Krowiarek"],
      ["h-zawoja", "Babia Góra – Markowe Szczawiny"],
      ["h-zawoja", "Babia Góra – Perć Akademików"]
    ]
  ],
  ["Śnieżka", 1603, "Karkonosze", [["h-karpacz", "Śnieżka"]]],
  ["Śnieżnik", 1425, "Masyw Śnieżnika", [["h-klodzko", "Śnieżnik (1425 m)"]]],
  ["Tarnica", 1346, "Bieszczady", [["h-bieszczady", "Tarnica"]]],
  [
    "Turbacz",
    1310,
    "Gorce",
    [
      ["h-rabka", "Turbacz (1310 m)"],
      ["h-rabka", "Turbacz z Nowego Targu"]
    ]
  ],
  ["Radziejowa", 1266, "Beskid Sądecki", [["h-rabka", "Radziejowa (1262 m)"]]],
  ["Skrzyczne", 1257, "Beskid Śląski", [["h-szczyrk", "Skrzyczne"]]],
  ["Mogielica", 1170, "Beskid Wyspowy", [["h-rabka", "Mogielica (1171 m)"]]],
  ["Wysoka Kopa", 1126, "Góry Izerskie", [["h-izery", "Wysoka Kopa (1126 m)"]]],
  ["Rudawiec", 1106, "Góry Bialskie", [["h-klodzko", "Rudawiec (1106 m)"]]],
  ["Orlica", 1084, "Góry Orlickie", [["h-slezanie", "Orlica (1084 m)"]]],
  ["Wysoka", 1050, "Pieniny", [["h-szczawnica", "Wysoka (1050 m)"]]],
  ["Wielka Sowa", 1015, "Góry Sowie", [["h-sowie", "Wielka Sowa (1015 m)"]]],
  ["Lackowa", 997, "Beskid Niski", [["h-lackowa", "Lackowa (997 m)"]]],
  ["Kowadło", 989, "Góry Złote", [["h-klodzko", "Kowadło (989 m)"]]],
  ["Jagodna", 977, "Góry Bystrzyckie", [["h-klodzko", "Góry Bystrzyckie – Jagodna"]]],
  ["Skalnik", 945, "Rudawy Janowickie", [["h-karpacz", "Skalnik (945 m)"]]],
  ["Waligóra", 936, "Góry Kamienne", [["h-walbrzych", "Waligóra (936 m)"]]],
  ["Czupel", 930, "Beskid Mały", [["h-szczyrk", "Czupel (930 m)"]]],
  [
    "Szczeliniec Wielki",
    919,
    "Góry Stołowe",
    [
      ["h-klodzko", "Szczeliniec Wielki (919 m)"],
      ["h-klodzko", "Szczeliniec – Błędne Skały – Radkowskie Skały"]
    ]
  ],
  ["Lubomir", 904, "Beskid Makowski", [["h-rabka", "Lubomir (904 m)"]]],
  ["Biskupia Kopa", 889, "Góry Opawskie", [["h-slezanie", "Biskupia Kopa (889 m)"]]],
  ["Chełmiec", 851, "Góry Wałbrzyskie", [["h-walbrzych", "Chełmiec (851 m)"]]],
  ["Kłodzka Góra", 765, "Góry Bardzkie", [["h-klodzko", "Kłodzka Góra (765 m)"]]],
  ["Skopiec", 724, "Góry Kaczawskie", [["h-slezanie", "Skopiec (724 m)"]]],
  [
    "Ślęża",
    718,
    "Masyw Ślęży",
    [
      ["h-slezanie", "Ślęża (718 m)"],
      ["h-slezanie", "Ślęża z Sobótki"]
    ]
  ],
  ["Łysica", 614, "Góry Świętokrzyskie", [["h-slezanie", "Łysica (614 m)"]]]
];

/* odhaczony szlak o danej nazwie w hubie (wizyty lata, niezależnie od trybu) */
function crHikeDone(hub, name) {
  const r = byIdS[hub],
    v = (MODE === "s" ? visits : sVisits)[hub];
  if (!r || !v || !v.done) return false;
  return r.hikes.some((h, i) => h.n === name && !h.del && v.done[i]);
}

function crPg(a, b, lab) {
  const pc = b ? Math.min(100, Math.round((100 * a) / b)) : 0;
  return `<div class="pg${a >= b && b ? " full" : ""}"><div class="pgt"><span>${lab}</span><b>${a}<small> / ${b}</small></b></div><div class="pgb"><i style="width:${pc}%"></i></div></div>`;
}

function kgpCard() {
  const L = KGP.map(([n, m, pas, ln]) => ({ n, m, pas, hub: (ln.find(x => byIdS[x[0]]) || ln[0])[0], ok: ln.some(x => crHikeDone(x[0], x[1])) }));
  const got = L.filter(x => x.ok).length;
  return `<div class="card"><h3>Korona Gór Polski</h3><div class="sub">Najwyższe szczyty 28 pasm. Szczyt liczy się, gdy odhaczysz „Byłem” przy szlaku na niego.</div>${crPg(got, L.length, "Zdobyte")}<table>${L.map(
    (x, k) =>
      `<tr><td class="rkl" data-id="${esc(x.hub)}">${k + 1}. ${esc(x.n)} <span class="small">${x.m} m</span><div class="small">${esc(x.pas)}</div></td><td class="r">${x.ok ? `<span class="crok">✓</span>` : `<span class="small">–</span>`}</td></tr>`
  ).join("")}</table></div>`;
}

/* pieczątki: schroniska z pola `sk` szlaków; zebrana = odhaczony szlak do tej chaty albo zaznaczona szarlotka */
function stampCard() {
  const M = {};
  SUMMER.R.forEach(r =>
    (r.hikes || []).forEach((h, i) => {
      if (!h.sk || h.del) return;
      const e = (M[h.sk] = M[h.sk] || { k: h.sk, hub: r.id, ok: false, pie: false });
      const v = (MODE === "s" ? visits : sVisits)[r.id];
      if (v && v.done && v.done[i]) e.ok = true;
      if (v && v.sz && v.sz[h.sk]) e.ok = e.pie = true;
    })
  );
  const L = Object.values(M).sort((a, b) => b.ok - a.ok || a.k.localeCompare(b.k, "pl")),
    got = L.filter(x => x.ok).length;
  const short = s => {
    const t = s.replace(/^Schronisko( PTTK)?\s*/i, "");
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  return `<div class="card"><h3>Pieczątki schronisk <span class="small">(test)</span></h3><div class="sub">Pieczątkę dostajesz za odhaczony szlak do schroniska albo zjedzoną tam szarlotkę.</div>${crPg(got, L.length, "Zebrane")}<div class="stg">${L.map(
    x =>
      `<div class="stp${x.ok ? " on" : ""} rkl" data-id="${esc(x.hub)}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 19 6.5-11 4 6.5 2.5-4L21 19z"/></svg></i><span>${esc(short(x.k))}</span>${x.pie ? `<small>szarlotka</small>` : ""}</div>`
  ).join("")}</div></div>`;
}
