/* === własne dropdowny, okna dialogowe, wybór daty === */
const DDC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
/* menu znika krótkim wygaszeniem: kopia gaśnie w miejscu, a prawdziwe zamyka się w tej samej chwili */
function ghostOut(m) {
  if (!m.animate || !m.getClientRects().length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const g = m.cloneNode(true),
    top = m.scrollTop;
  g.classList.add("gh");
  g.setAttribute("aria-hidden", "true");
  document.body.append(g);
  g.scrollTop = top;
  g.animate({ opacity: [1, 0] }, { duration: 120, easing: "ease-in", fill: "forwards" }).finished.then(
    () => g.remove(),
    () => g.remove()
  );
}
function ddClose() {
  document.querySelectorAll("body > .ddm:not(.gh)").forEach(m => {
    ghostOut(m);
    m.style.display = "";
    if (m._w) m._w.append(m);
  });
  document.querySelectorAll(".dd.open").forEach(w => {
    w.classList.remove("open");
    const m = w.querySelector(".ddm");
    if (m) m.style.display = "";
  });
}
function stChips() {
  const sel = $("fstat");
  if (sel) {
    sel.style.display = "none";
    sel.dataset.dd = "1";
  }
} /* status wybiera się chipami .stch (06-list.js) */
function syncDD() {
  document.querySelectorAll("select[data-dd]").forEach(s => {
    if (s._lab) s._lab();
  });
  stChips();
}
/* ukrywanie listy: po ddEnh widać nakładkę, a sam <select> ma zostać ukryty */
function ddShow(sel, on) {
  if (sel.dataset.dd) sel.nextElementSibling.style.display = on ? "" : "none";
  else sel.style.display = on ? "" : "none";
}
function ddEnh(sel) {
  if (sel.dataset.dd) return;
  sel.dataset.dd = "1";
  const w = document.createElement("div"),
    b = document.createElement("button"),
    m = document.createElement("div");
  w.className = "dd";
  b.type = "button";
  b.className = "ddb";
  m.className = "ddm";
  if (sel.dataset.az != null) m.className += " az";
  b.setAttribute("aria-haspopup", "listbox");
  ["width", "flex", "minWidth", "maxWidth", "margin", "marginTop"].forEach(k => {
    if (sel.style[k]) w.style[k] = sel.style[k];
  });
  if (sel.style.padding) b.style.padding = sel.style.padding;
  if (sel.style.fontSize) b.style.fontSize = sel.style.fontSize;
  if (sel.style.minHeight) b.style.minHeight = sel.style.minHeight;
  sel.style.display = "none";
  const ro = sel.closest(".aci");
  if (ro) ro.onclick = e => (e.stopPropagation(), b.click()); // lista w wierszu działań: dotyk w cały wiersz
  sel.after(w);
  w.append(b, m);
  const lab = () => {
    const o = sel.options[sel.selectedIndex];
    b.innerHTML = "<span>" + esc(o ? o.dataset.short || o.text : "") + "</span>" + DDC;
  };
  const items = () => [...m.children];
  const build = () => {
    m.innerHTML = "";
    [...sel.options].forEach((o, i) => {
      const it = document.createElement("div");
      it.className = "ddi" + (i === sel.selectedIndex ? " on" : "");
      it.setAttribute("role", "option");
      const sp = document.createElement("span");
      sp.textContent = o.text;
      it.append(sp);
      if (i === sel.selectedIndex) it.insertAdjacentHTML("beforeend", IC.check);
      it.onclick = e => {
        e.stopPropagation();
        sel.selectedIndex = i;
        ddClose();
        lab();
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      };
      m.append(it);
    });
  };
  const open = () => {
    ddClose();
    build();
    window.__ddAt = Date.now();
    w.classList.add("open");
    const r = b.getBoundingClientRect();
    m._w = w;
    document.body.append(m);
    m.style.display = "block";
    const cap = Math.min(380, innerHeight * 0.55),
      h = Math.min(m.scrollHeight, cap),
      below = innerHeight - r.bottom - 10,
      up = below < h && r.top > below;
    m.style.maxHeight = Math.max(144, Math.min(cap, up ? r.top - 10 : below)) + "px";
    m.style.minWidth = r.width + "px";
    m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + "px";
    m.style[up ? "bottom" : "top"] = up ? innerHeight - r.top + 4 + "px" : r.bottom + 4 + "px";
    m.style[up ? "top" : "bottom"] = "auto";
    const on = m.querySelector(".on");
    if (on) on.scrollIntoView({ block: "nearest" });
  };
  b.onclick = e => {
    e.stopPropagation();
    w.classList.contains("open") ? ddClose() : open();
  };
  b.onkeydown = e => {
    if (e.key === "Escape") ddClose();
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!w.classList.contains("open")) open();
      const n = sel.options.length,
        i = Math.max(0, Math.min(n - 1, sel.selectedIndex + (e.key === "ArrowDown" ? 1 : -1)));
      sel.selectedIndex = i;
      build();
      lab();
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };
  sel.addEventListener("change", lab);
  sel._lab = lab;
  lab();
}
{
  let pend = 0;
  const run = () => {
    pend = 0;
    document.querySelectorAll("select.sel:not([data-dd]), #v-lista .toolbar select:not(#fstat):not([data-dd])").forEach(ddEnh);
    stChips();
    document.querySelectorAll("input[type=date]:not([data-dd])").forEach(dpEnh);
  };
  new MutationObserver(() => {
    if (!pend) pend = requestAnimationFrame(run);
  }).observe(document.body, { childList: true, subtree: true });
  run();
  document.addEventListener("click", ddClose);
  /* listy z data-az: litera z klawiatury przewija do pierwszej pozycji na tę literę, Enter ją wybiera */
  document.addEventListener(
    "keydown",
    e => {
      const m = document.querySelector("body > .ddm.az:not(.gh)");
      if (!m) return;
      if (e.key === "Enter") {
        const h = m.querySelector(".hl");
        if (h) {
          e.preventDefault();
          h.click();
        }
        return;
      }
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLocaleUpperCase(),
        it = [...m.children].find(c =>
          c.textContent
            .replace(/^[^\p{L}]+/u, "")
            .toLocaleUpperCase()
            .startsWith(k)
        );
      if (!it) return;
      e.preventDefault();
      m.querySelectorAll(".hl").forEach(c => c.classList.remove("hl"));
      it.classList.add("hl");
      m.scrollTop = it.offsetTop - 5;
    },
    true
  );
  {
    let iw = innerWidth;
    addEventListener("resize", () => {
      if (innerWidth !== iw) {
        iw = innerWidth;
        ddClose();
      }
    });
  }
  document.addEventListener(
    "scroll",
    e => {
      if (Date.now() - (window.__ddAt || 0) < 700) return;
      if (!(e.target.closest && e.target.closest(".ddm"))) ddClose();
    },
    true
  );
}
async function shareLink(title, text, url) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(url);
    toast("Skopiowano link ✓");
  } catch (e) {
    prompt("Skopiuj link:", url);
  }
}
/* klawiatura ekranowa: --vvh = widoczna wysokość, --kb = ile zasłania od dołu; html.kbon: okna kończą się nad nią, a aktywne pole przewija się do widoku */
function vvSync(v = window.visualViewport) {
  if (!v) return;
  const r = document.documentElement,
    zoom = v.scale > 1.02,
    kb = zoom ? 0 : Math.round(window.innerHeight - v.height - v.offsetTop),
    on = kb > 80,
    was = vvSync._k || 0;
  vvSync._k = on ? kb : 0;
  r.classList.toggle("kbon", on);
  r.style.setProperty("--vvh", Math.round(v.height) + "px");
  r.style.setProperty("--vvt", Math.round(v.offsetTop) + "px");
  r.style.setProperty("--kb", (on ? kb : 0) + "px");
  if (on && kb !== was) vvShow();
}
function vvShow() {
  const e = document.activeElement;
  if (e && e.matches("input:not([type=checkbox],[type=radio],[type=file],[type=button],[type=range]),textarea") && e.closest("#acctov,#appdlg"))
    e.scrollIntoView({ block: "nearest" });
}
if (window.visualViewport) {
  for (const n of ["resize", "scroll"]) window.visualViewport.addEventListener(n, () => vvSync());
  document.addEventListener("focusin", () => setTimeout(vvShow, 320));
  document.addEventListener("focusout", () => setTimeout(vvSync, 320));
}
function dlgBox(msg, btns) {
  return new Promise(res => {
    const old = $("appdlg");
    if (old) old.remove();
    const o = document.createElement("div");
    o.id = "appdlg";
    o.innerHTML = '<div class="dlgc ok-pyt" role="alertdialog"><div class="dlgm"></div><div class="dlgb"></div></div>';
    o.querySelector(".dlgm").textContent = msg;
    const bb = o.querySelector(".dlgb");
    const fin = v => {
      o.remove();
      document.removeEventListener("keydown", kd, true);
      res(v);
    };
    const kd = e => {
      if (e.key === "Escape") {
        e.stopPropagation();
        fin(false);
      }
    };
    btns.forEach(b => {
      const x = document.createElement("button");
      x.className = "btn" + (b.pri ? " pri" : "") + (b.bad ? " bad" : "");
      x.textContent = b.t;
      x.onclick = () => fin(b.v);
      bb.append(x);
    });
    o.addEventListener("click", e => {
      if (e.target === o) fin(false);
    });
    document.addEventListener("keydown", kd, true);
    o._x = () => fin(false);
    document.body.append(o);
    (btns.some(b => b.bad) ? bb.firstChild : bb.lastChild).focus(); // przy groźnym Enter nie usuwa
  });
}
window.alert = m => {
  dlgBox(String(m), [{ t: "OK", pri: 1, v: true }]);
};
const appCode = (m, code) =>
  new Promise(res => {
    const old = $("appdlg");
    if (old) old.remove();
    const o = document.createElement("div");
    o.id = "appdlg";
    o.innerHTML =
      '<div class="dlgc" role="alertdialog"><div class="dlgm" style="white-space:pre-line"></div><input class="lin dlgi" inputmode="numeric" autocomplete="off" style="margin:10px 0 0;text-align:center;letter-spacing:3px"><div class="dlgb"></div></div>';
    o.querySelector(".dlgm").textContent = m + "\nWpisz " + code + ", aby potwierdzić.";
    const inp = o.querySelector(".dlgi");
    const bb = o.querySelector(".dlgb");
    const fin = v => {
      o.remove();
      document.removeEventListener("keydown", kd, true);
      res(v);
    };
    const kd = e => {
      if (e.key === "Escape") {
        e.stopPropagation();
        fin(false);
      } else if (e.key === "Enter" && inp.value.trim() === code) fin(true);
    };
    const no = document.createElement("button");
    no.className = "btn";
    no.textContent = "Anuluj";
    no.onclick = () => fin(false);
    const ok = document.createElement("button");
    ok.className = "btn pri";
    ok.textContent = "Potwierdź";
    ok.disabled = true;
    ok.style.opacity = ".45";
    ok.onclick = () => {
      if (inp.value.trim() === code) fin(true);
    };
    inp.oninput = () => {
      const g = inp.value.trim() === code;
      ok.disabled = !g;
      ok.style.opacity = g ? "" : ".45";
    };
    bb.append(no, ok);
    o.addEventListener("click", e => {
      if (e.target === o) fin(false);
    });
    document.addEventListener("keydown", kd, true);
    o._x = () => fin(false);
    document.body.append(o);
    setTimeout(() => inp.focus(), 50);
  });
