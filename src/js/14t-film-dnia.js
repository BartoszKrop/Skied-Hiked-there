/* ===== „Film z dnia” (narty i wędrówka, 9:16): rysowany na płótnie z gotowego zdjęcia gór (skdShot3 albo skdFlat) i od razu nagrywany w telefonie.
   Pierwszy przejazd trasą w całości, powtórki w przyspieszeniu z „×4”, wyciągi migiem; całość najwyżej 30 s (docs/nagrywanie.md) ===== */
/* scenariusz: [{k, i zjazd, n który raz tą trasą, a, b w sekundach}] */
function skfPlan(o) {
  const S = [],
    seen = new Map(),
    add = (k, d, x) => S.push({ k, d, ...x });
  add("in", 1.3);
  o.Q.forEach(q => {
    if (q.b) return add("br", 0.6, { q });
    q.I.forEach((i, j) => {
      const L = o.shot.at[2 * i];
      if (L.length < 2) return;
      const key = o.r.runs[i].k[0] || "i" + i,
        again = seen.has(key);
      seen.set(key, 1);
      if (o.shot.at[2 * i + 1].length && !j) add("up", 0.22, { i });
      add("go", again ? 0.3 : 0.8 + Math.min(o.lato ? 3 : 0.7, o.r.runs[i].m / (o.lato ? 1400 : 4000)), { i, n: j + 1, again });
    });
  });
  const run = S.filter(s => s.k !== "in").reduce((a, s) => a + s.d, 0),
    k = Math.min(1, 26 / (run || 1));
  add("out", 2.7);
  let t = 0;
  S.forEach(s => {
    s.a = t;
    t += s.k === "in" || s.k === "out" ? s.d : s.d * k;
    s.b = t;
  });
  return { S, T: t };
}
/* punkt w ułamku drogi po linii */
function skfAt(L, f) {
  if (!L.D) {
    L.D = [0];
    for (let i = 1; i < L.length; i++) L.D.push(L.D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  }
  const D = L.D,
    x = D[D.length - 1] * f;
  let i = 1;
  while (i < L.length - 1 && D[i] < x) i++;
  const u = (x - D[i - 1]) / (D[i] - D[i - 1] || 1);
  return { p: [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * u, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * u], i, u: (i - 1 + u) / (L.length - 1) };
}
const SKF_CSS = "<style>.o,.o *{stroke:#fff}.o *{fill:#fff;stroke-linejoin:round}.o [fill=none]{fill:none}</style>";
/* postać z filmu 3D (14m-narty, 14m-postacie) jako obrazek na płótno */
function skfMan(st, o) {
  return obrImg(
    WKZ.svg(WKZ.id(), st, o)
      .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ')
      .replace(/(<svg[^>]*>)/, "$1" + SKF_CSS)
  ).catch(() => null);
}
const skfHiker = () =>
  obrImg(
    wkfSvg(wkfId())
      .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ')
      .replace(/(<svg[^>]*>)/, "$1" + SKF_CSS)
  ).catch(() => null);
/* cały rysunek jednej klatki: zwraca draw(c, t) i długość T */
async function skfScene(o) {
  const { S, T } = skfPlan(o),
    { W, H } = OBR,
    at = o.shot.at,
    K = o.shot.cv.width / SKW,
    lifts = [...new Set(o.G.runs.map(g => g.up && WKZ.lift(g.up.k)).filter(Boolean))],
    [ml, mr, ...mu] = await Promise.all(
      o.lato
        ? [skfHiker()]
        : [
            skfMan("zjazd", { lean: -0.6, cr: 0.4, sp: 0.55, t: 0.2 }),
            skfMan("zjazd", { lean: 0.6, cr: 0.4, sp: 0.55, t: 0.6 }),
            ...lifts.map(k => skfMan(k, { t: 0 }))
          ]
    );
  await Promise.all(["800 90px " + OBR.FD, "600 40px " + OBR.F].map(f => document.fonts.load(f, "ąż09")).concat(document.fonts.ready)).catch(() => {});
  const box = L => {
      const X = L.map(p => p[0]),
        Y = L.map(p => p[1]);
      return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
    },
    all = box(at.filter((_, k) => !(k % 2)).flat()),
    seg = t => S.find(s => t < s.b) || S[S.length - 1],
    spot = (s, f) => (s.k === "up" ? skfAt(at[2 * s.i + 1], f) : skfAt(at[2 * s.i], f)),
    /* kamera policzona z góry i wygładzona, żeby przy krótkich scenach nie szarpała */
    CAM = [];
  let c = [(all[0] + all[1]) / 2, (all[2] + all[3]) / 2, 1];
  const wide = c.slice();
  for (let n = 0; n <= T * 30 + 1; n++) {
    const t = n / 30,
      s = seg(Math.min(T, t + 0.3));
    let to = wide;
    if (s.k === "go" || s.k === "up") {
      const b = box(at[2 * s.i]),
        q = spot(s, Math.max(0, Math.min(1, (t + 0.3 - s.a) / (s.b - s.a)))).p,
        z = Math.max(1.15, Math.min(1.9, 300 / Math.max(b[1] - b[0], 1), 420 / Math.max(b[3] - b[2], 1)));
      to = [((b[0] + b[1]) / 2 + q[0]) / 2, ((b[2] + b[3]) / 2 + q[1]) / 2, z];
    } else if (s.k === "br") to = [c[0], c[1], 1.15];
    if (n) c = c.map((v, k) => v + (to[k] - v) * (k === 2 ? 0.07 : 0.11));
    CAM.push(c);
  }
  const km = new Map();
  let sum = 0;
  S.forEach(s => s.k === "go" && (km.set(s, sum), (sum += o.r.runs[s.i].m)));
  const veil = (c, h, a) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, `rgba(12,34,74,${a})`);
      g.addColorStop(0.55, `rgba(12,34,74,${a * 0.72})`);
      g.addColorStop(1, "rgba(12,34,74,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, h);
    },
    line = (c, L, col, w, f = 1) => {
      if (L.length < 2 || f <= 0) return;
      const e = skfAt(L, f);
      c.beginPath();
      L.slice(0, e.i).forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0], p[1]));
      c.lineTo(e.p[0], e.p[1]);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    },
    date = fmtDays(o.day),
    draw = (c, t) => {
      const s = seg(t),
        f = Math.max(0, Math.min(1, (t - s.a) / (s.b - s.a))),
        n = Math.min(CAM.length - 1, t * 30),
        A = CAM[Math.floor(n)],
        B = CAM[Math.min(CAM.length - 1, Math.ceil(n))],
        [x, y, z] = A.map((v, k) => v + (B[k] - v) * (n % 1)),
        w = SKW / z,
        h = SKH / z,
        x0 = Math.max(0, Math.min(SKW - w, x - w / 2)),
        y0 = Math.max(0, Math.min(SKH - h, y - h * 0.55)),
        k = W / w;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(o.shot.cv, x0 * K, y0 * K, w * K, h * K, 0, 0, W, H);
      c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      c.lineCap = c.lineJoin = "round";
      const now = S.indexOf(s),
        done = S.filter((q, j) => q.k === "go" && !q.again && (j < now || s.k === "out"));
      const fat = s.k === "out" ? 1.7 : 1;
      done.forEach(q => line(c, at[2 * q.i], "#fff", (11 * fat) / k));
      done.forEach(q => line(c, at[2 * q.i], o.col(q.i), (6 * fat) / k));
      if (s.k === "go" || s.k === "up") {
        const L = at[2 * s.i],
          e = spot(s, f);
        if (at[2 * s.i + 1].length > 1) {
          c.setLineDash([9 / k, 9 / k]);
          line(c, at[2 * s.i + 1], "#1c2740", 3.5 / k);
          c.setLineDash([]);
        }
        if (s.k === "go") {
          line(c, L, "#fff", 24 / k, f);
          line(c, L, o.col(s.i), 14 / k, f);
        }
        const g = o.G.runs[s.i].up,
          man = o.lato ? ml : s.k === "up" ? mu[lifts.indexOf(WKZ.lift(g.k))] : Math.sin(f * 14) > 0 ? ml : mr,
          m = 150 / k;
        if (man) c.drawImage(man, e.p[0] - m / 2, e.p[1] - m * (o.lato ? 0.93 + 0.03 * Math.abs(Math.sin(t * 11)) : 0.84), m, m);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (s.k === "in") {
        c.globalAlpha = Math.min(1, (s.b - t) / 0.25);
        veil(c, 900, 0.86);
        const N = obrName(c, o.title, 900);
        let y = 250 + N.s * 0.8;
        N.L.forEach(l => (obrTxt(c, l, OBR.L, y, N.s, 940), (y += N.s * 0.96)));
        obrTxt(c, date, OBR.L, y - N.s * 0.96 + 84, 50, 900, { w: 600, f: OBR.F });
        c.globalAlpha = 1;
      } else if (s.k === "br") {
        veil(c, 620, 0.8);
        const [b, u] = o.lato ? o.brk(s.q) : [tr("Przerwa"), `${skdHm(s.q.b.a)}–${skdHm(s.q.b.b)}`];
        obrTxt(c, b, OBR.L, 330, 150, 900);
        obrTxt(c, u, OBR.L, 404, 50, 900, { w: 600, f: OBR.F });
      } else if (s.k === "out") {
        c.globalAlpha = Math.min(1, f * 6);
        veil(c, 1000, 0.9);
        obrTxt(c, o.lato ? o.big : `${o.S.n} ${tr(plur(o.S.n, "zjazd", "zjazdy", "zjazdów"))}`, OBR.L, 390, 220, 940);
        (
          o.cells || [
            [skdNum(o.S.km), tr("km w dół")],
            [o.S.dr.toLocaleString("pl-PL"), tr("m w dół")],
            [String(Math.round(o.S.vm)), "km/h max"]
          ]
        ).forEach(([b, u], j) => {
          obrTxt(c, b, OBR.L + j * 310, 540, 104, 290);
          obrTxt(c, u, OBR.L + j * 310, 592, 40, 290, { w: 600, f: OBR.F });
        });
        const v = c.createLinearGradient(0, 1250, 0, H);
        v.addColorStop(0, "rgba(12,34,74,0)");
        v.addColorStop(1, "rgba(12,34,74,.92)");
        c.fillStyle = v;
        c.fillRect(0, 1250, W, H - 1250);
        obrBrand(c);
        obrTxt(
          c,
          "© OpenStreetMap" +
            (o.lato ? "" : ", OpenSkiMap") +
            (o.shot.flat ? "" : ", OpenMapTiles") +
            (o.shot.flat || o.shot.ulice ? "" : ", " + tr("teren") + " Mapzen / AWS"),
          OBR.L,
          1560,
          26,
          860,
          {
            w: 600,
            f: OBR.F,
            c: "#c9d6ea"
          }
        );
        c.globalAlpha = 1;
      } else {
        const x = o.r.runs[s.i],
          g = o.G.runs[s.i];
        veil(c, 620, 0.82);
        obrTxt(c, skdHm(s.k === "up" ? x.s : x.s + f * (skdEnd(x) - x.s)), OBR.L, 330, 150, 480);
        const no = o.num(s.i);
        c.font = `700 40px ${OBR.F}`;
        const bw = Math.max(66, c.measureText(no).width + 34);
        c.fillStyle = "#fff";
        c.beginPath();
        c.roundRect(OBR.L - 5, 365, bw + 10, 76, 38);
        c.fill();
        c.fillStyle = o.col(s.i);
        c.beginPath();
        c.roundRect(OBR.L, 370, bw, 66, 33);
        c.fill();
        obrTxt(c, no, OBR.L + bw / 2, 417, 40, bw, { w: 700, f: OBR.F, a: "center" });
        const nw = obrTxt(c, o.name(x), OBR.L + bw + 24, 420, 52, 560, { w: 600, f: OBR.F });
        if (s.k === "go" && s.n > 1) obrTxt(c, "×" + s.n, OBR.L + bw + nw + 50, 424, 72, 150, { c: "#ffd27a" });
        if (s.k === "go") {
          const e = skfAt(at[2 * s.i], f),
            w = o.lato ? g.E : g.v,
            v = w ? w[Math.round(e.u * (w.length - 1))] : (x.m / x.d) * 3.6;
          obrTxt(c, String(Math.round(v)), 1010, 330, 150, 380, { a: "right" });
          obrTxt(c, o.lato && w ? tr("m n.p.m.") : "km/h", 1010, 390, 44, 300, { a: "right", w: 600, f: OBR.F });
          const T1 = skdNum((km.get(s) + x.m * f) / 1000) + " km";
          c.font = `800 84px ${OBR.FD}`;
          const tw = c.measureText(T1).width;
          c.fillStyle = "rgba(8,17,31,.74)";
          c.beginPath();
          c.roundRect(OBR.L, 1400, tw + 64, 116, 30);
          c.fill();
          obrTxt(c, T1, OBR.L + 32, 1488, 84, 600);
        }
      }
    };
  return { draw, T };
}
/* okno filmu: leci i od razu się nagrywa; gotowy plik zapisuje się albo idzie do udostępnienia. Wszystko w telefonie */
async function skdFilm(o) {
  let ov = $("shareov");
  if (!ov) {
    ov = document.createElement("div");
    ov.id = "shareov";
    document.body.append(ov);
  }
  let live = true,
    rec = null,
    raf = 0,
    url = "",
    stop = null;
  const no = (openShare.no = (openShare.no || 0) + 1),
    ok = () => live && no === openShare.no,
    shut = () => {
      if (!live) return;
      live = false;
      cancelAnimationFrame(raf);
      stop && stop.forEach(x => x.stop());
      document.removeEventListener("visibilitychange", vis);
      document.removeEventListener("keydown", esc2);
      if (url) URL.revokeObjectURL(url);
      ov.style.display = "none";
      ov.innerHTML = "";
      openShare.no++;
    },
    esc2 = e => e.key === "Escape" && shut();
  let t = 0,
    last = 0;
  /* ukryta karta stoi: nagranie czeka razem z nią */
  const vis = () => {
    last = 0;
    if (rec && rec.state === "recording" && document.hidden) rec.pause();
    else if (rec && rec.state === "paused" && !document.hidden) rec.resume();
  };
  document.removeEventListener("keydown", ov._esc);
  document.addEventListener("keydown", (ov._esc = esc2));
  document.addEventListener("visibilitychange", vis);
  ov._x = shut;
  ov.onclick = e => e.target === ov && shut();
  ov.innerHTML = `<div class="shwait" role="status"><span class="shsp"></span>${tr(o.lato ? "Rysuję mapę…" : "Rysuję góry…")}</div>`;
  ov.style.display = "flex";
  if (o.wait) o.shot = (await Promise.race([o.wait, new Promise(k => setTimeout(k, 20000))])) || o.shot;
  if (!ok()) return;
  const sc = await skfScene(o).catch(() => null);
  if (!ok()) return;
  if (!sc) return (shut(), toast(tr("Nie udało się zrobić filmu")));
  const cv = document.createElement("canvas"),
    c = cv.getContext("2d", { alpha: false }),
    row = document.createElement("div"),
    save = Object.assign(document.createElement("button"), { className: "btn pri", textContent: tr("Nagrywam…"), disabled: true }),
    msg = Object.assign(document.createElement("div"), { className: "small" }),
    x = Object.assign(document.createElement("button"), { className: "btn", id: "shx", textContent: "✕" }),
    type =
      window.MediaRecorder && cv.captureStream
        ? ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find(k =>
            MediaRecorder.isTypeSupported(k)
          )
        : "";
  cv.width = OBR.W;
  cv.height = OBR.H;
  row.className = "shrow";
  row.append(save);
  x.setAttribute("aria-label", tr("Zamknij"));
  x.onclick = shut;
  ov.innerHTML = "";
  ov.append(cv, row, msg, x);
  sc.draw(c, 0);
  const parts = [];
  if (type) {
    const st = cv.captureStream(30);
    stop = st.getTracks();
    try {
      rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 9e6 });
      rec.ondataavailable = e => e.data.size && parts.push(e.data);
      rec.onstop = done;
      rec.onerror = () => (rec = null);
      rec.start(1000);
    } catch (e) {
      rec = null;
    }
  }
  if (!rec) {
    row.remove();
    msg.textContent = tr("Ta przeglądarka nie umie zapisać filmu. Możesz go obejrzeć albo nagrać ekran.");
  }
  function done() {
    stop.forEach(x => x.stop());
    if (!ok() || !parts.length) return;
    const mp4 = type.startsWith("video/mp4"),
      b = new Blob(parts, { type: type.split(";")[0] }),
      file = new File([b], `mountained-${o.day}.${mp4 ? "mp4" : "webm"}`, { type: b.type }),
      v = Object.assign(document.createElement("video"), { controls: true, loop: true, muted: true, playsInline: true, autoplay: true }),
      can = !!(navigator.canShare && navigator.canShare({ files: [file] }) && (isIOS() || hiAndroid()));
    url = URL.createObjectURL(b);
    v.src = url;
    cv.replaceWith(v);
    save.disabled = false;
    save.textContent = tr(can ? "Udostępnij film" : "Pobierz film");
    save.onclick = async () => {
      if (can)
        try {
          return await navigator.share({ files: [file] });
        } catch (e) {
          if (e.name === "AbortError") return;
        }
      saveBlob(file.name, b, msg);
    };
  }
  const go = n => {
    if (!ok()) return shut();
    t += last ? Math.min(0.25, (n - last) / 1000) : 0;
    last = n;
    sc.draw(c, Math.min(t, sc.T - 0.001));
    if (t < sc.T) {
      if (rec) save.textContent = `${tr("Nagrywam…")} ${Math.floor((100 * t) / sc.T)}%`;
      raf = requestAnimationFrame(go);
    } else if (rec) rec.state !== "inactive" && setTimeout(() => rec.state !== "inactive" && rec.stop(), 120);
    else {
      t = 0; // bez nagrywania film leci w kółko
      raf = requestAnimationFrame(go);
    }
  };
  raf = requestAnimationFrame(go);
}
