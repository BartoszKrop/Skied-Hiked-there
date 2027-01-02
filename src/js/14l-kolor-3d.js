/* ---------- kolor gór w 3D liczony przy rysowaniu ----------
   Teren w 3D MapLibre maluje raz na kafelek (tekstura 1024 px), a potem w każdej klatce tylko kładzie gotowe tekstury na siatce gór.
   Kolor ziemi nie trafia do tej dużej tekstury: dolicza go shader, który i tak rysuje siatkę. Dzięki temu fala koloru, stopniowe dochodzenie
   nowych kafelków i siła cieni to kilka liczb na klatkę, bez malowania czegokolwiek od nowa.
   Na kafelek są trzy tekstury: duża (MapLibre: woda, drogi, trasy, linie na przezroczystym tle), M (512 px: las, skała, cień, lód) i na czas
   fali B (512 px: płaska mapa pod spodem, żeby początek i koniec wyglądały dokładnie jak mapa bez 3D).
   COFNIĘCIE: M3F = false, wtedy działa dawne pokrycie (m3mKryt, m3mPokaz). To samo dzieje się samo, gdy shader się nie skompiluje albo
   w MapLibre brakuje którejś z prywatnych części. Przy podbiciu biblioteki sprawdzić, czy w 3D m3m.fala nie jest pusta.
   Stan: m3m.f = jak daleko zaszła fala (0–1), m3m.fala = wpięcia i tekstury bieżącego terenu, m3m.fc = skąd fala rusza */
const M3F = true,
  M3F_PX = 512, // bok tekstur M i B
  M3F_MS = 650, // fala, gdy wszystko jest już w pamięci
  M3F_MAX = 4000, // tyle najdłużej czeka na kafelki, potem domyka obraz z tym, co jest
  M3F_IN = 520; // tyle dochodzi kafelek, który wczytał się później
