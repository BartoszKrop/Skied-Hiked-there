/* Okno z trasą szlaku na małej mapie: geometria z API Waymarked Trails (relacja OSM, pole hike.rid), pobierana dopiero po kliknięciu „Pokaż trasę”. */
function trkLL(x, y){ if (Math.abs(x) <= 180 && Math.abs(y) <= 90) return [x, y]; const R = 6378137; return [x / R * 180 / Math.PI, (2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * 180 / Math.PI]; }
function trkLines(o, out){
  if (!o || typeof o !== "object") return out;
  if (Array.isArray(o)) { o.forEach(x => trkLines(x, out)); return out; }
  if (o.geometry && Array.isArray(o.geometry.coordinates)) { out.push(o.geometry.coordinates.map(c => trkLL(c[0], c[1]))); return out; }
  ["main", "ways", "route"].forEach(k => { if (o[k]) trkLines(o[k], out); });
  return out;
}
async function openTrack(rid, title){
  const ov = ovBox(), wmt = "https://hiking.waymarkedtrails.org/#route?id=" + encodeURIComponent(rid);
  ov.innerHTML = `<div class="card" style="max-width:640px"><h3>${esc(title)}</h3><div id="trkmap" style="height:min(62vh,520px);border-radius:12px;overflow:hidden;background:var(--bg2)"></div><div class="small" id="trkm" style="min-height:16px;margin:6px 0">Wczytuję trasę…</div><div style="display:flex;gap:8px"><a class="btn sm" target="_blank" rel="noopener" href="${wmt}" style="flex:1;text-align:center">Waymarked Trails ↗</a><button class="btn" id="lclose" style="flex:1">Zamknij</button></div></div>`;
  $("lclose").onclick = () => { try { closeAccount(); } catch (e) {} const o = $("acctov"); if (o) { o.style.display = "none"; o.classList.remove("in", "out"); } };
  const m = $("trkm");
  try {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
    const [st, j] = await Promise.all([mlStyle(), mlLoad().then(() => fetch("https://hiking.waymarkedtrails.org/api/v1/details/relation/" + encodeURIComponent(rid), {signal: ac.signal})).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })]);
    clearTimeout(tm);
    const lines = trkLines(j.route, []).filter(l => l.length > 1); if (!lines.length) throw new Error("brak geometrii");
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; lines.forEach(l => l.forEach(c => { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); }));
    if (!$("trkmap")) return;
    const map = new maplibregl.Map({container: "trkmap", style: st, bounds: [[x0, y0], [x1, y1]], fitBoundsOptions: {padding: 36}, attributionControl: {compact: true}, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 16});
    map.touchZoomRotate.disableRotation();
    map.on("load", () => {
      map.addSource("trk", {type: "geojson", data: {type: "Feature", geometry: {type: "MultiLineString", coordinates: lines}}});
      map.addLayer({id: "trk-c", type: "line", source: "trk", layout: {"line-cap": "round", "line-join": "round"}, paint: {"line-color": "#ffffff", "line-width": 7, "line-opacity": .85}});
      map.addLayer({id: "trk-l", type: "line", source: "trk", layout: {"line-cap": "round", "line-join": "round"}, paint: {"line-color": "#e8432e", "line-width": 4}});
      m.textContent = "Trasa: © OpenStreetMap, Waymarked Trails (OSM może różnić się od opisu szlaku).";
    });
  } catch (e) { m.textContent = "Nie udało się wczytać trasy (" + String((e && e.message) || e).slice(0, 60) + "). Otwórz ją w Waymarked Trails."; }
}
