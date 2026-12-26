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
      ["h-zawoja", "Babia Góra – Perć Akademików"],
      ["h-zawoja", "Babia Góra"]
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

/* Korona Beskidów Polskich (PTT): najwyższe szczyty 9 pasm Beskidów, wszystkie są też w KGP */
const KBP = ["Babia Góra", "Tarnica", "Turbacz", "Radziejowa", "Skrzyczne", "Mogielica", "Lackowa", "Czupel", "Lubomir"].map(n => KGP.find(x => x[0] === n));
/* Turystyczna Korona Tatr (PTT): 54 szczyty i 6 przełęczy, Polska i Słowacja; bez szlaku w bazie = [] (nie da się odhaczyć) */
const KTT = [
  ["Rysy (szczyt słowacki)", 2503, "Słowacja", [["h-strbske", "Rysy ze strony słowackiej"]]],
  ["Rysy", 2499, "Polska", [["h-zakopane", "Rysy"]]],
  ["Krywań", 2494, "Słowacja", [["h-strbske", "Krywań (2494 m)"]]],
  ["Sławkowski Szczyt", 2452, "Słowacja", [["h-tlomnica", "Slavkovský štít (2452 m)"]]],
  ["Mała Wysoka", 2429, "Słowacja", [["h-smokovec", "Mała Wysoka (2429 m)"]]],
  ["Lodowa Przełęcz", 2372, "Słowacja", [["h-smokovec", "Lodowa Przełęcz (2372 m)"]]],
  ["Koprowy Wierch", 2367, "Słowacja", [["h-strbske", "Koprowy Wierch (2367 m)"]]],
  ["Czerwona Ławka", 2352, "Słowacja", [["h-smokovec", "Czerwona Ławka (2352 m)"]]],
  ["Bystry Przechód", 2314, "Słowacja", [["h-strbske", "Bystra Ławka (2315 m)"]]],
  ["Przełęcz pod Chłopkiem", 2307, "Polska", [["h-zakopane", "Przełęcz pod Chłopkiem (2307 m)"]]],
  ["Świnica", 2301, "Polska", [["h-zakopane", "Świnica (2301 m)"]]],
  [
    "Kozi Wierch",
    2291,
    "Polska",
    [
      ["h-zakopane", "Kozi Wierch (2291 m)"],
      ["h-zakopane", "Orla Perć (Zawrat – Krzyżne)"]
    ]
  ],
  ["Rohatka", 2288, "Słowacja", [["h-smokovec", "Rohatka (2288 m)"]]],
  ["Kozie Czuby", 2266, "Polska", [["h-zakopane", "Orla Perć (Zawrat – Krzyżne)"]]],
  ["Bystra", 2248, "Słowacja", [["h-podbanske", "Bystra (2248 m)"]]],
  ["Zadni Granat", 2240, "Polska", [["h-zakopane", "Orla Perć (Zawrat – Krzyżne)"]]],
  ["Pośredni Granat", 2234, "Polska", [["h-zakopane", "Orla Perć (Zawrat – Krzyżne)"]]],
  ["Jagnięcy Szczyt", 2229, "Słowacja", [["h-tlomnica", "Jagnięcy Szczyt (2229 m)"]]],
  ["Mały Kozi Wierch", 2228, "Polska", [["h-zakopane", "Orla Perć (Zawrat – Krzyżne)"]]],
  [
    "Skrajny Granat",
    2225,
    "Polska",
    [
      ["h-zakopane", "Granaty (Skrajny, 2225 m)"],
      ["h-zakopane", "Orla Perć (Zawrat – Krzyżne)"]
    ]
  ],
  ["Raczkowa Czuba", 2194, "Słowacja", [["h-podbanske", "Jakubina (2194 m)"]]],
  ["Baraniec", 2184, "Słowacja", [["h-ziarska", "Baraniec (2182 m)"]]],
  ["Banówka", 2178, "Słowacja", [["h-zuberec", "Baníkov (2178 m)"]]],
  ["Starorobociański Wierch", 2176, "Polska", []],
  ["Szpiglasowy Wierch", 2172, "Polska", [["h-zakopane", "Szpiglasowy Wierch (2172 m)"]]],
  ["Pachola", 2166, "Słowacja", [["h-zuberec", "Pachoł (2167 m)"]]],
  ["Hruba Kopa", 2163, "Słowacja", [["h-zuberec", "Hruba Kopa (2166 m)"]]],
  ["Błyszcz", 2159, "Polska", []],
  ["Kościelec", 2155, "Polska", [["h-zakopane", "Kościelec (2155 m)"]]],
  ["Trzy Kopy", 2150, "Słowacja", [["h-zuberec", "Trzy Kopy (2136 m)"]]],
  ["Wyżni Przysłop", 2145, "Słowacja", []],
  ["Jarząbczy Wierch", 2137, "Polska", [["h-zakopane", "Jarząbczy Wierch (2137 m)"]]],
  ["Rohacz Płaczliwy", 2126, "Słowacja", [["h-zuberec", "Rohacz Płaczliwy (2125 m)"]]],
  [
    "Krzesanica",
    2122,
    "Polska",
    [
      ["h-zakopane", "Krzesanica (2122 m)"],
      ["h-zakopane", "Czerwone Wierchy – pętla"],
      ["h-zakopane", "Czerwone Wierchy z Doliny Kościeliskiej"]
    ]
  ],
  ["Skrajne Solisko", 2117, "Słowacja", [["h-strbske", "Predné Solisko (2093 m)"]]],
  [
    "Małołączniak",
    2096,
    "Polska",
    [
      ["h-zakopane", "Małołączniak (2096 m)"],
      ["h-zakopane", "Czerwone Wierchy – pętla"],
      ["h-zakopane", "Czerwone Wierchy z Doliny Kościeliskiej"]
    ]
  ],
  [
    "Ciemniak",
    2096,
    "Polska",
    [
      ["h-zakopane", "Ciemniak (2096 m)"],
      ["h-zakopane", "Czerwone Wierchy – pętla"],
      ["h-zakopane", "Czerwone Wierchy z Doliny Kościeliskiej"]
    ]
  ],
  ["Smrek", 2089, "Słowacja", []],
  ["Rohacz Ostry", 2088, "Słowacja", [["h-zuberec", "Rohacz Ostry (2088 m)"]]],
  ["Spalona", 2083, "Słowacja", []],
  [
    "Wołowiec",
    2064,
    "Polska",
    [
      ["h-zakopane", "Wołowiec (2064 m)"],
      ["h-zuberec", "Wołowiec z Zubercu"]
    ]
  ],
  ["Salatyn", 2050, "Słowacja", [["h-zuberec", "Salatyński Wierch (2048 m)"]]],
  ["Rakuska Czuba", 2037, "Słowacja", [["h-tlomnica", "Rakuska Czuba (2037 m)"]]],
  ["Wrota Chałubińskiego", 2022, "Polska", []],
  ["Beskid", 2012, "Polska", []],
  [
    "Kopa Kondracka",
    2005,
    "Polska",
    [
      ["h-zakopane", "Kopa Kondracka (2005 m)"],
      ["h-zakopane", "Czerwone Wierchy – pętla"],
      ["h-zakopane", "Czerwone Wierchy z Doliny Kościeliskiej"]
    ]
  ],
  ["Kończysty Wierch", 2002, "Polska", []],
  ["Kasprowy Wierch", 1987, "Polska", [["h-zakopane", "Kasprowy Wierch (1987 m)"]]],
  ["Osterwa", 1984, "Słowacja", [["h-strbske", "Osterwa (1984 m)"]]],
  ["Brestowa", 1934, "Słowacja", [["h-zuberec", "Brestowa (1934 m)"]]],
  [
    "Giewont",
    1895,
    "Polska",
    [
      ["h-zakopane", "Giewont – Wielki (1895 m)"],
      ["h-zakopane", "Hala Kondratowa i Giewont"]
    ]
  ],
  [
    "Rakoń",
    1879,
    "Polska",
    [
      ["h-zakopane", "Rakoń (1879 m)"],
      ["h-zakopane", "Dolina Chochołowska i Rakoń"]
    ]
  ],
  ["Ornak", 1854, "Polska", [["h-zakopane", "Ornak (1854 m)"]]],
  ["Siwy Wierch", 1805, "Słowacja", [["h-zuberec", "Siwy Wierch (1805 m)"]]],
  ["Świstowa Czuba", 1763, "Polska", []],
  ["Trzydniowiański Wierch", 1758, "Polska", []],
  ["Grześ", 1653, "Polska", [["h-zakopane", "Grześ (1653 m)"]]],
  ["Gęsia Szyja", 1489, "Polska", [["h-zakopane", "Rusinowa Polana i Gęsia Szyja"]]],
  ["Wielki Kopieniec", 1328, "Polska", [["h-zakopane", "Kopieniec Wielki (1328 m)"]]],
  ["Nosal", 1206, "Polska", [["h-zakopane", "Nosal (1206 m)"]]]
];

