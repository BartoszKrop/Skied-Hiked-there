/* ===== kto idzie po mapie w „Przejdź trasę” (14m-spacer): rysunki, wybór i zapamiętanie =====
   Rysunek ma pole 48 × 48, patrzy w prawo i stoi stopami na wysokości 44. Biały brzeg to ten sam rysunek pod spodem, pogrubiony (klasa .o).
   Nogi: .n1/.n2 u ludzika, .q1/.q2 u zwierząt; środek obrotu podaje „o(x, y)” */
const WKF_K = "skibeen.wkf",
  WKF_O = (x, y) => `style="transform-origin:${x}px ${y}px"`,
  /* człowiek z profilu: kurtka, rękaw, plecak i to, co na głowie */
  wkfLudz = (kurtka, rekaw, plecak, glowa) =>
    `<path class="n2" ${WKF_O(23, 28)} d="M23 28l-1 8-3.500 7h4" fill="none" stroke="#3b3a4a" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/>
<path class="n1" ${WKF_O(23, 28)} d="M23 28l2.500 7.500-.5 7.500h4" fill="none" stroke="#2a2935" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="11.500" y="13.500" width="9" height="14.500" rx="3.500" fill="${plecak}"/><path d="M12.500 12h6.500" stroke="#f0b43c" stroke-width="3.600" stroke-linecap="round"/>
<path d="M19 16.500q0-3 3.500-3h2q3.500 0 3.500 3.500v9.500q0 2.500-2.500 2.500h-4q-2.500 0-2.500-2.500z" fill="${kurtka}"/>
<path d="M34.500 22.500 36 43" stroke="#4a4a55" stroke-width="1.800" stroke-linecap="round"/><path d="M24 17.500l3.500 5.500 7 0" fill="none" stroke="${rekaw}" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="24.500" cy="8.500" r="4.700" fill="#f3c69c"/>${glowa}`,
  /* cztery nogi: para dalsza i bliższa na zmianę */
  wkfNogi = (L, y, c, far, w) =>
    L.map(
      ([x, q, f]) => `<path class="${q}" ${WKF_O(x, y)} d="M${x} ${y}V43" fill="none" stroke="${f ? far : c}" stroke-width="${w}" stroke-linecap="round"/>`
    ),
  WKF = {
    ludzik: ["Wędrowiec", wkfLudz("#d9482b", "#b83820", "#1f7a5c", `<path d="M18.500 7.500q.5-5.500 6-5.500 5 0 5.500 5l2.500.8q.3 1-1 1z" fill="#24507f"/>`)],
    turystka: [
      "Turystka",
      wkfLudz(
        "#7a4fb5",
        "#5f3a93",
        "#e07a1f",
        `<path d="M19.500 9.500q-1-7.500 5.500-7.500 5.500 0 5 5.500-4-3-6 0-1 5-3.500 6-4 1.500-5.500-1 4 0 4.500-3z" fill="#6b3a1c"/>`
      )
    ],
    dziecko: [
      "Dziecko",
      `<g transform="translate(6 11) scale(.75)">${wkfLudz("#2b86c5", "#1f679a", "#d9482b", `<path d="M19 6q1-5 5.500-5T30 6z" fill="#f0b43c"/><circle cx="24.500" cy="1.500" r="2" fill="#d9482b"/>`)}</g>`
    ],
    narciarz: [
      "Narciarz",
      `<path d="M8 43.500h31q3 0 4-3" fill="none" stroke="#24507f" stroke-width="2.600" stroke-linecap="round"/>${wkfLudz("#e23d28", "#b92c1a", "#2a2935", `<path d="M19 8.500q0-7 6-7t5.500 7z" fill="#f0b43c"/><path d="M24 8.500h7" stroke="#24507f" stroke-width="2.600" stroke-linecap="round"/>`)}`
    ],
    kozica: [
      "Kozica",
      `${wkfNogi(
        [
          [16, "q2", 1],
          [31, "q1", 1]
        ],
        29,
        "#3a2618",
        "#4b3324",
        3
      ).join("")}
<path d="M9.500 24q0-7 7.500-7h11l5-7 5 3-4 9.500q-1 7.500-6 7.500H15q-5.500 0-5.500-6z" fill="#8f5f38"/><path d="M10.500 19.500l-3-2.500" stroke="#3a2618" stroke-width="2.600" stroke-linecap="round"/>
${wkfNogi(
  [
    [13.5, "q1", 0],
    [28.5, "q2", 0]
  ],
  29,
  "#3a2618",
  "#4b3324",
  3
).join("")}
<path d="M31.500 11.500q1-4.500 5-4.500 3 0 4.500 3l3 4q.4 2-1.800 2.200l-5.700.3q-4 0-5-5z" fill="#e9cfa8"/><path d="M34.500 10.500l8 4" stroke="#3a2618" stroke-width="2.200" stroke-linecap="round"/>
<path d="M36.500 7.500q0-5-3.500-5.500M39 8q1-5.500-2.500-6.500" fill="none" stroke="#21150d" stroke-width="1.700" stroke-linecap="round"/>`
    ],
    owca: [
      "Owca",
      `${wkfNogi(
        [
          [17, "q2", 1],
          [30, "q1", 1]
        ],
        32,
        "#3b332e",
        "#574c45",
        3.4
      ).join("")}
<path d="M11 20q1-5 6-4.500 2-4 6.500-2.500 4-2.500 7 1 5 0 5 5 3 4-.5 7.500-1 5-6 4.500-3 3-6.500 1-4 2-7-1-5 0-5.500-4.500-3-3 1-6.500z" fill="#f4ecdc"/><path d="M17 21q2-2.500 4.500 0M24 25q2-2.500 4.500 0M16 27.500q2-2 4 0" fill="none" stroke="#cbbda4" stroke-width="1.500" stroke-linecap="round"/>
${wkfNogi(
  [
    [14.5, "q1", 0],
    [27.5, "q2", 0]
  ],
  32,
  "#3b332e",
  "#574c45",
  3.4
).join("")}
<path d="M33 13.500q4-2.500 7 .5 3.500 3.500 2.500 7-1.500 3-5 2-5-1.500-5.500-6z" fill="#3b332e"/><path d="M33.500 16l-4 2" stroke="#3b332e" stroke-width="3" stroke-linecap="round"/><path d="M31.500 13.500q2-4 6-2" fill="none" stroke="#f4ecdc" stroke-width="4" stroke-linecap="round"/><circle cx="38.500" cy="17" r="1.200" fill="#fff"/>`
    ],
    pies: [
      "Pies",
      `${wkfNogi(
        [
          [16, "q2", 1],
          [29, "q1", 1]
        ],
        31,
        "#c9813a",
        "#a5662a",
        4
      ).join("")}
<path d="M12 23q-6-1-6-8" fill="none" stroke="#c9813a" stroke-width="4" stroke-linecap="round"/><path d="M10 25q0-5.500 6-5.500h12l4-4 5 4-3.500 7.500q-1 6-6.500 6H15.500Q10 33 10 27.500z" fill="#d68f47"/>
<path d="M29.500 26q.5 6.500-5 7h3q5 0 6-6z" fill="#f7e6cc"/>
${wkfNogi(
  [
    [13.5, "q1", 0],
    [27, "q2", 0]
  ],
  31,
  "#d68f47",
  "#a5662a",
  4
).join("")}
<path d="M29 12q1-4.500 6-4.500 4 0 5.500 3.500l4 2.500q1 3-2 4l-5.500 1q-6 1-8-6.500z" fill="#d68f47"/><path d="M37 17.500l6.500-1.500q.8-1.500 0-2.500l-4-1z" fill="#f7e6cc"/><circle cx="44" cy="13.500" r="1.500" fill="#2a1b10"/><circle cx="37.800" cy="11.800" r="1.200" fill="#2a1b10"/>
<path d="M30.500 9.500q-3.500 2-2 8.500 3.500 0 5-5z" fill="#8d5320"/><path d="M29 19.500l7.500 3" stroke="#d9322b" stroke-width="3.400" stroke-linecap="round"/>`
    ],
    mis: [
      "Niedźwiedź",
      `${wkfNogi(
        [
          [16.5, "q2", 1],
          [30, "q1", 1]
        ],
        30,
        "#5d3d26",
        "#472d1b",
        6
      ).join("")}
<path d="M7.500 25q0-11 11-11 4 0 7 1.500 3-3.500 8-2.500l3 6q0 6-3 9.500-2 5-8 5H16q-8.500 0-8.500-8.500z" fill="#6f4a2f"/>
${wkfNogi(
  [
    [13, "q1", 0],
    [27, "q2", 0]
  ],
  30,
  "#6f4a2f",
  "#472d1b",
  6.4
).join("")}
<circle cx="31.500" cy="9.500" r="3" fill="#5d3d26"/><path d="M29 16q0-7 7-7 5 0 6.500 4.500l2.500 2q1 4-3 5l-5 .8q-8 .7-8-5.300z" fill="#6f4a2f"/><path d="M39.500 14.500l5 1q1 3.500-2.500 4.300-3.500.2-3.500-2.500z" fill="#d9b48a"/><circle cx="44.300" cy="16" r="1.500" fill="#21150d"/><circle cx="38" cy="13" r="1.200" fill="#21150d"/>`
    ],
    lis: [
      "Lis",
      `${wkfNogi(
        [
          [18, "q2", 1],
          [30, "q1", 1]
        ],
        32,
        "#3a2618",
        "#4b3324",
        3.2
      ).join("")}
<path d="M14 26q-6 3-11-2 0-8 8-7 3 1 6 4z" fill="#e2701f"/><path d="M3 24q0-4 3.500-5.500l1.500 8q-3 0-5-2.500z" fill="#fbf1e2"/><path d="M13 25q0-5 6-5h10l4-5 5 5-4 7q-2 6-7 6H18q-5 0-5-8z" fill="#e2701f"/>
${wkfNogi(
  [
    [15.5, "q1", 0],
    [27.5, "q2", 0]
  ],
  32,
  "#3a2618",
  "#4b3324",
  3.2
).join("")}
<path d="M30 17q0-6 7-6 4 0 6 4l4 4q-1 2.500-4 2.500l-7 .5q-6 0-6-5z" fill="#e2701f"/><path d="M36 20.500l8-1.500 3 0q-1 2.500-4 2.500l-5 .5z" fill="#fbf1e2"/><path d="M31.500 14l0-9 6 6.500zM38 11.500l4-6.5 1 9z" fill="#e2701f"/><circle cx="46.300" cy="19" r="1.500" fill="#21150d"/><circle cx="39" cy="16" r="1.200" fill="#21150d"/>`
    ],
    swistak: [
      "Świstak",
      `${wkfNogi(
        [
          [18, "q2", 1],
          [30, "q1", 1]
        ],
        37,
        "#5d3d26",
        "#472d1b",
        4.6
      ).join("")}
<path d="M11 33q-5 1-7-4" fill="none" stroke="#7d5533" stroke-width="5" stroke-linecap="round"/><path d="M9.500 33q0-12 12-12 5 0 8 2l4 6q0 10-9 10H18q-8.500 0-8.500-6z" fill="#a3764a"/>
${wkfNogi(
  [
    [15, "q1", 0],
    [27, "q2", 0]
  ],
  37,
  "#6f4a2f",
  "#472d1b",
  4.8
).join("")}
<circle cx="31" cy="18" r="2.800" fill="#6f4a2f"/><path d="M27 25q0-8 8-8 6 0 8 5t-3 8q-6 3-10 0z" fill="#a3764a"/><path d="M36 26q2-4 7-3 1.500 4-2.500 6-3 1-4.500-3z" fill="#e9cfa8"/><circle cx="43.200" cy="23.500" r="1.500" fill="#21150d"/><circle cx="37" cy="22" r="1.300" fill="#21150d"/>`
    ],
    jelen: [
      "Jeleń",
      `${wkfNogi(
        [
          [17, "q2", 1],
          [30, "q1", 1]
        ],
        28,
        "#4a2f1d",
        "#5d3d26",
        2.8
      ).join("")}
<path d="M11 24q0-6 7-6h11l4-7 5 2-3 11q-1 7-7 7H17q-6 0-6-7z" fill="#a8693a"/><path d="M12 20l-3-2" stroke="#f4ecdc" stroke-width="3.400" stroke-linecap="round"/>
${wkfNogi(
  [
    [14.5, "q1", 0],
    [27.5, "q2", 0]
  ],
  28,
  "#4a2f1d",
  "#5d3d26",
  2.8
).join("")}
<path d="M32 12q0-4.500 5-4.500 3 0 5 3l4 4q0 2.500-3 2.500l-6-.5q-5-.5-5-4.500z" fill="#a8693a"/><path d="M36 8l-3-7M34.500 4.500l-4-1M38 7.500q0-5 5-6.500M40.500 3.500l4 2" fill="none" stroke="#6b4a2a" stroke-width="1.800" stroke-linecap="round"/><circle cx="45.500" cy="15" r="1.400" fill="#21150d"/><circle cx="39.500" cy="11.500" r="1.200" fill="#21150d"/>`
    ],
    kropka: ["Kropka", `<circle cx="24" cy="24" r="9.500" fill="#e23d28"/>`]
  };
