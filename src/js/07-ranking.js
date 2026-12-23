/* ---------- ranking ---------- */
let tierReg = "pl"; // osobne tier listy: „pl” = Twój kraj, „w” = reszta świata
/* Twój kraj: wybór z listy, a domyślnie PL dla polskiej strefy/języka, inaczej z języka przeglądarki (np. de-CH → CH) */
function homeCC() {
  try {
    const s = localStorage.getItem("homeCC");
    if (s) return s;
  } catch (_) {}
  let tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (_) {}
  if (tz === "Europe/Warsaw" || (navigator.languages || []).some(x => /^pl\b/i.test(x))) return "PL";
  return (/-([A-Z]{2})\b/i.exec(navigator.language || "") || [0, "PL"])[1].toUpperCase();
}
try {
  tierReg = localStorage.getItem("tierReg") === "w" ? "w" : "pl";
} catch (_) {}
/* pozycje tier listy: zimą ośrodki (v.t), latem przebyte szlaki (v.ht[i]) */
function tierItems() {
  const h = homeCC(),
    inReg = r => r.c.split(",").includes(h) === (tierReg === "pl");
  if (MODE === "w")
    return R.filter(r => isVis(r.id) && inReg(r))
      .sort((x, y) => (visits[y.id].r || 0) - (visits[x.id].r || 0) || y.k - x.k)
      .map(r => ({ id: r.id, t: visits[r.id].t, name: esc(r.n), html: esc(r.n) }));
  const L = [];
  R.forEach(r => {
    const v = visits[r.id];
    if (!v || !v.done || !inReg(r)) return;
    (r.hikes || []).forEach((h, i) => {
      if (h.del || isLink(h) || !v.done[i]) return;
      L.push({
        id: r.id,
        hi: i,
        t: (v.ht && v.ht[i]) || "",
        s: (v.hr && v.hr[i]) || 0,
        name: esc(h.n),
        html: `${esc(h.n)} <span class="small">${esc(r.n)}</span>`
      });
    });
  });
  return L.sort((x, y) => y.s - x.s);
}
function renderTiers() {
  const W = MODE === "w",
    vis = tierItems();
  const chip = x => `<button class="m on chip" data-id="${esc(x.id)}"${W ? "" : ` data-hi="${x.hi}"`}>${x.html}</button>`;
  const rows = TIERS.map(([t, c]) => {
    const a = vis.filter(x => x.t === t);
    return `<div class="tier"><div class="lab" style="background:${c}">${t}</div><div class="box" data-t="${t}">${a.map(chip).join("")}</div></div>`;
  }).join("");
  const none = vis.filter(x => !x.t);
  const plans = W ? R.filter(r => isPlan(r.id)) : [];
  const wish = plans.length
    ? `<div class="card" style="margin-top:14px"><h3>${IC.cal} Lista życzeń</h3><div class="members" style="margin-top:8px">${plans
        .slice()
        .sort((x, y) => y.k - x.k)
        .map(r => `<button class="m" data-id="${esc(r.id)}" style="border-color:rgba(255,198,92,.5);color:var(--warn)">${esc(r.n)}</button>`)
        .join("")}</div></div>`
    : "";
  const home = homeCC(),
    ccs = [...new Set([home, ...R.flatMap(r => r.c.split(","))])].sort((a, b) => tr(cname(a)).localeCompare(tr(cname(b))));
  const reg = `<div style="display:flex;gap:6px;margin-bottom:12px"><div class="seg" id="tierreg">${[
    ["w", IC.globe + " " + tr("Świat")],
    ["pl", `${flag(home)} ${esc(tr(cname(home)))}`]
  ]
    .map(([k, l]) => `<button data-reg="${k}" class="${tierReg === k ? "on" : ""}">${l}</button>`)
    .join("")}</div><div class="tierhome"><select class="sel" data-az id="tierhome" aria-label="${tr("Twój kraj")}">${ccs
    .map(c => `<option value="${c}" data-short="${flag(c)}"${c === home ? " selected" : ""}>${flag(c)} ${esc(tr(cname(c)))}</option>`)
    .join("")}</select></div></div>`;
  /* zwinięta: same wiersze z nazwami; „Ułóż” otwiera układanie. Cudzy ranking zawsze w pełnym widoku, tylko do czytania */
  const any = R.some(r => {
      const v = visits[r.id];
      return W ? isVis(r.id) : !!(v && v.done && (r.hikes || []).some((h, i) => !h.del && !isLink(h) && v.done[i]));
    }),
    edit = RO || stTierEdit;
  const mini =
    TIERS.map(([t, c]) => {
      const a = vis.filter(x => x.t === t);
      return a.length ? `<div class="tmini"><b style="background:${c}">${t}</b><span>${a.map(x => x.name).join(", ")}</span></div>` : "";
    }).join("") +
    (none.length ? `<div class="tmini"><span>Do ułożenia · ${none.length}</span></div>` : vis.length ? "" : `<div class="tmini"><span>–</span></div>`);
  const list =
    any || RO
      ? `<div class="st-h"><h2 class="st-t">${RO ? "Tier lista" : "Moja tier lista"}</h2>${RO ? "" : `<button type="button" class="btn" data-tedit aria-expanded="${stTierEdit}">${stTierEdit ? "Gotowe" : "Ułóż"}</button>`}</div>` +
        reg +
        (edit
          ? rows +
            (vis.length && !RO /* cudzy ranking: tylko to, co właściciel sam ułożył */
              ? `<div class="card" style="margin-top:14px"><h3>Do ułożenia</h3><div class="members pool box" data-t="">${none.map(chip).join("") || `<span class="small">Wszystko ułożone ✓</span>`}</div></div>`
              : "")
          : mini)
      : "";
  $("tiers").innerHTML = list + wish + recHtml();
  bindRec();
}
(function () {
  let drag = null;
  const host = $("tiers");
  const boxAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return el && el.closest ? el.closest(".box[data-t]") : null;
  };
  const noScroll = e => {
    if (drag && drag.on) e.preventDefault();
  };
  document.addEventListener("touchmove", noScroll, { passive: false });
  host.addEventListener("contextmenu", e => {
    if (e.target.closest(".chip")) e.preventDefault();
  });
  const scroller = () => {
    let n = host;
    while (n && n !== document.body) {
      const o = getComputedStyle(n).overflowY;
      if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight) return n;
      n = n.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  };
  let raf = 0;
  const autoScroll = () => {
    raf = 0;
    if (!drag || !drag.on) return;
    const y = drag.cy,
      H = window.innerHeight,
      edge = 110;
    let dy = 0;
    if (y < edge + 40) dy = -Math.ceil((edge + 40 - y) / 6);
    else if (y > H - edge - 50) dy = Math.ceil((y - (H - edge - 50)) / 6);
    if (dy) {
      const sc = scroller();
      sc.scrollTop += Math.max(-24, Math.min(24, dy));
      const b = boxAt(drag.cx, drag.cy);
      if (drag.over && drag.over !== b) drag.over.classList.remove("over");
      if (b) b.classList.add("over");
      drag.over = b;
    }
    raf = requestAnimationFrame(autoScroll);
  };
  host.addEventListener("pointerdown", e => {
    const c = e.target.closest(".chip");
    if (!c) return;
    drag = { c, id: c.dataset.id, hi: c.dataset.hi, x: e.clientX, y: e.clientY, on: false, g: null, pid: e.pointerId, over: null };
    const mouse = e.pointerType === "mouse";
    drag.timer = setTimeout(() => start(), mouse ? 0 : 230);
  });
  function start() {
    if (!drag) return;
    drag.on = true;
    drag.c.classList.add("drag");
    const g = drag.c.cloneNode(true);
    g.classList.add("ghost");
    g.classList.remove("drag");
    document.body.append(g);
    drag.g = g;
    g.style.left = drag.x + "px";
    g.style.top = drag.y + "px";
    drag.cx = drag.x;
    drag.cy = drag.y;
    if (!raf) raf = requestAnimationFrame(autoScroll);
    try {
      host.setPointerCapture(drag.pid);
    } catch (_) {}
  }
  host.addEventListener("pointermove", e => {
    if (!drag) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
        clearTimeout(drag.timer);
        if (e.pointerType === "mouse") start();
        else drag = null;
      }
      if (!drag || !drag.on) return;
    }
    drag.cx = e.clientX;
    drag.cy = e.clientY;
    if (!raf) raf = requestAnimationFrame(autoScroll);
    drag.g.style.left = e.clientX + "px";
    drag.g.style.top = e.clientY + "px";
    const b = boxAt(e.clientX, e.clientY);
    if (drag.over && drag.over !== b) drag.over.classList.remove("over");
    if (b) b.classList.add("over");
    drag.over = b;
  });
  function end(e, cancel) {
    if (!drag) return;
    const d = drag;
    drag = null;
    clearTimeout(d.timer);
    if (!d.on) return;
    d.c.classList.remove("drag");
    d.g.remove();
    if (d.over) d.over.classList.remove("over");
    d.moved = true;
    host._swallow = true;
    setTimeout(() => (host._swallow = false), 0);
    const b = cancel ? null : boxAt(e.clientX, e.clientY);
    if (b && visits[d.id]) {
      const v = visits[d.id];
      if (d.hi == null) v.t = b.dataset.t;
      else (v.ht = v.ht || {})[d.hi] = b.dataset.t;
      scheduleSave();
      renderAll();
    }
  }
  host.addEventListener("change", e => {
    if (e.target.id !== "tierhome") return;
    try {
      localStorage.setItem("homeCC", e.target.value);
    } catch (_) {}
    tierReg = "pl";
    renderTiers();
  });
  host.addEventListener("pointerup", e => end(e, false));
  host.addEventListener("pointercancel", e => end(e, true));
  host.addEventListener(
    "click",
    e => {
      if (host._swallow) {
        e.stopPropagation();
        return;
      }
      if (e.target.closest("[data-tedit]")) {
        stTierEdit = !stTierEdit;
        const v = $("v-statystyki"),
          y = v.scrollTop;
        renderTiers();
        v.scrollTop = y;
        return;
      }
      const g = e.target.closest("[data-reg]");
      if (g) {
        tierReg = g.dataset.reg;
        try {
          localStorage.setItem("tierReg", tierReg);
        } catch (_) {}
        renderTiers();
        return;
      }
      const b = e.target.closest(".m");
      if (!b) return;
      openSheet(b.dataset.id);
      if (b.dataset.hi != null) trvOpen(b.dataset.id, +b.dataset.hi);
    },
    true
  );
})();
