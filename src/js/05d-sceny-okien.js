/* === rysunki w wyjazdach: ekipa (gondole zimą, grań latem), wschód słońca przed wyjazdem, puste Plany, pasek po usunięciu (docs/ui.md, „Rysunki w wyjazdach”) === */
const scAv = (u, x, y, r, wait) =>
  `<g${wait ? "" : ' stroke="#14223f" stroke-width="1.5"'}><circle cx="${x}" cy="${y}" r="${r}" fill="${wait ? "rgba(20,34,63,.45)" : u[0] === "+" ? "#ffffff" : pc(u)}"${wait ? ' stroke="#ffffff" stroke-width="1.8" stroke-dasharray="4 3"' : ""}/></g><text x="${x}" y="${y + r * 0.36}" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="700" font-size="${u[0] === "+" ? r * 0.85 : r}" fill="${wait ? "#ffffff" : "#14223f"}">${esc(u[0] === "+" ? u : u.charAt(0).toUpperCase())}</text>`;
/* ppl = [właściciel, …uczestnicy], pend = zaproszeni bez odpowiedzi (przerywane kółko) */
function ekipaSvg(ppl, pend, m) {
  const all = [...ppl.map(u => [u, 0]), ...pend.map(u => [u, 1])],
    max = m === "w" ? 9 : 7,
    L = all.length > max ? [...all.slice(0, max - 1), ["+" + (all.length - max + 1), 0]] : all;
  let g = "";
  if (m === "w") {
    const n = Math.ceil(L.length / 3),
      y = x => 118 - x * 0.2;
    g += `<path d="M-200 ${y(-200)}L566 ${y(566)}" stroke="#14223f" stroke-width="2.5"/>`;
    for (let i = 0; i < n; i++) {
      const cx = n === 1 ? 183 : n === 2 ? 110 + i * 146 : 62 + i * 121,
        t = y(cx),
        P = L.slice(i * 3, i * 3 + 3);
      g += `<path d="M${cx} ${t}v16" stroke="#14223f" stroke-width="3"/><rect x="${cx - 46}" y="${t + 15}" width="92" height="64" rx="15" fill="#c23a3a"/><path d="M${cx - 46} ${t + 62}h92v2a15 15 0 0 1-15 15h-62a15 15 0 0 1-15-15z" fill="#96292e"/><rect x="${cx - 39}" y="${t + 22}" width="78" height="36" rx="9" fill="#14223f"/>${P.map(([u, w], k) => scAv(u, cx + (k - (P.length - 1) / 2) * 24, t + 40, 12, w)).join("")}`;
    }
  } else {
    const R = [
        [306, 74],
        [258, 112],
        [212, 128],
        [172, 154],
        [122, 164],
        [76, 184],
        [30, 194]
      ],
      at = k => {
        const i = Math.min(5, Math.floor(k)),
          f = k - i;
        return [R[i][0] + (R[i + 1][0] - R[i][0]) * f, R[i][1] + (R[i + 1][1] - R[i][1]) * f];
      },
      st = L.length > 1 ? Math.min(1.35, 6 / (L.length - 1)) : 0;
    g += `<path d="M-200 232L-60 212L30 206L76 196L122 176L172 166L212 140L258 124L306 86L334 112L372 128L470 176L566 206V300H-200z" fill="#3a6a48"/><path d="M306 86L334 112L372 128L470 176L566 206V300H270L290 170z" fill="#2c5539"/><path d="${R.map((p, i) => (i ? "L" : "M") + p[0] + " " + (p[1] + 12)).join("")}" fill="none" stroke="#ffe2b8" stroke-width="2.5" stroke-dasharray="1 7" stroke-linecap="round"/><path d="M306 86V34" stroke="#2a1408" stroke-width="2.5"/><path d="M306 34l24 7-24 8z" fill="#c23a3a"/>`;
    g += L.map(([u, w], i) => scAv(u, ...at(i * st), 14, w)).join("");
  }
  return `<svg class="eks" viewBox="0 0 366 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${g}</svg>`;
}
/* okno Uczestników: scena z ekipą zamiast zwykłej okładki */
function ovEkipa(t, ppl, pend) {
  const m = t.mode === "w" ? "w" : "s";
  ovCover(t);
  const b = document.querySelector("#acctov>.card>.okb");
  if (!b) return;
  b.classList.add("ekb");
  b.classList.toggle("dk", m === "s");
  b.style.setProperty("--ov", NIEBO[m].z.sky[0]);
  b.querySelector(".tpca").innerHTML = okSvg(m === "w" ? "zermatt" : "bieszczady", { m, p: "z", W: 366, H: 220, seed: 7 }) + ekipaSvg(ppl, pend, m);
}