/* wybrana postać; pierwsza na liście jest domyślna */
const wkfId = () => {
  try {
    const k = localStorage.getItem(WKF_K);
    return WKF[k] ? k : "ludzik";
  } catch (e) {
    return "ludzik";
  }
};
const wkfSvg = id =>
  `<svg class="wkf" viewBox="0 0 48 48" aria-hidden="true">${id === "kropka" ? "" : `<ellipse cx="24" cy="44.500" rx="13" ry="2.500" fill="rgba(20,12,4,.28)"/>`}<g class="o" stroke-width="3">${WKF[id][1].replace(/stroke-width="([\d.]+)"/g, (m, v) => `stroke-width="${+v + 3}"`)}</g><g>${WKF[id][1]}</g></svg>`;
/* przycisk wyboru w panelu filmu i rząd postaci pod nagłówkiem; set(id) = podmień na mapie */
function wkfBind(pane, set, zima) {
  const b = pane.querySelector(".wkfb"),
    row = pane.querySelector(".wkfr"),
    draw = () => {
      const id = zima ? WKZ.id() : wkfId(),
        rys = k => (zima ? WKZ.svg(k, "zjazd", { lean: 0.5, cr: 0.35 }) : wkfSvg(k));
      b.innerHTML = rys(id);
      row.innerHTML = Object.keys(zima ? WKZ.N : WKF)
        .map(k => `<button type="button" data-f="${k}" aria-label="${tr(zima ? WKZ.N[k] : WKF[k][0])}" aria-pressed="${k === id}">${rys(k)}</button>`)
        .join("");
    };
  b.onclick = () => {
    row.hidden = !row.hidden;
    b.setAttribute("aria-expanded", String(!row.hidden));
  };
  row.onclick = e => {
    const q = e.target.closest("[data-f]");
    if (!q) return;
    try {
      localStorage.setItem(zima ? WKZ.KEY : WKF_K, q.dataset.f);
    } catch (e) {}
    draw();
    set(q.dataset.f);
  };
  draw();
}