/* kolor od wysokości: liczony w punktach siatki, nie w każdym pikselu (przejścia są łagodne, więc wygląda tak samo) */
const M3F_WYS = `highp float m3w=v_m3.z*u_m3s.x;v_m3g=mix(u_m3h[0],u_m3h[1],clamp((m3w-0.45)/0.32,0.0,1.0));v_m3g=mix(v_m3g,u_m3h[2],clamp((m3w-0.77)/0.23,0.0,1.0));
v_m3g=mix(v_m3g,u_m3h[3],clamp((m3w-1.0)/0.16,0.0,1.0));v_m3g=mix(v_m3g,u_m3h[4],clamp((m3w-1.16)/0.16,0.0,1.0));v_m3g=mix(v_m3g,u_m3h[5],clamp((m3w-1.32)/0.29,0.0,1.0));`;
/* las, skała i lód z tekstury M; dopóki M3F_LAS jest puste, shader ich nie liczy */
const M3F_POKR = "vec3 c=smoothstep(0.25,0.75,m.rga)*u_m3l*(u_m3f.z*k.z);g=mix(mix(mix(g,u_m3c[0],c.x),u_m3c[1],c.y),u_m3c[2],c.z);";
/* zmiany w shaderze terenu; brak któregoś miejsca = błąd = dawne pokrycie */
function m3fShader(s) {
  const put = (at, txt) => {
    if (!s.includes(at)) throw new Error("3D: inny shader terenu");
    s = s.replace(at, () => txt);
  };
  if (s.includes("gl_Position")) {
    put(
      "in vec3 a_pos3d;",
      `in vec3 a_pos3d;uniform highp vec4 u_m3k[4];uniform highp vec4 u_m3p;uniform highp float u_m3g;out highp vec3 v_m3;out mediump vec4 v_m3k;out mediump vec2 v_m3s;out mediump vec3 v_m3g;uniform highp vec4 u_m3s;uniform highp vec3 u_m3h[6];
vec3 m3h(vec2 pos){vec2 q=(u_terrain_matrix*vec4(pos,0.0,1.0)).xy*u_terrain_dim+1.0;vec2 f=fract(q);float d=1.0/(u_terrain_dim+2.0);vec2 c=(floor(q)+0.5)*d;
float a=ele(c);float b=ele(c+vec2(d,0.0));float g=ele(c+vec2(0.0,d));float h=ele(c+vec2(d,d));
return vec3(mix(mix(a,b,f.x),mix(g,h,f.x),f.y),mix(b-a,h-g,f.y),mix(g-a,h-b,f.x));}`
    );
    /* v_m3s.x = cień z samej siatki (te same cztery odczyty wysokości): zastępuje dokładne cieniowanie, dopóki się nie wczyta;
       v_m3s.y = stromość (0–1): strome zbocza są ciemniejsze z każdej strony, a płaskie doliny i grzbiety zostają jasne, więc widać bryłę góry.
       Kafelek bez wysokości leży na poziomie środka mapy i stamtąd wyrasta: bez dziur i urwisk na brzegu */
    put(
      "float ele=get_elevation(a_pos3d.xy);",
      `vec2 m3t=a_pos3d.xy/8192.0;v_m3k=mix(mix(u_m3k[0],u_m3k[1],m3t.x),mix(u_m3k[2],u_m3k[3],m3t.x),m3t.y);
vec3 m3e=m3h(a_pos3d.xy);vec2 m3n=m3e.yz*u_m3g;v_m3s=vec2(dot(m3n,vec2(0.42,0.91)),length(m3n))/sqrt(1.0+dot(m3n,m3n));v_m3s.y=smoothstep(0.12,0.75,v_m3s.y);
v_m3=vec3(a_pos3d.xy*u_m3p.z+u_m3p.xy,m3e.x);${M3F_WYS}
float ele=mix(u_m3p.w,v_m3.z*u_terrain_exaggeration,smoothstep(0.0,1.0,v_m3k.x));`
    );
    return s;
  }
  /* o = duża tekstura, m = maski, k = dochodzenie kafelka (wysokości, cienie, pokrycie, to co na wierzchu).
     Fala rusza ze środka mapy, płynie dolinami i dopiero potem wchodzi na szczyty (q), a szum robi z jej brzegu plamę farby.
     Gdzie nie ma jeszcze wysokości, zostawia jasną podmalówkę, a właściwy kolor wychodzi spod niej później */
  put(
    "in float v_fog_depth;",
    `in float v_fog_depth;in highp vec3 v_m3;in mediump vec4 v_m3k;in mediump vec2 v_m3s;in mediump vec3 v_m3g;uniform sampler2D u_m3m;uniform sampler2D u_m3b;uniform sampler2D u_m3n;
uniform highp vec4 u_m3f;uniform float u_m3z;uniform highp vec4 u_m3s;uniform highp vec4 u_m3w;uniform highp vec3 u_m3h[6];uniform vec3 u_m3c[6];uniform vec3 u_m3l;
vec4 m3kolor(vec4 o,vec2 t){if (u_m3f.w < 0.5) return o;
highp float e=v_m3.z*u_m3s.x;vec4 m=texture(u_m3m,t);vec4 k=v_m3k;float w=1.0;float r=0.0;
if (u_m3w.w > 0.5) {
highp float d=length(v_m3.xy);float n=mix(textureLod(u_m3n,v_m3.xy*0.42+u_m3w.xy,0.0).r,textureLod(u_m3n,v_m3.xy*1.3-u_m3w.xy,0.0).r,0.34);
float q=0.78*d/(d+0.42)+0.16*clamp(0.3+(e-u_m3w.z)*0.8,0.0,1.0)+0.34*n*smoothstep(0.0,0.3,d);
float f=(1.0-pow(1.0-u_m3f.x,1.5))*1.41+0.03;w=smoothstep(q,q+0.15,f);r=smoothstep(q-0.1,q+0.03,f)*(1.0-smoothstep(q+0.03,q+0.2,f));
k=smoothstep(vec4(0.5*n),vec4(0.5*n+0.5),k);}
vec3 g=v_m3g;${Object.keys(M3F_LAS).length ? M3F_POKR : ""}
float s=mix(v_m3s.x,(m.b-0.502)*2.0,k.y);float i=max(s,0.0);float j=max(-s,0.0);
g=mix(g,u_m3c[4],i*(1.6-0.6*i)*u_m3s.z);g=mix(g,u_m3c[3],min(0.85,(j*(1.6-0.6*j)+u_m3z*v_m3s.y*(1.0-i))*u_m3s.y));
vec3 p=u_m3f.y > 0.5 ? texture(u_m3b,t).rgb : u_m3c[5];
g=mix(p,mix(mix(p,u_m3h[1],0.4),g,k.x),w)+r*u_m3s.w;
return vec4(o.rgb*k.w+(1.0-o.a*k.w)*g,1.0);}`
  );
  put("if (!u_is_globe_mode", "surface_color=m3kolor(surface_color,vec2(v_texture_pos.x,1.0-v_texture_pos.y));if (!u_is_globe_mode");
  return s;
}
/* shader i szum raz na mapę; program składa samo MapLibre, my tylko podmieniamy mu tekst */
function m3fProgram(map) {
  const p = map.painter,
    ctx = p.context,
    gl = ctx.gl;
  if (p.m3f) return p.m3f;
  const keep = p.cache,
    put = gl.shaderSource;
  let pr;
  p.cache = {};
  gl.shaderSource = (sh, txt) => put.call(gl, sh, m3fShader(txt));
  try {
    pr = p.useProgram("terrain");
  } finally {
    delete gl.shaderSource;
    p.cache = keep;
  }
  if (!pr.program || !pr.terrainUniforms) throw new Error("3D: inny program terenu");
  const at = {};
  ["k", "p", "g", "m", "b", "n", "f", "s", "w", "h", "c", "l", "z"].forEach(u => (at[u] = gl.getUniformLocation(pr.program, "u_m3" + u)));
  if (!at.f || !at.k) throw new Error("3D: shader bez zmian");
  return (p.m3f = { pr, at, szum: m3fTex(ctx, 128, gl.R8, gl.RED, m3fSzum(128), gl.REPEAT) });
}
/* łagodny szum bez szwów na brzegach, 0–255 */
function m3fSzum(N) {
  const a = new Float32Array(N * N),
    s = t => t * t * (3 - 2 * t),
    rnd = (i, j, q) => {
      const v = Math.sin((i % q) * 127.1 + (j % q) * 311.7 + q * 74.7) * 43758.5453;
      return v - Math.floor(v);
    };
  [4, 8, 16, 32].forEach((q, n) => {
    const o = [0.5, 0.3, 0.14, 0.06][n];
    for (let i = 0; i < N * N; i++) {
      const u = ((i % N) / N) * q,
        v = (Math.floor(i / N) / N) * q,
        x = Math.floor(u),
        y = Math.floor(v),
        fx = s(u - x),
        fy = s(v - y);
      a[i] += o * ((rnd(x, y, q) * (1 - fx) + rnd(x + 1, y, q) * fx) * (1 - fy) + (rnd(x, y + 1, q) * (1 - fx) + rnd(x + 1, y + 1, q) * fx) * fy);
    }
  });
  const lo = Math.min(...a),
    hi = Math.max(...a);
  return Uint8Array.from(a, v => ((v - lo) / (hi - lo)) * 255);
}
function m3fTex(ctx, px, fmt, base, data, wrap) {
  const gl = ctx.gl,
    x = gl.createTexture(),
    set = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v);
  ctx.activeTexture.set(gl.TEXTURE0);
  ctx.pixelStoreUnpackPremultiplyAlpha.set(false);
  ctx.pixelStoreUnpackFlipY.set(false);
  gl.bindTexture(gl.TEXTURE_2D, x);
  gl.texImage2D(gl.TEXTURE_2D, 0, fmt, px, px, 0, base, gl.UNSIGNED_BYTE, data);
  set(gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  set(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  set(gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE);
  set(gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
  return x;
}
/* lasy, skały i lodowce (m3las: "wood", m3skala: "rock", m3lod: "ice") są wyłączone: poszarpane plamy i drugi komplet kafelków do wczytania,
   a mapa ma być spokojna i płynna (decyzja właściciela). Gdyby wróciły: osobne źródło z tymi samymi kafelkami, więc przy wejściu w 3D podkład nie wczytuje się od nowa.
   Trafiają wyłącznie do tekstury M, kolor nadaje shader */
const M3F_LAS = {};
const m3fWarstwy = () =>
  MODE === "w"
    ? []
    : Object.entries(M3F_LAS).map(([id, k]) => ({
        id,
        type: "fill",
        source: "m3las",
        "source-layer": "landcover",
        minzoom: 11,
        filter: ["==", ["get", "class"], k],
        paint: { "fill-color": "#fff", "fill-antialias": false }
      }));
/* źródło dla lasów: czeka, aż podkład pobierze ten sam kafelek, i bierze go z pamięci przeglądarki (nic nie pobiera się dwa razy) */
function m3fZrodlo(map, st) {
  const o = map.getSource("omt") || {},
    url = o.tiles && o.tiles[0];
  if (!url || !maplibregl.addProtocol) return m3fZrodlo.s || { ...(st ? st.sources.omt : o.serialize()) };
  if (!m3fZrodlo.on) {
    m3fZrodlo.on = true;
    maplibregl.addProtocol("m3las", async (p, ac) => {
      const u = p.url.slice(8),
        [z, x, y] = u
          .match(/(\d+)\/(\d+)\/(\d+)\D*$/)
          .slice(1)
          .map(Number),
        czeka = () => {
          const m = ML && ML.style && ML.style.tileManagers.omt;
          return (
            !!m && m.getIds().some(i => (({ tileID: { canonical: c }, state }) => state === "loading" && c.z === z && c.x === x && c.y === y)(m.getTileByID(i)))
          );
        };
      for (let i = 0; i < 80 && !ac.signal.aborted && czeka(); i++) await new Promise(k => setTimeout(k, 50));
      const r = await fetch(u, { signal: ac.signal });
      if (!r.ok) throw Object.assign(new Error(r.status), { status: r.status });
      return { data: await r.arrayBuffer() };
    });
  }
  return (m3fZrodlo.s = { type: "vector", tiles: ["m3las://" + url], minzoom: o.minzoom, maxzoom: o.maxzoom });
}
/* włącza kolor z shadera na terenie, który mapa właśnie dostała; false = zostaje dawne pokrycie */
function m3fOn(map) {
  m3fOff(map);
  if (!M3F || m3fOn.bad || !map.terrain) return false;
  try {
    const p = map.painter,
      P = p.renderToTexture,
      st = map.style,
      L = map.getLayersOrder().map(id => st._layers[id]),
      pod = L.findIndex(l => /^water/.test(l.sourceLayer || "")),
      hs = st._layers.hs;
    if (!P.prepareForRender || !P.renderLayer || !P.getTexture || !P.pool || !p._renderTileClippingMasks || !p.drawFunctions.background)
      throw new Error("3D: inne rysowanie terenu");
    const F = {
      p,
      P,
      ...m3fProgram(map),
      kaf: new Map(),
      wolne: [],
      nr: new WeakMap(),
      n: 0,
      g: 0,
      cos: Math.cos((map.getCenter().lat * Math.PI) / 180),
      pusta: m3fTex(p.context, 1, p.context.gl.RGBA, p.context.gl.RGBA, Uint8Array.of(0, 0, 128, 0)),
      /* spód płaskiej mapy: w 3D zastępuje go kolor ziemi */
      dol: L.filter((l, i) => M3M_LINES.has(l.type) && !M3F_LAS[l.id] && (l === hs || i < pod || l.type === "background")),
      pal: m3Paleta(map.getCenter().lat, document.body.classList.contains("light"), MODE === "w")
    };
    F.bez = new Set([...F.dol.filter(l => l.type !== "background").map(l => l.id), ...Object.keys(M3F_LAS)]);
    /* cień z tego samego cieniowania co na płaskiej mapie (te same kafelki i policzone zbocza), tylko zapisany jako liczba: 0 ciemno, 1 blask */
    if (hs) {
      const jak = v => Object.create(hs, { paint: { value: { get: k => v[k] || hs.paint.get(k) } } }),
        mapa = { "hillshade-illumination-anchor": "map" }, // światło stoi przy obracaniu mapy
        kol = v => ({ values: [{ r: v, g: v, b: v, a: 1 }] }),
        v = {
          "hillshade-exaggeration": F.pal.rzezba,
          "hillshade-shadow-color": kol(0),
          "hillshade-highlight-color": kol(1),
          "hillshade-illumination-anchor": "map"
        };
      F.hs = jak(v);
      F.dol = F.dol.map(l => (l === hs ? jak(mapa) : l));
    }
    F.fbo = p.context.createFramebuffer(M3F_PX, M3F_PX, true, true);
    F.fbo.depthAttachment.set(p.context.createRenderbuffer(p.context.gl.DEPTH_STENCIL, M3F_PX, M3F_PX));
    m3fWepnij(map, F);
    m3m.fala = F;
    return true;
  } catch (e) {
    console.warn(e);
    m3fOn.bad = true;
    return false;
  }
}
/* wpięcia w rysowanie terenu: tylko na tym jednym obiekcie terenu, znikają razem z nim */
function m3fWepnij(map, F) {
  const { p, P } = F,
    st = map.style,
    draw = p.drawFunctions,
    prep = P.prepareForRender,
    lay = P.renderLayer,
    tex = P.getTexture,
    use = p.useProgram,
    rys = Object.getPrototypeOf(F.pr).draw,
    zyje = () => m3m.fala === F,
    /* błąd w środku rysowania: kolor wraca do dawnego sposobu, mapa rysuje dalej */
    safe = f => {
      try {
        f();
      } catch (e) {
        console.warn(e);
        m3fOn.bad = true;
        m3fOff(map);
        setTimeout(() => ML === map && map.terrain && m3mStare(map));
      }
    };
  /* warstwy spodu nie liczą się do dużych tekstur, więc zmiana ich kafelków nie każe malować ich od nowa */
  P.prepareForRender = function (s, z) {
    if (!zyje()) return prep.call(this, s, z);
    prep.call(this, { _order: s._order.filter(l => !F.bez.has(l)), _layers: s._layers, tileManagers: s.tileManagers }, z);
    F.gotowe = false;
    safe(() => m3fKafelki(map, F));
    if (!zyje()) prep.call(this, s, z);
  };
  P.renderLayer = function (l, o) {
    if (zyje() && !F.gotowe) {
      F.gotowe = true;
      safe(() => m3fMaluj(map, F));
      if (!zyje()) prep.call(this, map.style, map.transform.zoom);
    }
    return (zyje() && F.bez.has(l.id)) || lay.call(this, l, o);
  };
  P.getTexture = function (t) {
    F.teraz = F.kaf.get(t.tileID.key);
    return tex.call(this, t);
  };
  p.useProgram = function (n, ...a) {
    return n === "terrain" && zyje() ? F.pr : use.call(this, n, ...a);
  };
  /* tło w dużej teksturze zostaje przezroczyste */
  p.drawFunctions = { ...draw, background: (e, i, o, a, r) => (r.isRenderingToTexture && !F.swoje && zyje() ? 0 : draw.background(e, i, o, a, r)) };
  F.pr.draw = function (ctx, ...a) {
    ctx.program.set(this.program);
    m3fUniformy(map, F, ctx);
    return rys.call(this, ctx, ...a);
  };
  /* kafelki źródeł, z których nic nie ma w dużych teksturach (wysokości, cieniowanie, lasy, same punkty), i kafelki linii puste przed zmianą
     i po niej (wyciągi, szlaki spoza kadru) nie unieważniają ich */
  const cb = map._terrainDataCallback,
    tm = map.terrain.tileManager,
    pelny = t => Object.keys(t.buckets || {}).length > 0,
    byl = new WeakMap(),
    cicho = e => {
      const t = e.tile,
        s = e.sourceId;
      if (!st._order.some(id => st._layers[id].source === s && M3M_LINES.has(st._layers[id].type) && !F.bez.has(id))) return true;
      if (st.tileManagers[s].getSource().type !== "geojson") return false;
      const nic = !pelny(t) && !byl.get(t);
      byl.set(t, pelny(t));
      return nic;
    };
  Object.values(st.tileManagers).forEach(m =>
    m.getIds().forEach(i => {
      const t = m.getTileByID(i);
      if (t) byl.set(t, pelny(t));
    })
  );
  if (cb) {
    st.off("data", cb);
    map._terrainDataCallback = e => {
      if (e.dataType !== "source" || !e.tile || !cicho(e)) return cb(e);
      tm.freeRtt = () => {};
      try {
        cb(e);
      } finally {
        delete tm.freeRtt;
      }
    };
    st.on("data", map._terrainDataCallback);
  }
  F.wypnij = () => {
    ["prepareForRender", "renderLayer", "getTexture"].forEach(k => delete P[k]);
    delete p.useProgram;
    p.drawFunctions = draw;
    delete F.pr.draw;
  };
}
/* sprząta po sobie; mapa rysuje dalej po swojemu */
function m3fOff(map) {
  const F = m3m.fala;
  m3m.fala = null;
  if (!F) return;
  F.wypnij();
  const gl = F.p.context.gl;
  F.kaf.forEach(k => F.wolne.push(k.m, k.b));
  [...F.wolne, F.pusta].forEach(x => x && gl.deleteTexture(x));
  F.fbo.colorAttachment.set(null);
  F.fbo.destroy();
  if (map.terrain) map.terrain.tileManager.freeRtt();
}
/* co klatkę: które kafelki terenu widać, co już mają i jak daleko są w dochodzeniu (v). Postęp rogu (r) to najmniejszy postęp kafelków, które się
   w nim stykają, więc przejście jest ciągłe między sąsiadami i nie widać kwadratów */
function m3fKafelki(map, F) {
  const { P, kaf } = F,
    now = performance.now(),
    dt = F.ruch ? Math.min(100, now - F.t) : 16,
    krok = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : dt / M3F_IN,
    tms = map.style.tileManagers,
    skryte = !(m3m.f > 0) && !(m3m.k > 0), // jeszcze płasko i bez koloru: nic nie musi dochodzić
    ja = new Set(),
    stare = [...kaf.values()],
    /* czy źródło pokrywa cały kafelek terenu (sam, przodkiem albo kompletem potomków), a jak nie, to czy w ogóle jeszcze coś wczytuje */
    ma = (s, T) => {
      if (!tms[s]) return true;
      let a = 0;
      (P._coordsAscending[s][T.key] || []).forEach(c => (a += 4 ** -Math.max(0, c.canonical.z - T.canonical.z)));
      return a > 0.999 || tms[s].loaded();
    };
  /* lasy dopiero od zoomu 11: po przybliżeniu dochodzą od zera, tak jak spóźniony kafelek */
  const blisko = map.transform.zoom >= 11;
  if (blisko && F.blisko === false)
    kaf.forEach(k => {
      k.v[2] = k.c[2] = 0;
      for (let c = 0; c < 4; c++) k.r[c * 4 + 2] = 0;
    });
  F.blisko = blisko;
  F.t = now;
  F.ruch = false;
  let g = 0;
  P._renderableTiles.forEach(t => {
    const T = t.tileID,
      n = 2 ** T.canonical.z,
      d = map.terrain.getTerrainData(T).tile;
    let k = kaf.get(T.key);
    /* wysokości z kafelka dużo grubszego (zapamiętany z daleka) to jeszcze nie są góry */
    const jest = !!(d && d.dem) && T.canonical.z - d.tileID.canonical.z < 4;
    ja.add(T.key);
    const ok = [
      jest || tms[map.terrain.options.source].loaded(),
      !!F.hs && ma(F.hs.source, T),
      !blisko || ma("m3las", T),
      ma("omt", T) || !!(k && now - k.od > 1200)
    ];
    g += (2 * ok[0] + (ok[1] || !F.hs) + ok[2]) / 4;
    if (!k) {
      const x = T.canonical.x / n + T.wrap,
        y = T.canonical.y / n,
        s = 1 / n,
        e = 1e-9,
        /* to samo miejsce było już pomalowane w innym powiększeniu: bez ponownego dochodzenia */
        bylo = stare.filter(o => o.x < x + s - e && o.x + o.s > x + e && o.y < y + s - e && o.y + o.s > y + e);
      k = { T, x, y, s, od: now, r: new Float32Array(16), c: [0, 0, 0] };
      k.v = ok.map((o, i) => (o ? 1 : bylo.length ? Math.min(...bylo.map(b => b.v[i])) : 0));
      kaf.set(T.key, k);
    }
    /* ile metrów ma piksel wysokości; z daleka zbocza stromsze, tak jak w cieniowaniu MapLibre */
    k.g = jest ? (0.625 * 2 ** (0.3 * (14 - Math.min(12, T.canonical.z - 1))) * 2 ** d.tileID.canonical.z * d.dem.dim) / (40075016 * F.cos) : 0;
    ok.forEach((o, i) => {
      if (skryte)
        k.v[i] = i === 3 ? 1 : +o; // trasy i szlaki z płaskiej mapy zostają widoczne
      else if (o && k.v[i] < 1) {
        k.v[i] = Math.min(1, k.v[i] + krok);
        F.ruch = true;
      } else if (i < 3 && k.v[i] === 1 && k.c[i] < 1 && !F.pelne) {
        k.c[i] = Math.min(1, k.c[i] + krok / 2.5);
        F.ruch = true;
      }
    });
  });
  F.g = g / (P._renderableTiles.length || 1);
  stare.forEach(k => {
    if (ja.has(k.T.key)) return;
    F.wolne.push(...[k.m, k.b].filter(Boolean));
    kaf.delete(k.T.key);
  });
  const L = [...kaf.values()],
    pelne = (F.pelne = L.every(k => k.v.every(v => v === 1))), // spokój: shader pomija falę i dochodzenie
    e = 1e-9;
  L.forEach(k => {
    if (pelne) return k.r.fill(1);
    for (let c = 0; c < 4; c++) {
      const x = k.x + (c % 2) * k.s,
        y = k.y + (c >> 1) * k.s,
        q = L.filter(o => x > o.x - e && x < o.x + o.s + e && y > o.y - e && y < o.y + o.s + e);
      /* co już widać, nie blaknie, gdy obok wjeżdża nowy kafelek, a na spóźnionego sąsiada kafelek czeka najwyżej chwilę (c);
         linie na wierzchu patrzą tylko na swój */
      for (let i = 0; i < 3; i++) k.r[c * 4 + i] = Math.max(skryte ? 0 : k.r[c * 4 + i], k.c[i], Math.min(...q.map(o => o.v[i])));
      k.r[c * 4 + 3] = k.v[3];
    }
  });
  if (F.ruch) map.triggerRepaint();
}
/* małe tekstury kafelków, tylko gdy zmieniło się to, z czego powstają */
function m3fMaluj(map, F) {
  const { p, P } = F,
    st = map.style,
    ctx = p.context,
    z = map.transform.zoom,
    C = P._coordsAscending,
    fala = m3m.f < 1,
    /* odcisk zawartości: te same kafelki z tą samą treścią = nic do malowania */
    znak = (l, T) =>
      l.isHidden(z)
        ? "-"
        : !l.source
          ? ""
          : (C[l.source][T.key] || [])
              .map(c => {
                const t = st.tileManagers[l.source].getTile(c),
                  o = t && (t.dem || t.buckets);
                if (!o) return "";
                if (!F.nr.has(o)) F.nr.set(o, ++F.n);
                return c.key + ":" + F.nr.get(o);
              })
              .join(),
    /* sąsiad dołożył kafelkowi brzeg wysokości: poprawka jednego rzędu pikseli, wystarczy raz, gdy wszystko się uspokoi */
    brzegi = T =>
      (F.hs ? C[F.hs.source][T.key] || [] : []).reduce(
        (a, c) => a + Object.values((st.tileManagers[F.hs.source].getTile(c) || {}).neighboringTiles || {}).filter(b => b.backfilled).length,
        0
      ),
    now = performance.now(),
    tex = () => F.wolne.pop() || m3fTex(ctx, M3F_PX, ctx.gl.RGBA, ctx.gl.RGBA, null),
    CM = (F.cm ||= p.colorModeForRenderPass()),
    maluj = (k, x, tlo, W) => {
      F.fbo.colorAttachment.set(x);
      ctx.bindFramebuffer.set(F.fbo.framebuffer);
      ctx.viewport.set([0, 0, M3F_PX, M3F_PX]);
      ctx.clear({ color: tlo, stencil: 0 });
      p.currentStencilSource = undefined;
      W.forEach(([l, maska]) => {
        const c = l.source ? C[l.source][k.T.key] : [k.T];
        if (l.isHidden(z) || !c || !c.length) return;
        /* każda rzecz pisze tylko do swojej składowej tekstury */
        if (maska) p.colorModeForRenderPass = () => new CM.constructor(CM.blendFunction, CM.blendColor, maska);
        try {
          ctx.viewport.set([0, 0, M3F_PX, M3F_PX]);
          p._renderTileClippingMasks(l, c, true);
          p.renderLayer(p, st.tileManagers[l.source], l, c, { isRenderingToTexture: true, isRenderingGlobe: false });
        } finally {
          delete p.colorModeForRenderPass;
        }
      });
      F.mal = (F.mal || 0) + 1;
    },
    M = Object.keys(M3F_LAS)
      .map(id => [st._layers[id], [id === "m3las", id === "m3skala", false, id === "m3lod"]])
      .concat([[F.hs, [false, false, true, false]]])
      .filter(x => x[0]);
  F.swoje = true;
  try {
    F.kaf.forEach(k => {
      const a = M.map(([l]) => znak(l, k.T)).join("|"),
        n = brzegi(k.T);
      if (k.n !== n && k.fm === a && !k.po) {
        k.po = now + 300;
        setTimeout(() => m3m.fala === F && map.triggerRepaint(), 320);
      }
      if ((k.fm !== a && /:/.test(a)) || (k.po && now > k.po)) {
        maluj(k, (k.m ||= tex()), { r: 0, g: 0, b: 0.502, a: 0 }, M);
        Object.assign(k, { fm: a, n, po: 0 });
      }
      if (fala) {
        const b = F.dol.map(l => znak(l, k.T)).join("|");
        if (k.fb === b || !/:/.test(b)) return;
        maluj(
          k,
          (k.b ||= tex()),
          { r: 0, g: 0, b: 0, a: 0 },
          F.dol.map(l => [l])
        );
        k.fb = b;
      } else if (k.b) {
        F.wolne.push(k.b);
        k.b = k.fb = null;
      }
    });
  } finally {
    F.swoje = false;
    p.currentStencilSource = undefined;
  }
  /* zapas na kilka kafelków przy przesuwaniu, reszta pamięci wraca */
  if (!fala) F.wolne.splice(6).forEach(x => ctx.gl.deleteTexture(x));
}
/* liczby dla shadera, dla kafelka, który właśnie się rysuje */
function m3fUniformy(map, F, ctx) {
  const gl = ctx.gl,
    { at, pal, teraz: k } = F;
  if (!k || F.P._stacks.length > 1) return gl.uniform4f(at.f, 1, 0, 0, 0);
  const c = (m3m.fc ||= m3fSrodek(map));
  gl.uniform4f(at.f, m3m.f, k.b ? 1 : 0, Math.max(0, Math.min(1, (map.transform.zoom - 11) / 0.35)), 1);
  gl.uniform4fv(at.k, k.r);
  gl.uniform4f(at.p, (k.x - c.x) / c.r, (k.y - c.y) / c.r, k.s / 8192 / c.r, map.transform.elevation || 0);
  gl.uniform1f(at.g, k.g);
  gl.uniform4f(at.s, 1 / pal.las, pal.cien, pal.blask, pal.brzeg);
  gl.uniform4f(at.w, c.t * 0.03, c.t * 0.021, c.h / pal.las, m3m.f < 1 || !F.pelne ? 1 : 0);
  gl.uniform1f(at.z, pal.stok);
  gl.uniform3fv(at.h, pal.wys);
  gl.uniform3fv(at.c, pal.kol);
  gl.uniform3fv(at.l, pal.sily);
  [k.m || F.pusta, k.b || F.pusta, F.szum].forEach((x, i) => {
    ctx.activeTexture.set(gl.TEXTURE5 + i);
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.uniform1i(at["mbn"[i]], 5 + i);
  });
}
/* czy góry pod środkiem mapy są już wczytane */
function m3fJest(map) {
  const c = maplibregl.MercatorCoordinate.fromLngLat(map.getCenter());
  return !!m3m.fala && [...m3m.fala.kaf.values()].some(k => k.v[0] > 0 && c.x >= k.x && c.x <= k.x + k.s && c.y >= k.y && c.y <= k.y + k.s);
}
/* prawdziwa wysokość ziemi pod środkiem mapy (w trakcie wyrastania gór przewyższenie bywa zerem); 0 = jeszcze jej nie ma */
function m3fWys(map) {
  const T = map.terrain;
  if (!T) return 0;
  const x = T.exaggeration;
  T.exaggeration = 1;
  try {
    return T.getElevationForLngLatZoom(map.getCenter(), map.transform.tileZoom);
  } finally {
    T.exaggeration = x;
  }
}
/* skąd rusza fala: środek mapy, a jednostką jest pół wysokości ekranu; t = powolny dryf brzegu, gdy fala czeka */
function m3fSrodek(map) {
  const c = maplibregl.MercatorCoordinate.fromLngLat(map.getCenter());
  return {
    x: c.x,
    y: c.y,
    r: (map.getContainer().clientHeight || 600) / 2 / (512 * 2 ** map.getZoom()),
    t: 0,
    h: m3fWys(map)
  };
}
/* fala koloru: ekran ładowania w przenośni. Tempo bierze się z tego, co naprawdę się wczytało: wszystko w pamięci = M3F_MS i koniec, inaczej brzeg
   zwalnia, powoli faluje i rusza dalej z kolejnymi kafelkami; po M3F_MAX domyka obraz, a reszta dochodzi kafelek po kafelku.
   Ruch mapy jej nie zaczyna od nowa. na = 1 maluje, 0 zmywa (szybciej) */
function m3fFala(map, na, ok, po = 0) {
  if (!m3m.fala) return Promise.resolve();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    m3m.f = na;
    map.triggerRepaint();
    return Promise.resolve();
  }
  if (m3m.f === 0 || m3m.f === 1) m3m.fc = null;
  let last = performance.now() + po,
    v = 0,
    end = false;
  const t0 = last;
  return new Promise(res => {
    (function st() {
      const F = m3m.fala;
      if (!ok() || (!F && !m3m.styl)) return res();
      const t = performance.now();
      if (F && t > last) {
        const dt = Math.min(64, t - last) / 1000,
          c = (m3m.fc ||= m3fSrodek(map));
        last = t;
        if (na) {
          end = end || F.g === 1 || t - t0 > M3F_MAX;
          const pelna = 1000 / M3F_MS,
            cel = end ? pelna : Math.min(pelna, Math.max(0, 0.45 + 0.4 * F.g - m3m.f) * 1.8);
          v += (cel - v) * Math.min(1, dt / 0.11);
          m3m.f = Math.min(1, m3m.f + v * dt);
          if (!end) c.t += dt;
        } else m3m.f = Math.max(0, m3m.f - dt / 0.26);
        map.triggerRepaint();
      }
      if (m3m.f === na) return res();
      requestAnimationFrame(st);
    })();
  });
}
