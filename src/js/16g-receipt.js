/* === skan paragonu w „Dodaj wydatek” (na razie tylko admin; funkcja supabase/functions/paragon) === */
const rcptOn = () => !!(store.sb && store.admin);

// zdjęcie pomniejszone tylko tyle, ile trzeba: długi paragon musi zostać czytelny
async function rcptImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    // ok. 2 Mpx wystarcza do druku paragonu; długi, wąski paragon zachowuje szerokość min. ok. 1000 px (dłuższy bok do 4000)
    const lo = Math.min(im.width, im.height),
      hi = Math.max(im.width, im.height),
      k = Math.max(Math.min(1, 3000 / hi, Math.sqrt(2.2e6 / (im.width * im.height))), Math.min(1, 1000 / lo, 4000 / hi)),
      cv = document.createElement("canvas");
    cv.width = Math.round(im.width * k);
    cv.height = Math.round(im.height * k);
    const cx = cv.getContext("2d");
    cx.imageSmoothingQuality = "high";
    cx.drawImage(im, 0, 0, cv.width, cv.height);
    // funkcja przyjmuje do 4 mln znaków, więc w razie potrzeby mocniejsza kompresja
    let out = "";
    for (const q of [0.8, 0.65, 0.5]) {
      out = cv.toDataURL("image/jpeg", q).split(",")[1];
      if (out.length < 3.8e6) break;
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// kwoty osób z pozycji; różnica do sumy (rabat, napiwek) rozkłada się proporcjonalnie
function rcptShares(items, total) {
  const sh = {};
  let sum = 0;
  items.forEach(it => {
    if (!it.who.length) return;
    sum += it.a;
    it.who.forEach(p => (sh[p] = (sh[p] || 0) + it.a / it.who.length));
  });
  const ks = Object.keys(sh);
  if (!ks.length || !sum || !(total > 0)) return {};
  let left = Math.round(total * 100);
  ks.forEach((p, i) => {
    const c = i === ks.length - 1 ? left : Math.round((sh[p] / sum) * total * 100);
    left -= c;
    sh[p] = c / 100;
  });
  return sh;
}

// inicjały do kółek: pierwsza litera, a przy powtórce tyle liter, żeby się różniły
function rcptInitials(ppl) {
  const nm = ppl.map(p => String(p).replace(/^@/, "").toLowerCase());
  return nm.map((n, i) => {
    let k = 1;
    while (k < 3 && nm.some((o, j) => j !== i && o.slice(0, k) === n.slice(0, k))) k++;
    // te same trzy litery (np. test1, test2): pierwsza i ostatnia
    if (nm.some((o, j) => j !== i && o.slice(0, k) === n.slice(0, k))) return n.charAt(0).toUpperCase() + n.slice(-1);
    return n.charAt(0).toUpperCase() + n.slice(1, k);
  });
}

// podpina przycisk i listę pozycji; ppl = [] dla wyjazdu bez współdzielenia
function rcptWire(root, ppl) {
  const btn = root.querySelector("#rcbtn");
  if (!btn) return;
  const inp = root.querySelector("#rcfile"),
    list = root.querySelector("#rclist"),
    total = () => parseFloat(String($("qca").value).replace(",", "."));
  let items = [];
  const ini = rcptInitials(ppl);
  const num = v => Math.round((parseFloat(String(v).replace(",", ".")) || 0) * 100) / 100,
    money = v => v.toFixed(2).replace(".", ",");
  // suma pozycji inna niż kwota: rabat, napiwek albo błąd odczytu – zawsze to pokazujemy
  const check = () => {
    const el = list.querySelector(".rcwarn");
    if (!el) return;
    const sm = items.reduce((q, it) => q + it.a, 0),
      off = items.length > 0 && Math.abs(sm - total()) > 0.01;
    el.hidden = !off;
    el.textContent = off ? tr("Pozycje nie zgadzają się z kwotą, sprawdź z paragonem. Suma pozycji:") + " " + money(sm) : "";
  };
  const apply = () => {
    const blk = root.querySelector('.spblk[data-k="qc"]');
    if (!blk || ppl.length < 2) return;
    // pozycja bez nikogo jest wspólna: dzielą ją wszyscy
    const eff = items.map(it => ({ a: it.a, who: it.who.length ? it.who : ppl })),
      all = eff.every(it => it.who.length === ppl.length),
      sh = all ? {} : rcptShares(eff, total());
    blk.querySelector('.spm button[data-m="' + (all ? "eq" : "am") + '"]').click();
    blk.querySelectorAll(".spa").forEach(i => {
      i.value = sh[i.dataset.p] > 0 ? money(sh[i.dataset.p]) : "";
      i.dataset.auto = "";
    });
    blk._sum();
  };
  const changed = () => {
    apply();
    check();
  };
  const addRow = it => {
    const row = document.createElement("div");
    row.className = "rcit";
    row.innerHTML = `<div class="rchd"><input class="lin rcn" maxlength="60" placeholder="${esc(tr("Nazwa pozycji"))}" value="${esc(it.n)}"><input class="lin rca" inputmode="decimal" placeholder="0" aria-label="${esc(tr("Cena"))}" value="${it.a ? money(it.a) : ""}"><button type="button" class="rcx" aria-label="${esc(tr("Usuń pozycję"))}">×</button></div>${ppl.length > 1 ? `<div class="rcwho">${ppl.map((p, i) => `<button type="button" class="rcdot" style="--pc:${pc(p)}" data-p="${esc(p)}" title="@${esc(p)}" aria-label="@${esc(p)}">${esc(ini[i])}</button>`).join("")}<button type="button" class="rcall">${tr("Wszyscy")}</button></div>` : ""}`;
    const dots = [...row.querySelectorAll(".rcdot")],
      paint = () => {
        dots.forEach(d => d.setAttribute("aria-pressed", it.who.includes(d.dataset.p)));
        const all = row.querySelector(".rcall");
        if (all) all.setAttribute("aria-pressed", it.who.length === ppl.length);
      };
    dots.forEach(
      d =>
        (d.onclick = () => {
          const p = d.dataset.p;
          it.who = it.who.includes(p) ? it.who.filter(q => q !== p) : ppl.filter(q => q === p || it.who.includes(q));
          paint();
          apply();
        })
    );
    // „Wszyscy”: zaznacza wszystkich, a gdy już są – czyści, żeby łatwo wybrać jedną osobę
    if (dots.length)
      row.querySelector(".rcall").onclick = () => {
        it.who = it.who.length === ppl.length ? [] : ppl.slice();
        paint();
        apply();
      };
    paint();
    row.querySelector(".rcn").oninput = e => (it.n = e.target.value);
    row.querySelector(".rca").oninput = e => {
      it.a = Math.max(0, num(e.target.value));
      changed();
    };
    row.querySelector(".rcx").onclick = () => {
      items.splice(items.indexOf(it), 1);
      row.remove();
      changed();
    };
    list.querySelector(".rcrows").appendChild(row);
  };
  const show_ = found => {
    items = found.map(it => ({ n: it.n, a: it.a, who: [] }));
    list.innerHTML = `<div class="tflab">${tr(ppl.length > 1 ? "Kto się dokłada do czego" : "Pozycje z paragonu")}</div>${ppl.length > 1 ? `<div class="rchint">${tr("Pozycje bez zaznaczonej osoby dzielą wszyscy.")}</div>` : ""}<div class="rcwarn" role="alert" hidden></div><div class="rcrows"></div><button type="button" class="qcc rcadd">+ ${tr("Dodaj pozycję")}</button>`;
    items.forEach(addRow);
    list.querySelector(".rcadd").onclick = () => {
      const it = { n: "", a: 0, who: [] };
      items.push(it);
      addRow(it);
      changed();
    };
    changed();
  };
  btn.onclick = () => inp.click();
  $("qca").addEventListener("input", check);
  $("qca").addEventListener("change", () => {
    if (items.length) apply();
  });
  inp.onchange = async () => {
    const file = inp.files[0];
    if (!file) return;
    inp.value = "";
    btn.disabled = true;
    btn.textContent = "Czytam paragon…";
    let d = null;
    try {
      const img = await rcptImage(file),
        { data, error } = await Promise.race([
          store.sb.functions.invoke("paragon", { body: { image: img } }),
          new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 45000))
        ]);
      // kod odpowiedzi (albo nazwa błędu) w komunikacie, żeby było wiadomo, co zawiodło
      const why = error && ((error.context && error.context.status) || error.name || "?");
      d = error ? { error: "Nie udało się połączyć z funkcją paragon (czy jest wdrożona?). [" + why + "]" } : data;
    } catch (e) {
      d = { error: e && e.message === "timeout" ? "Odczyt trwa za długo. Spróbuj jeszcze raz albo wpisz kwotę ręcznie." : "Nie udało się odczytać zdjęcia." };
    }
    if (!btn.isConnected) return;
    btn.disabled = false;
    btn.innerHTML = IC.cam + " Skanuj paragon";
    if (!d || d.error) {
      alert((d && d.error) || "Nie udało się odczytać zdjęcia.");
      return;
    }
    $("qca").value = String(d.total).replace(".", ",");
    if (d.shop) $("qcw").value = d.shop;
    const sel = $("qccu"),
      cu = d.currency && cNorm(d.currency),
      opt = cu && [...sel.options].find(o => o.value === cu);
    if (opt) sel.value = cu;
    else if (cu) toast("Sprawdź walutę");
    $("qca").dispatchEvent(new Event("input", { bubbles: true }));
    sel.dispatchEvent(new Event("change"));
    show_(d.items);
  };
}