/* ostatni tydzień przed wyjazdem: słońce co dzień wyżej. null = za wcześnie, po wyjeździe albo okładka wybrana ręcznie */
function wschodDni(t) {
  const c = TCOV[t.id] || {};
  if (c.o || c.p || !t.from || tripWhen(t).s === "past") return null;
  const d = new Date(),
    n = Math.round((new Date(t.from + "T00:00:00") - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return n >= 0 && n <= 7 ? n : null;
}
const WSCH = {
  s: {
    top: ["#ffcf8f", "#f9b877", "#f4a265", "#ee935c", "#754468", "#573c68", "#3e3560", "#2c2c55"],
    low: ["#fff0c9", "#ffe3b0", "#ffd49a", "#ffc385", "#f0936a", "#c97670", "#96627a", "#6a5278"],
    far: "#b8604a",
    mid: "#8a4038",
    near: "#4d2a28"
  },
  w: {
    top: ["#fbd6b4", "#f8c4a6", "#f2b09c", "#e89e94", "#54528c", "#3b437c", "#28356a", "#1b2858"],
    low: ["#fff2de", "#ffe8d2", "#ffdcc6", "#ffcdb8", "#e6a3a2", "#b98ba6", "#8a7aa6", "#62659a"],
    far: "#a9b4dc",
    mid: "#7488c0",
    near: "#33508a"
  }
};
function wschodSvg(n, m, W) {
  const C = WSCH[m],
    y = [62, 84, 106, 124, 140, 154, 166, 176][n],
    x = W * 0.7,
    id = "ws" + ++grN,
    k = W / 390;
  const p = a => a.map(([px, py], i) => (i ? "L" : "M") + Math.round(px * k) + " " + py).join("") + `L${W} 220H0z`;
  return `<svg class="gran" viewBox="0 0 ${W} 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.top[n]}"/><stop offset=".85" stop-color="${C.low[n]}"/></linearGradient></defs><rect width="${W}" height="220" fill="url(#${id})"/><circle cx="${x}" cy="${y}" r="50" fill="#fff3cf" opacity=".28"/><circle cx="${x}" cy="${y}" r="32" fill="#fff3cf"/><path d="${p(
    [
      [0, 158],
      [46, 128],
      [84, 146],
      [140, 108],
      [176, 134],
      [222, 104],
      [262, 138],
      [310, 122],
      [352, 144],
      [390, 126]
    ]
  )}" fill="${C.far}"/><path d="${p([
    [0, 178],
    [58, 152],
    [112, 176],
    [168, 144],
    [214, 172],
    [276, 154],
    [330, 178],
    [390, 158]
  ])}" fill="${C.mid}"/><path d="${p([
    [0, 196],
    [90, 186],
    [180, 202],
    [280, 188],
    [390, 200]
  ])}" fill="${C.near}"/></svg>`;
}

/* Plany bez wyjazdów: puste krzesełko (zima) albo rozstawiony namiot (lato) */
function pusteHtml() {
  const w = MODE === "w",
    fg = w
      ? `<path d="M-200 138L590 2" stroke="#14223f" stroke-width="3.5"/><path d="M195 70v46M128 206v-90h134v90" fill="none" stroke="#14223f" stroke-width="6" stroke-linejoin="round"/><rect x="125" y="148" width="140" height="37" rx="8" fill="#c23a3a"/><rect x="118" y="190" width="154" height="16" rx="8" fill="#96292e"/><path d="M128 185h134" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>`
      : `<ellipse cx="195" cy="232" rx="120" ry="9" fill="#1f5228"/><path d="M195 96L302 230H88z" fill="#d9632f"/><path d="M195 96L302 230H228z" fill="#b04a20"/><path d="M195 118L233 230H163z" fill="#3a1a10"/><path d="M195 118L163 230H147z" fill="#ffb27a"/><path d="M195 96V84M88 230l-13 6M302 230l13 6" stroke="#3a1a10" stroke-width="3" stroke-linecap="round"/>`;
  return `<div class="plpus${w ? "" : " dk"}">${okSvg(w ? "zermatt" : "laki", { m: MODE, p: w ? "z" : "d", W: 390, H: 220, seed: 7, bezSwiatel: true })}<svg class="plpf" viewBox="0 0 390 250" aria-hidden="true">${fg}</svg><h2>${tr(w ? "To krzesełko czeka na Ciebie" : "Namiot stoi, brakuje tylko planu")}</h2><button type="button" class="btn" id="tnew">${tr("Zaplanuj wyjazd")}</button></div>`;
}

/* usunięcie wyjazdu bez pytania: 8 s na „Cofnij”; wspólny znika z serwera dopiero potem (albo gdy aplikacja idzie w tło) */
const TDEL = new Map(); // id wspólnego wyjazdu, który czeka na usunięcie
let tdelNow = null;
function tripDelete(t) {
  if (tdelNow) tdelNow();
  const own = !t.shared || t.owner === store.uid,
    i = TRIPS.indexOf(t),
    act = actGet();
  if (t.shared) TDEL.set(t.id, 1);
  else TRIPS = TRIPS.filter(x => x !== t);
  tripOpen = null;
  tripSave();
  renderTrips();
  updateFab();
  const m = t.mode === "w" ? "w" : "s",
    b = document.createElement("div");
  $("tdelbar") && $("tdelbar").remove();
  b.id = "tdelbar";
  b.setAttribute("role", "status");
  b.innerHTML = `<span class="tdp">${okSvg(m === "w" ? "wioska" : "tatry", { m, p: "n", W: 390, H: 220, seed: 7 })}</span><span class="tdt">${tr(own ? "Wyjazd usunięty" : "Opuszczono wyjazd")}</span><button type="button">${tr("Cofnij")}</button><i></i>`;
  document.body.append(b);
  swipeAway(b, () => done()); // zsunięcie w dół = „nie cofam”
  const hide = () => {
      document.removeEventListener("visibilitychange", bg);
      clearTimeout(tm);
      tdelNow = null;
      b.remove();
    },
    done = async () => {
      hide();
      if (!t.shared) return;
      try {
        const q = store.sb.from("shared_trips"),
          r = await (own ? q.delete().eq("id", t.id) : store.sb.rpc("leave_trip", { tid: t.id }));
        if (r && r.error) throw r.error;
        SHT = SHT.filter(x => x.id !== t.id);
      } catch (e) {
        toast(tr("Nie udało się:") + " " + String((e && e.message) || e).slice(0, 70));
      }
      TDEL.delete(t.id);
      if ($("v-wyjazdy").classList.contains("on") && !tripOpen) renderTrips();
    },
    bg = () => document.visibilityState === "hidden" && done(),
    tm = setTimeout(done, 8000);
  tdelNow = done;
  document.addEventListener("visibilitychange", bg);
  b.querySelector("button").onclick = () => {
    hide();
    TDEL.delete(t.id);
    if (!t.shared) TRIPS.splice(i < 0 ? 0 : i, 0, t);
    if (act === t.id) actSet(act);
    tripSave();
    renderTrips();
    updateFab();
  };
}

/* pasek „Odznaczono · Cofnij” na 8 s (wygląd #tdelbar); zsunięcie w dół zamyka od razu */
function undoBar(msg, fn) {
  $("udbar") && $("udbar").remove();
  clearTimeout(undoBar._t);
  const b = document.createElement("div");
  b.id = "udbar";
  b.setAttribute("role", "status");
  b.innerHTML = `<span class="tdt">${tr(msg)}</span><button type="button">${tr("Cofnij")}</button><i></i>`;
  document.body.append(b);
  swipeAway(b, () => b.remove());
  undoBar._t = setTimeout(() => b.remove(), 8000);
  b.querySelector("button").onclick = () => {
    b.remove();
    fn();
  };
}