/* odhaczony szlak o danej nazwie w hubie (wizyty lata, niezależnie od trybu) */
function crHikeDone(hub, name) {
  const r = byIdS[hub],
    v = (MODE === "s" ? visits : sVisits)[hub];
  if (!r || !v || !v.done) return false;
  return r.hikes.some((h, i) => hkIs(h, name) && !h.del && v.done[i]);
}

function crPg(a, b, lab) {
  const pc = b ? Math.min(100, Math.round((100 * a) / b)) : 0;
  return `<div class="pg${a >= b && b ? " full" : ""}"><div class="pgt"><span>${lab}</span><b>${a}<small> / ${b}</small></b></div><div class="pgb"><i style="width:${pc}%"></i></div></div>`;
}

/* lista: [nazwa, wysokość, pasmo/kraj, [[hub, szlak], ...]] */
function crownCard(title, sub, L0) {
  const L = L0.map(([n, m, pas, ln]) => {
    /* klik w szczyt: strona odhaczonego szlaku, a gdy żadnego – pierwszego z listy */
    const [hub, name] = ln.find(x => crHikeDone(x[0], x[1])) || ln.find(x => byIdS[x[0]]) || ln[0] || ["", ""];
    const hi = byIdS[hub] ? byIdS[hub].hikes.findIndex(h => hkIs(h, name) && !h.del) : -1;
    return { n, m, pas, hub, hi, ok: ln.some(x => crHikeDone(x[0], x[1])) };
  });
  const got = L.filter(x => x.ok).length;
  return `<div class="card"><h3>${title}</h3><div class="sub">${sub}</div>${crPg(got, L.length, "Zdobyte")}<table>${L.map(
    (x, k) =>
      `<tr><td${x.hub ? ` class="rkl" data-id="${esc(x.hub)}"${x.hi < 0 ? "" : ` data-hi="${x.hi}"`}` : ""}>${k + 1}. ${esc(x.n)} <span class="small">${x.m} m</span><div class="small">${esc(x.pas)}${x.hub ? "" : " · brak szlaku w bazie"}</div></td><td class="r">${x.ok ? `<span class="crok">✓</span>` : `<span class="small">–</span>`}</td></tr>`
  ).join("")}</table></div>`;
}
const kgpCard = () => crownCard("Korona Gór Polski", "Najwyższe szczyty 28 pasm. Szczyt liczy się, gdy odhaczysz „Byłem” przy szlaku na niego.", KGP);
const kbpCard = () => crownCard("Korona Beskidów Polskich", "Najwyższe szczyty 9 pasm Beskidów (odznaka PTT). Liczy się odhaczony szlak na szczyt.", KBP);
const kttCard = () =>
  crownCard(
    "Turystyczna Korona Tatr",
    "54 szczyty i 6 przełęczy dostępnych szlakami, po polskiej i słowackiej stronie (odznaka PTT). Przejście Orlej Perci zalicza jej szczyty.",
    KTT
  );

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
