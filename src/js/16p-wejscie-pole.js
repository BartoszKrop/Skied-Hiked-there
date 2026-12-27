/* === pierwsze wejście: import z innej aplikacji i pole „Wypisz, gdzie byłeś” === */
/* kandydaci dla jednego kawałka tekstu: dokładna nazwa, potem początek słowa, fragment, literówka; tylko najlepsza grupa */
function wpMatch(p, pool) {
  const words = p.split(/[^a-z0-9]+/).filter(Boolean);
  if (p.length < 3 || !words.length) return [];
  let best = 99,
    out = [];
  pool.forEach(c => {
    let s = 99;
    c.names.forEach(n => {
      if (n === p) s = 0;
      else if ((" " + n + " ").includes(" " + p + " ")) s = Math.min(s, 1);
      else if ((" " + n).includes(" " + p)) s = Math.min(s, 2);
      else if (s > 3) {
        const d = typoScore(n, words);
        if (d >= 0) s = Math.min(s, 3 + d);
      }
    });
    if (s < best) ((best = s), (out = [c]));
    else if (s === best && s < 99) out.push(c);
  });
  return out.sort((a, b) => b.k - a.k).slice(0, 5);
}
/* a: { sel, toggle, place, hk, known, key, refresh, locked } z wpPlaces */
function wpExtras(o, a) {
  const W = MODE === "w",
    box = o.querySelector(".wpb"),
    res = o.querySelector(".wpx-res"),
    ta = o.querySelector(".wpx-ta"),
    typed = new Set() /* klucze zaznaczone tym polem */,
    picked = {}; /* kawałek → wybrany klucz */
  let t = 0,
    pool = null;
  const clean = s => norm(s.replace(/\([^)]*\)/g, "")).trim(),
    make = () =>
      (pool =
        pool ||
        (W
          ? R.map(r => ({ x: a.place(r), k: r.k || 0, raw: [r.n, r.mn] }))
          : [...R.map(r => ({ x: a.place(r), k: 1, raw: [r.n] })), ...R.flatMap(a.hk).map(x => ({ x, k: 0, raw: [x.h.n, x.h.on] }))]
        ).map(c => Object.assign(c, { names: c.raw.filter(Boolean).map(clean) })));
  const run = () => {
    clearTimeout(t);
    const want = new Map(),
      rows = [];
    ta.value
      .split(/[,;\n]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .forEach(s => {
        const p = clean(s),
          L = wpMatch(p, make()),
          one = L.length === 1 ? L[0] : L.find(c => a.key(c.x) === picked[p]);
        if (one) {
          want.set(a.key(one.x), a.known(one.x));
          rows.push(`<div class="wpx-r ok">${IC.check}<span>${esc(a.known(one.x).n)}${one.x.sub ? `<small>${esc(one.x.sub)}</small>` : ""}</span></div>`);
        } else if (L.length)
          rows.push(
            `<div class="wpx-r many"><span>„${esc(s)}”: ${tr("które?")}</span>${L.map(c => `<button type="button" data-pick="${esc(p)}" data-to="${esc(a.key(c.x))}">${esc(c.x.n)}${c.x.sub ? `<small>${esc(c.x.sub)}</small>` : ""}</button>`).join("")}</div>`
          );
        else if (p.length >= 3) rows.push(`<div class="wpx-r no"><span>„${esc(s)}”: ${tr("nie rozpoznano")}</span></div>`);
      });
    [...typed].forEach(k => {
      if (!want.has(k)) {
        if (a.sel.has(k)) a.toggle(a.sel.get(k));
        typed.delete(k);
      }
    });
    want.forEach((x, k) => {
      if (a.sel.has(k)) return;
      a.toggle(x);
      typed.add(k);
    });
    res.innerHTML = rows.join("");
    a.refresh();
  };
  ta.oninput = () => {
    clearTimeout(t);
    t = setTimeout(run, 700);
  };
  /* siatka zwinięta podczas pisania */
  ta.onfocus = () => box.classList.add("writing");
  ta.onblur = () => {
    run();
    setTimeout(() => document.activeElement !== ta && box.classList.remove("writing"), 250);
  };
  res.onclick = e => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    picked[b.dataset.pick] = b.dataset.to;
    run();
  };
  const imp = o.querySelector(".wpx-imp");
  if (imp)
    imp.onclick = () => {
      const before = new Set(Object.keys(wVisits));
      document.body.classList.add("wpimp");
      openHealthImport();
      const ov = $("acctov"),
        mo = new MutationObserver(() => {
          if (ov.classList.contains("in") && ov.style.display !== "none") return;
          mo.disconnect();
          document.body.classList.remove("wpimp");
          Object.keys(wVisits).forEach(id => {
            const r = byId[id];
            if (!r || before.has(id) || wVisits[id].s !== "v") return;
            const x = a.known(a.place(r)),
              k = a.key(x);
            a.sel.set(k, x);
            a.locked.add(k);
          });
          a.refresh();
        });
      mo.observe(ov, { attributes: true, attributeFilter: ["class", "style"] });
    };
}