/* pytanie: przycisk mówi, co zrobi (ok), rezygnacja no, bad = groźne (czerwony, obok „Zostaw”) */
const appConfirm = (m, { ok = "Potwierdź", bad = false, no = bad ? "Zostaw" : "Anuluj" } = {}) => {
  const p = dlgBox(String(m), [
    { t: tr(no), v: false },
    { t: tr(ok), pri: 1, bad, v: true }
  ]);
  $("appdlg").querySelector(".dlgm").classList.add("dlgq");
  return p;
};
const CALI =
  '<svg class="cal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
/* „29–31 gru” (inny rok niż bieżący: z rokiem) i liczba dni */
function rangeTxt(a, b, month) {
  const A = new Date(a + "T12:00:00"),
    B = new Date((b || a) + "T12:00:00"),
    y = new Date().getFullYear(),
    f = new Intl.DateTimeFormat(LOC(), { day: "numeric", month, year: A.getFullYear() !== y || B.getFullYear() !== y ? "numeric" : undefined });
  return f.formatRange ? f.formatRange(A, B) : f.format(A) + " – " + f.format(B);
}
const rangeDays = (a, b) => {
  const n = Math.round((new Date(b || a) - new Date(a)) / 864e5) + 1;
  return tr(n + " " + plur(n, "dzień", "dni", "dni"));
};
/* jedno pole „Kiedy” (zamiast Od i Do): przycisk z zakresem, stuknięcie otwiera kalendarz zakresu */
function rangeField(b, from, to, onSet) {
  const lab = () => {
    b.innerHTML = `<span${from ? "" : ' style="color:var(--mute)"'}>${esc(from ? rangeTxt(from, to, "short") + " · " + rangeDays(from, to) : tr("Wybierz daty"))}</span>${CALI}`;
  };
  b.onclick = e => {
    e.preventDefault();
    dpRange(from, to, (a, z) => {
      from = a;
      to = z;
      lab();
      onSet(a, z);
    });
  };
  lab();
}
/* kalendarz zakresu: pierwsze stuknięcie = początek, drugie = koniec, wcześniejszy dzień zaczyna od nowa; miesiące przewijane w pionie */
function dpRange(from, to, onSet) {
  const old = $("appdlg");
  if (old) old.remove();
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"),
    now = new Date(),
    today = iso(now),
    at = s => new Date(s + "T12:00:00"),
    mIdx = d => d.getFullYear() * 12 + d.getMonth(),
    m0 = Math.min(mIdx(now) - 12, from ? mIdx(at(from)) : Infinity),
    m1 = Math.max(mIdx(now) + 18, to ? mIdx(at(to)) + 6 : 0);
  let a = from || "",
    z = a ? to || from : "";
  let months = "";
  for (let k = m0; k <= m1; k++) {
    const first = new Date(Math.floor(k / 12), k % 12, 1),
      dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    let g = "<span></span>".repeat((first.getDay() + 6) % 7);
    for (let d = 1; d <= dim; d++) {
      const s = iso(new Date(first.getFullYear(), first.getMonth(), d));
      g += `<button type="button" data-d="${s}"${s === today ? ' class="td"' : ""}>${d}</button>`;
    }
    months += `<div class="rcm" data-m="${k}"><h5>${first.toLocaleDateString(LOC(), { month: "long", year: "numeric" })}</h5><div class="rcg">${g}</div></div>`;
  }
  const o = document.createElement("div");
  o.id = "appdlg";
  o.className = "okbot";
  o.innerHTML = `<div class="dlgc rcal ok-form" data-nt role="dialog" aria-label="${tr("Kiedy")}"><div class="rchd"><h3>${tr("Kiedy")}</h3><button type="button" class="ovx edx" aria-label="${tr("Zamknij")}">✕</button></div>
    <div class="rcwd">${["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"].map(x => `<i>${tr(x)}</i>`).join("")}</div><div class="rcsc">${months}</div>
    <div class="rcft"><b class="rcsum" aria-live="polite"></b><button type="button" class="rccl">${tr("Wyczyść")}</button><button type="button" class="btn pri rcok">${tr("Gotowe")}</button></div></div>`;
  const sc = o.querySelector(".rcsc"),
    paint = () => {
      sc.querySelectorAll("[data-d]").forEach(x => {
        const d = x.dataset.d,
          c = x.classList;
        c.toggle("a", d === a);
        c.toggle("b", d === (z || a));
        c.toggle("in", !!(a && z && d > a && d < z));
        x.setAttribute("aria-pressed", String(d === a || d === z || (a && z && d > a && d < z)));
      });
      o.querySelector(".rcsum").textContent = a ? rangeDays(a, z) + ", " + rangeTxt(a, z, "long") : tr("Stuknij pierwszy dzień");
    },
    close = () => {
      o.remove();
      document.removeEventListener("keydown", kd, true);
      lwSync();
    },
    kd = e => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
  o.addEventListener("click", e => {
    if (e.target === o) return close();
    const x = e.target.closest("button");
    if (!x) return;
    if (x.dataset.d) {
      const d = x.dataset.d;
      if (!a || z || d < a) {
        a = d;
        z = "";
      } else z = d;
      paint();
    } else if (x.classList.contains("rccl")) {
      a = z = "";
      paint();
    } else if (x.classList.contains("rcok")) {
      close();
      onSet(a, a ? z || a : "");
    } else if (x.classList.contains("edx")) close();
  });
  o._x = close;
  document.addEventListener("keydown", kd, true);
  document.body.append(o);
  paint();
  const m = sc.querySelector(`[data-m="${mIdx(a ? at(a) : now)}"]`);
  sc.scrollTop = m.offsetTop - sc.offsetTop;
  lwSync();
}
function dpEnh(inp) {
  if (inp.dataset.dd) return;
  inp.dataset.dd = "1";
  const w = document.createElement("div"),
    b = document.createElement("button"),
    m = document.createElement("div");
  w.className = "dd";
  b.type = "button";
  b.className = "ddb";
  m.className = "ddm dpm";
  inp.style.display = "none";
  inp.after(w);
  w.append(b, m);
  const MN = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
  const iso = (y, mo, d) => y + "-" + String(mo + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0"),
    todayS = () => {
      const t = new Date();
      return iso(t.getFullYear(), t.getMonth(), t.getDate());
    };
  /* bieżący rok: „sob., 26 gru”, inny: „2 sty 2027” — żeby data mieściła się w jednej linii */
  const dayLab = v => {
    const d = new Date(v + "T12:00:00"),
      now = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString(LOC(), { weekday: now ? "short" : undefined, day: "numeric", month: "short", year: now ? undefined : "numeric" });
  };
  const lab = () => {
    const v = inp.value;
    b.innerHTML = '<span style="' + (v ? "" : "color:var(--mute)") + '">' + esc(v ? dayLab(v) : "Wybierz datę") + "</span>" + CALI;
  };
  let vy = 0,
    vm = 0;
  const draw = () => {
    const off = (new Date(vy, vm, 1).getDay() + 6) % 7,
      dim = new Date(vy, vm + 1, 0).getDate(),
      ts = todayS();
    let h =
      '<div class="dph"><button type="button" class="dpn" data-n="-1">‹</button><b>' +
      MN[vm] +
      " " +
      vy +
      '</b><button type="button" class="dpn" data-n="1">›</button></div><div class="dpg">' +
      ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"].map(x => "<i>" + x + "</i>").join("");
    for (let i = 0; i < off; i++) h += "<span></span>";
    for (let d = 1; d <= dim; d++) {
      const s2 = iso(vy, vm, d);
      h += '<button type="button" class="dpd' + (s2 === inp.value ? " on" : "") + (s2 === ts ? " td" : "") + '" data-d="' + s2 + '">' + d + "</button>";
    }
    m.innerHTML = h + '</div><div class="dpf"><button type="button" class="dpt">Dziś</button><button type="button" class="dpc">Wyczyść</button></div>';
  };
  const set = v => {
    inp.value = v;
    lab();
    ddClose();
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  };
  m.onclick = e => {
    e.stopPropagation();
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.n) {
      vm += +t.dataset.n;
      if (vm < 0) {
        vm = 11;
        vy--;
      }
      if (vm > 11) {
        vm = 0;
        vy++;
      }
      draw();
    } else if (t.dataset.d) set(t.dataset.d);
    else if (t.classList.contains("dpt")) set(todayS());
    else if (t.classList.contains("dpc")) set("");
  };
  b.onclick = e => {
    e.stopPropagation();
    if (w.classList.contains("open")) {
      ddClose();
      return;
    }
    ddClose();
    const d0 = inp.value ? new Date(inp.value + "T12:00:00") : new Date();
    vy = d0.getFullYear();
    vm = d0.getMonth();
    draw();
    w.classList.add("open");
    window.__ddAt = Date.now();
    m._w = w;
    document.body.append(m);
    m.style.display = "block";
    const r = b.getBoundingClientRect(),
      h = m.offsetHeight,
      up = innerHeight - r.bottom - 10 < h && r.top > innerHeight - r.bottom;
    m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + "px";
    if (up) {
      m.style.bottom = innerHeight - r.top + 4 + "px";
      m.style.top = "auto";
    } else {
      m.style.top = r.bottom + 4 + "px";
      m.style.bottom = "auto";
    }
  };
  b.onkeydown = e => {
    if (e.key === "Escape") ddClose();
  };
  inp.addEventListener("change", lab); // wartość ustawiona z kodu
  lab();
}
document.addEventListener(
  "toggle",
  e => {
    const d = e.target;
    if (!d || d.tagName !== "DETAILS" || !d.open || Date.now() - (window.__rrT || 0) < 600) return;
    d.classList.add("anim");
    setTimeout(() => d.classList.remove("anim"), 320);
  },
  true
);
