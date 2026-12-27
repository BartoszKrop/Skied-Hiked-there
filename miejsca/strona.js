/* wspólny skrypt stron miejsc (miejsca/): źródło wejścia, „Też tu byłem” / „Planuję”, lubiane trasy, filtr trudności */
try {
  if (!localStorage.getItem("skibeen.src")) {
    var q = new URLSearchParams(location.search),
      s = q.get("utm_source") || q.get("src") || "";
    if (!s && document.referrer) {
      var h = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (h !== location.hostname) s = h;
    }
    localStorage.setItem("skibeen.src", (s || "bezposrednio").toLowerCase().slice(0, 40));
  }
} catch (e) {}
/* zapis robi aplikacja (markApply w 16h-wejscie.js), bo tylko ona zna dane z konta; sam link bez kliknięcia tutaj niczego nie zaznacza */
document.querySelectorAll(".mk").forEach(function (a) {
  a.addEventListener("click", function () {
    try {
      var b = a.parentNode.dataset;
      localStorage.setItem("skibeen.mark", JSON.stringify({ p: b.p, h: b.h || "", s: a.dataset.s }));
    } catch (e) {}
  });
});
/* trasy z największą liczbą serc zastępują najdłuższe, gdy ktoś jakąś polubił */
(function () {
  var box = document.getElementById("runs");
  if (!box) return;
  var N = JSON.parse(box.dataset.r),
    C = ["zielona", "niebieska", "czerwona", "czarna"];
  function draw(all) {
    var L = Object.keys(N)
      .map(function (k) {
        return { t: N[k], c: k.split("|").pop(), n: +all[box.dataset.p + "|" + k] || 0 };
      })
      .filter(function (x) {
        return x.n > 0;
      })
      .sort(function (a, b) {
        return b.n - a.n;
      })
      .slice(0, 3);
    if (!L.length) return;
    var l = box.querySelector(".top3");
    l.textContent = "";
    L.forEach(function (x) {
      var d = document.createElement("div");
      d.innerHTML = '<i class="bar"></i><b><span></span></b><em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.5 2.500 12 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z"/></svg></em>';
      if (C[x.c]) d.firstChild.classList.add("c" + x.c);
      d.children[1].insertBefore(document.createTextNode(x.t + " "), d.children[1].firstChild);
      d.children[1].lastChild.textContent = C[x.c] || "";
      d.lastChild.appendChild(document.createTextNode(x.n));
      l.appendChild(d);
    });
    box.querySelector("h2").textContent = "Najbardziej lubiane trasy";
  }
  addEventListener("load", function () {
    try {
      var c = JSON.parse(sessionStorage.getItem("skibeen.runfavs") || "null");
      if (c && Date.now() - c.at < 600000) return draw(c.n);
    } catch (e) {}
    fetch(box.dataset.u + "/rest/v1/rpc/get_run_favs", { method: "POST", headers: { "apikey": box.dataset.k, "Content-Type": "application/json" }, body: "{}" })
      .then(function (r) {
        return r.ok ? r.json() : {};
      })
      .then(function (n) {
        draw(n || {});
        sessionStorage.setItem("skibeen.runfavs", JSON.stringify({ at: Date.now(), n: n }));
      })
      .catch(function () {});
  });
})();
(function () {
  var b = document.querySelectorAll(".flt button");
  b.forEach(function (x) {
    x.onclick = function () {
      var f = x.getAttribute("data-f");
      b.forEach(function (y) {
        y.classList.toggle("on", y === x);
      });
      document.querySelectorAll("[data-grp]").forEach(function (g) {
        g.style.display = !f || g.getAttribute("data-grp") === f ? "" : "none";
      });
    };
  });
})();
/* okładka: góry albo mapa z numerami (mapa wczytuje się dopiero po stuknięciu) */
(function () {
  var b = document.querySelector(".mbt");
  if (!b) return;
  b.onclick = function () {
    var on = document.querySelector(".cov").classList.toggle("mapa");
    b.textContent = on ? "Góry" : "Mapa";
    b.setAttribute("aria-pressed", on);
  };
})();
/* opinie pod opisem: średnia, liczba ocen i do trzech najpopularniejszych opinii, zawsze bez nicku (prawne/index.html, pkt 11) */
(function () {
  var box = document.getElementById("ops"),
    OPINIE = true;
  if (!box) return;
  var D = box.dataset;
  function el(t, c, x) {
    var e = document.createElement(t);
    if (c) e.className = c;
    e.textContent = x || "";
    return e;
  }
  function draw(L) {
    var N = L.filter(function (x) {
        return D.i == null || +x.hike === +D.i;
      }),
      R = N.filter(function (x) {
        return +x.rating > 0;
      }),
      T = OPINIE
        ? N.filter(function (x) {
            return x.note;
          }).sort(function (a, b) {
            return b.likes - a.likes;
          })
        : [];
    if (!R.length && !T.length) return;
    var h = el("h2", "", T.length ? "Opinie" : "Oceny");
    if (R.length) {
      var s = R.reduce(function (a, x) {
          return a + +x.rating;
        }, 0) / R.length,
        n = R.length,
        d = n % 10,
        q = n % 100;
      h.appendChild(el("b", "", "★ " + s.toFixed(1).replace(".", ",")));
      h.appendChild(el("small", "", n + (n === 1 ? " ocena" : d > 1 && d < 5 && (q < 12 || q > 14) ? " oceny" : " ocen")));
    }
    box.appendChild(h);
    T.slice(0, 3).forEach(function (x) {
      var o = el("div", "op");
      o.appendChild(el("b", "", "Anonim"));
      if (+x.rating) o.appendChild(el("i", "", "★★★★★".slice(0, +x.rating)));
      o.appendChild(el("p", "", x.note));
      box.appendChild(o);
    });
    box.hidden = false;
  }
  addEventListener("load", function () {
    var ask = function (fn) {
      return fetch(D.u + "/rest/v1/rpc/" + fn, { method: "POST", headers: { "apikey": D.k, "Content-Type": "application/json" }, body: JSON.stringify({ pid: D.p }) });
    };
    /* funkcja bez nicków (social26.sql); gdy nie ma jej jeszcze w bazie: same oceny, bez treści */
    ask("get_public_opinions")
      .then(function (r) {
        if (r.ok) return r.json();
        OPINIE = false;
        return ask("get_hike_opinions").then(function (q) {
          return q.ok ? q.json() : [];
        });
      })
      .then(function (L) {
        draw(Array.isArray(L) ? L : []);
      })
      .catch(function () {});
  });
})();
