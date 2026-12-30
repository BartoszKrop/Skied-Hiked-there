/* ===== rysunki szczytów do książeczki (09g): własny kształt i znak rozpoznawczy każdej góry z Korony Gór Polski i Turystycznej Korony Tatr.
   Zapis: "x,y x,y …|który punkt to szczyt|ile skały 0–1|znak"; pole 100×100, dół góry poza kadrem. Rysunek uproszczony, nie do rozpoznawania gór w terenie ===== */
const KSZ = {
  Rysy: "0,84 16,64 26,56 33,41 39,48 49,21 56,33 63,27 72,45 100,84|5|.8|snieg",
  "Babia Góra": "0,76 14,64 34,45 53,36 62,38 74,54 100,74|3|.3|",
  Śnieżka: "0,82 18,71 34,52 47,36 55,36 68,54 84,71 100,80|3|.5|spodki",
  Śnieżnik: "0,76 20,62 38,51 52,47 66,51 84,63 100,74|3|0|wieza",
  Tarnica: "0,74 18,59 32,46 41,50 48,53 58,40 66,35 80,54 100,72|6|0|krzyz",
  Turbacz: "0,72 20,60 40,53 60,52 80,58 100,70|3|0|obelisk,las",
  Radziejowa: "0,74 24,58 46,46 58,46 78,60 100,76|2|0|drewno,las",
  Skrzyczne: "0,78 22,60 44,43 56,43 74,57 100,72|2|0|maszt",
  Mogielica: "0,78 20,64 38,46 50,40 62,47 82,66 100,80|3|0|drewno,las",
  "Wysoka Kopa": "0,68 24,58 48,52 72,55 100,66|2|0|las",
  Rudawiec: "0,74 26,60 50,50 70,58 100,68|2|0|las,slupek",
  Orlica: "0,72 28,58 54,49 76,57 100,72|2|0|wieza,las",
  Wysoka: "0,80 18,66 34,54 42,40 50,34 57,44 70,58 100,78|4|.55|las",
  "Wielka Sowa": "0,78 22,64 42,54 56,54 76,64 100,78|2|0|kamienna,las",
  Lackowa: "0,66 26,52 52,42 66,46 78,66 100,78|2|0|las,slupek",
  Kowadło: "0,76 30,60 44,51 56,50 64,56 100,74|3|.12|skalki,las",
  Jagodna: "0,70 30,60 52,54 74,59 100,69|2|0|wieza,las",
  Skalnik: "0,76 24,62 40,52 58,51 76,62 100,76|3|.1|skalki,las",
  Waligóra: "0,86 20,74 38,50 50,36 62,51 80,76 100,86|3|0|las",
  Czupel: "0,72 22,62 44,48 56,48 80,60 100,74|2|0|las,slupek",
  "Szczeliniec Wielki": "0,80 20,68 24,50 27,46 72,44 76,49 80,66 100,78|4|0|stol",
  Lubomir: "0,74 26,60 48,49 62,50 82,62 100,74|2|0|kopula,las",
  "Biskupia Kopa": "0,80 24,64 42,49 54,46 66,53 84,68 100,80|3|0|kamienna,las",
  Chełmiec: "0,84 20,70 38,50 50,44 64,50 82,70 100,84|3|0|krzyz,maszt2,las",
  "Kłodzka Góra": "0,72 28,59 50,50 72,58 100,70|2|0|wieza,las",
  Skopiec: "0,70 30,60 56,53 78,58 100,68|2|0|laka",
  Ślęża: "0,84 22,76 42,56 52,49 62,55 80,74 100,84|3|0|kosciol,rownina",
  Łysica: "0,74 26,61 48,52 60,52 80,62 100,74|2|.12|krzyz2,las",
  "Rysy (szczyt słowacki)": "0,84 20,62 30,52 38,40 45,31 53,19 60,30 66,42 76,52 100,82|5|.85|snieg",
  Krywań: "0,86 18,68 36,50 48,32 60,20 65,24 67,38 78,58 100,82|4|.7|krzyz",
  "Sławkowski Szczyt": "0,78 14,60 30,42 44,31 60,30 76,42 90,60 100,74|3|.7|",
  "Mała Wysoka": "0,86 20,68 36,48 50,28 63,49 80,70 100,86|3|.85|",
  "Lodowa Przełęcz": "0,30 12,24 26,40 38,54 50,58 62,52 74,34 88,22 100,34|4|.9|przel",
  "Koprowy Wierch": "0,80 20,62 36,38 44,33 54,41 64,35 80,58 100,80|2|.7|",
  "Czerwona Ławka": "0,40 14,28 26,34 38,46 46,60 52,60 60,44 72,30 84,24 100,42|4|.95|przel",
  "Bystry Przechód": "0,46 16,34 32,48 48,56 60,50 74,36 90,30 100,40|3|.85|przel",
  "Przełęcz pod Chłopkiem": "0,34 14,28 28,44 40,54 55,56 60,56 62,40 66,37 69,42 71,55 84,36 100,24|4|.9|przel",
  Świnica: "0,82 18,62 32,44 42,26 48,33 53,38 60,29 72,48 86,66 100,80|3|.85|",
  "Kozi Wierch": "0,80 16,64 34,44 50,27 58,31 74,50 100,78|3|.8|",
  Rohatka: "0,42 16,26 30,32 42,50 48,60 54,58 62,38 76,24 90,34 100,48|4|.95|przel",
  "Kozie Czuby": "0,82 16,62 28,44 34,31 39,42 48,26 54,40 62,31 70,48 84,64 100,80|5|.9|",
  Bystra: "0,82 20,62 40,40 52,31 66,44 84,64 100,80|3|.35|",
  "Zadni Granat": "0,80 14,60 28,36 38,48 50,44 58,50 70,48 84,62 100,78|2|.8|",
  "Pośredni Granat": "0,80 16,58 28,46 36,50 50,33 62,50 72,47 86,62 100,78|4|.8|",
  "Jagnięcy Szczyt": "0,84 22,66 40,48 52,38 60,24 66,36 74,56 100,82|4|.85|",
  "Mały Kozi Wierch": "0,82 18,66 30,50 42,35 50,31 60,42 66,40 78,58 100,80|4|.85|",
  "Skrajny Granat": "0,78 16,60 30,48 38,50 50,45 58,49 71,34 84,56 100,76|6|.8|",
  "Raczkowa Czuba": "0,80 22,62 40,46 54,34 68,48 84,60 100,76|3|.3|",
  Baraniec: "0,80 16,60 34,42 50,36 64,40 82,58 100,78|3|.2|",
  Banówka: "0,82 20,64 34,48 48,30 58,42 66,46 80,62 100,80|3|.65|",
  "Starorobociański Wierch": "0,84 24,64 42,44 54,29 66,46 82,66 100,82|3|.3|",
  "Szpiglasowy Wierch": "0,82 18,62 32,50 46,36 56,33 66,48 78,56 100,80|4|.7|",
  Pachola: "0,80 18,62 36,44 46,35 60,38 74,54 100,78|3|.55|",
  "Hruba Kopa": "0,80 20,60 34,44 48,37 58,36 72,50 86,64 100,78|4|.6|",
  Błyszcz: "0,82 24,64 44,44 58,34 66,40 78,58 100,80|3|.35|",
  Kościelec: "0,84 24,70 40,52 52,34 60,22 66,36 72,52 82,70 100,84|4|.9|",
  "Trzy Kopy": "0,80 14,60 24,41 33,50 45,35 55,48 66,39 76,52 88,64 100,78|4|.7|",
  "Wyżni Przysłop": "0,76 24,60 44,46 58,42 74,54 100,74|3|.2|",
  "Jarząbczy Wierch": "0,80 20,62 38,43 50,36 58,40 76,58 100,78|3|.3|",
  "Rohacz Płaczliwy": "0,84 18,66 34,46 46,27 56,38 64,44 78,60 100,82|3|.75|",
  Krzesanica: "0,72 20,55 40,41 56,33 62,34 64,58 78,62 100,76|3|.3|czerw",
  "Skrajne Solisko": "0,82 22,64 40,50 54,36 62,40 70,52 86,68 100,82|3|.65|wyciag",
  Małołączniak: "0,74 18,56 36,42 50,37 66,41 84,57 100,72|3|.1|czerw",
  Ciemniak: "0,70 14,54 32,40 46,37 60,46 80,62 100,74|3|.12|czerw",
  Smrek: "0,78 24,62 44,46 56,40 70,48 86,62 100,76|3|.15|",
  "Rohacz Ostry": "0,86 22,68 38,50 47,36 54,20 60,34 68,50 82,68 100,84|4|.85|",
  Spalona: "0,78 18,60 36,46 48,42 60,44 78,58 100,76|3|.4|",
  Wołowiec: "0,78 22,60 42,42 53,36 68,46 86,62 100,78|3|.15|slupek",
  Salatyn: "0,80 20,64 38,48 52,38 64,44 82,60 100,78|3|.4|",
  "Rakuska Czuba": "0,78 24,64 44,48 56,40 64,46 80,60 100,76|3|.35|",
  "Wrota Chałubińskiego": "0,46 14,34 28,30 40,40 45,60 53,60 58,40 72,28 86,34 100,48|4|.9|przel",
  Beskid: "0,72 22,58 44,47 58,43 76,52 100,70|3|.15|",
  "Kopa Kondracka": "0,76 20,58 38,44 52,38 66,44 84,60 100,76|3|.08|czerw",
  "Kończysty Wierch": "0,80 22,62 42,46 52,38 66,50 84,64 100,78|3|.2|",
  "Kasprowy Wierch": "0,80 20,62 38,46 50,38 60,40 78,56 100,76|3|.3|kolejka",
  Osterwa: "0,76 26,64 44,52 52,30 57,24 63,32 68,54 84,66 100,78|4|.85|",
  Brestowa: "0,74 22,58 44,45 58,43 78,56 100,72|3|.15|",
  Giewont: "0,78 10,60 22,46 30,41 36,47 43,49 48,38 55,26 62,37 70,52 84,58 100,72|7|.8|krzyz",
  Rakoń: "0,74 24,60 46,46 58,45 78,57 100,72|2|.08|",
  Ornak: "0,66 16,52 32,46 46,43 60,45 76,48 90,58 100,66|3|.12|",
  "Siwy Wierch": "0,78 16,62 30,48 36,36 40,46 46,32 52,30 56,44 62,36 68,50 84,64 100,78|6|.75|wapien",
  "Świstowa Czuba": "0,78 22,64 40,50 50,40 60,44 70,58 100,76|3|.35|",
  "Trzydniowiański Wierch": "0,72 26,58 48,46 62,48 80,58 100,72|2|.05|",
  Grześ: "0,72 24,58 48,46 64,50 84,60 100,72|2|0|krzyz",
  "Gęsia Szyja": "0,76 24,62 40,50 48,42 55,38 62,46 78,60 100,74|4|.25|skalki,las",
  "Wielki Kopieniec": "0,82 26,68 38,50 48,44 58,45 66,54 76,68 100,80|3|.1|las",
  Nosal: "0,80 22,66 36,52 48,42 56,43 60,62 66,72 100,80|3|.35|las"
};
/* pora roku wejścia → niebo u góry i na dole, jasny i ciemny stok, las */
const KSP = {
  lato: ["#5fa8d8", "#e4f1f3", "#9cc46a", "#3f7f4a", "#24603f"],
  wiosna: ["#7fb9de", "#eef5ea", "#b4d47c", "#5b9a52", "#2f7347"],
  pozne: ["#5d95c9", "#f3e6c4", "#cdb765", "#8a7a35", "#4a6034"],
  jesien: ["#6f93c0", "#f7dcb6", "#dba24b", "#a8602c", "#7a4a26"],
  zima: ["#7fa3cf", "#e9f1fa", "#f7fafd", "#a9bed6", "#4c6b78"],
  brak: ["#efeadf", "#efeadf", "#dcd5c7", "#c6bcaa", "#cfc7b8"]
};
const ksPora = d => {
  const m = +String(d || "").slice(5, 7);
  return !m ? "lato" : m < 4 || m > 11 ? "zima" : m < 6 ? "wiosna" : m < 8 ? "lato" : m < 9 ? "pozne" : "jesien";
};
/* znak na szczycie (x, y = wierzchołek): krzyż, wieża, obserwatorium… */
const ksZnak = (k, x, y) => {
  const D = "#33271b",
    s = `stroke="${D}" stroke-width=".9"`,
    o = (d, f, r = s) => `<path d="${d}" fill="${f}" ${r}/>`,
    l = (d, w = 1.6, c = D) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  return (
    {
      krzyz: () => l(`M${x} ${y + 1}v-17M${x - 5} ${y - 11}h10`, 2),
      krzyz2: () => l(`M${x} ${y + 1}v-14M${x - 4} ${y - 10}h8M${x - 3} ${y - 6}h6`, 1.8),
      spodki: () =>
        o(`M${x - 2} ${y}v-4h13v4z`, "#f4f1ea", "") +
        [
          [0, 5, 7, 2.6],
          [8, 8.5, 6, 2.3],
          [3, 11.6, 4.6, 1.9]
        ]
          .map(([a, b, c, d]) => `<ellipse cx="${x + a}" cy="${y - b}" rx="${c}" ry="${d}" fill="#f4f1ea" ${s}/>`)
          .join(""),
      wieza: () => o(`M${x - 4} ${y + 2}l1.500-20h5l1.500 20z`, "#eadfca") + l(`M${x - 5} ${y - 13}h11M${x - 4} ${y - 18}h9`, 1.7),
      drewno: () =>
        l(`M${x - 5} ${y + 2}l3-19M${x + 5} ${y + 2}l-3-19M${x - 4} ${y - 4}l7-7M${x + 4} ${y - 4}l-7-7`, 1.3) + o(`M${x - 5} ${y - 17}h10l-5-6z`, "#8a5a33"),
      kamienna: () => o(`M${x - 4} ${y + 1}l1.200-23h5.600l1.200 23z`, "#f4f1ea") + o(`M${x - 4} ${y - 22}h8l-1-4h-6z`, "#c9c0af"),
      maszt: () =>
        l(`M${x} ${y + 1}v-28`) +
        l(`M${x} ${y - 12}v-5M${x} ${y - 21}v-5`, 2.4, "#c23b22") +
        o(`M${x + 5} ${y + 3}v-7h12v7z`, "#eadfca") +
        o(`M${x + 3.5} ${y - 4}l7.500-5 7.500 5z`, "#7a4a2b"),
      maszt2: () => l(`M${x + 11} ${y + 3}v-24`) + l(`M${x + 11} ${y - 10}v-5`, 2.4, "#c23b22"),
      obelisk: () => o(`M${x - 2.5} ${y + 1}v-12h5v12z`, "#e8e0cf") + o(`M${x - 2.5} ${y - 11}l2.500-5 2.500 5z`, D),
      slupek: () => o(`M${x - 1.5} ${y + 1}v-9h3v9z`, "#f4f1ea") + l(`M${x - 1.5} ${y - 6}h3`, 2, "#c23b22"),
      kopula: () => o(`M${x - 6} ${y + 2}v-7h12v7z`, "#f4f1ea") + o(`M${x - 5} ${y - 5}a5 5 0 0 1 10 0z`, "#b9c4cc"),
      kosciol: () =>
        o(`M${x - 8} ${y + 4}v-9h9v8z`, "#f4f1ea") +
        o(`M${x - 9} ${y - 5}l5.500-6 5.500 6z`, "#b3502f") +
        l(`M${x + 10} ${y + 6}v-27`) +
        l(`M${x + 10} ${y - 15}v-4M${x + 10} ${y - 9}v-3`, 2.6, "#c23b22"),
      kolejka: () => o(`M${x - 5} ${y + 2}v-8h6v-4h7v12z`, "#f4f1ea") + l(`M${x - 5} ${y - 4}L0 ${y + 22}`, 0.9) + o(`M${x - 28} ${y + 6}h7v5h-7z`, "#c23b22"),
      wyciag: () => l(`M${x - 5} ${y + 6}L0 ${y + 34}`, 0.9) + [16, 32].map(a => o(`M${x - 6 - a} ${y + 8 + a * 0.55}h4v5h-4z`, "#eadfca")).join(""),
      skalki: () => [-13, -5, 5].map((a, i) => o(`M${x + a - 3} ${y + 5}l1-${8 + i * 2} 4-1 3 ${9 + i * 2}z`, i % 2 ? "#a89d8c" : "#c4b9a6")).join("")
    }[k] || (() => "")
  )();
};
let ksN = 0;
/* medalion szczytu; on = zdobyty (kolor), d = data wejścia, bez on blady zarys */
function ksMed(n, on, d) {
  const [P0, k0, sk0, z0] = (KSZ[n] || KSZ.Bystra).split("|"),
    P = P0.split(" ").map(p => p.split(",").map(Number)),
    k = +k0,
    sk = +sk0,
    Z = z0.split(",").filter(Boolean),
    has = x => Z.includes(x),
    pora = on ? ksPora(d) : "brak",
    [a, b, l, m, f] = KSP[pora],
    u = "ks" + ++ksN,
    T = P[k],
    top = Math.min(...P.map(p => p[1])),
    line = Q => Q.map(p => p.join(" ")).join("L"),
    /* przełęcz: cień ma prawa strona zagłębienia, szczyt: wszystko za wierzchołkiem */
    sh = [...P.slice(k), [100, 100], [T[0] + 5, 100], [T[0] + 11, 80], [T[0] + 3, (T[1] + 82) / 2]],
    snow = pora === "zima",
    red = has("czerw") && on && pora !== "zima" && pora !== "wiosna",
    grad = (i, r1, r2, g) => {
      const s = [];
      if (sk && on) s.push([0, snow ? (i ? "#b9cadd" : "#ffffff") : r1], [sk * 0.62, snow ? (i ? "#8796a8" : "#d3dbe4") : r2]);
      s.push([Math.min(0.95, sk + 0.12), g], [1, g]);
      return `<linearGradient id="${u}${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="86">${s.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
    },
    wap = has("wapien"),
    lite = red ? "#c98a52" : l,
    dark = red ? "#8f4f33" : m;
  let extra = "",
    z = 1;
  const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (const c of n) z = (z * 31 + c.charCodeAt(0)) % 2147483647;
  if (has("stol")) {
    const c1 = on ? "#cfb184" : "#dcd5c7",
      c2 = on ? "#8d6f4c" : "#c6bcaa";
    extra += `<path d="M20 68L24 50 27 46 72 44 76 49 80 66z" fill="${c1}"/><path d="M${[31, 37, 43, 49, 55, 61, 67].map((x, i) => `${x} ${46 - (i % 3)}v${17 + (i % 4)}`).join("M")}" fill="none" stroke="${c2}" stroke-width="1.500"/>`;
  }
  if (on && has("snieg"))
    extra += `<path d="M${T[0] - 9} ${T[1] + 22}l-3 8-1 9 4-7 2-9zM${T[0] + 6} ${T[1] + 20}l1 9 4 8-1-10z" fill="#fff" fill-opacity=".8"/>`;
  if (has("las"))
    for (let i = 0; i < 12; i++) {
      const x = 5 + i * 8 + rnd() * 4,
        j = P.findIndex(p => p[0] > x),
        [p, q] = [P[j - 1] || P[0], P[j] || P[P.length - 1]],
        y = p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0] || 1) + 6 + rnd() * 16;
      if (y < 86) extra += `<path d="M${(x - 2.8).toFixed(1)} ${y.toFixed(1)}l2.800-7.500 2.800 7.500z" fill="${f}" fill-opacity=".8"/>`;
    }
  let wood = "";
  if (has("rownina"))
    wood = `<path d="M0 82Q50 76 100 83V100H0z" fill="${on ? "#c9a24c" : f}"/><path d="M0 89Q50 84 100 90V100H0z" fill="${on ? "#a9b457" : m}"/>`;
  else if (!has("laka")) {
    const y = has("las") ? 81 : 85;
    let x = 0;
    wood = `M0 100V${y}`;
    while (x < 100) {
      const w = 2.2 + rnd() * 1.6;
      wood += `L${(x + w / 2).toFixed(1)} ${(y - 3.5 - rnd() * 5.5).toFixed(1)}L${(x + w).toFixed(1)} ${y}`;
      x += w;
    }
    wood = `<path d="${wood}V100z" fill="${f}"/>`;
  }
  return `<svg class="ksm${on ? " on" : ""}" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${u}k"><circle cx="50" cy="50" r="46"/></clipPath>${grad(0, wap ? "#fbf7ec" : "#ddd7cc", wap ? "#d5ccb8" : "#a79d8c", lite)}${grad(1, wap ? "#c8beaa" : "#8f867b", wap ? "#a3987f" : "#6f675c", dark)}<linearGradient id="${u}s" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><g clip-path="url(#${u}k)"><path d="M0 0h100v100H0z" fill="url(#${u}s)"/>${on ? `<path d="M0 64Q20 52 40 62T76 58T100 62V100H0z" fill="#8fb6bd" fill-opacity=".6"/>` : ""}<path d="M${line(P)}L100 100L0 100z" fill="url(#${u}0)"/><path d="M${line(sh)}z" fill="url(#${u}1)"/>${extra}${on ? Z.map(x => ksZnak(x, T[0], T[1])).join("") : ""}${wood}</g><circle class="ksr" cx="50" cy="50" r="48.400"/></svg>`;
}
