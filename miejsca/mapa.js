(function(){
var box=document.getElementById("map");if(!box)return;
var D=JSON.parse(box.getAttribute("data-m")),C="https://cdn.jsdelivr.net/npm/maplibre-gl@5/dist/";
function load(){if(window.maplibregl)return Promise.resolve();return new Promise(function(ok,no){var l=document.createElement("link");l.rel="stylesheet";l.href=C+"maplibre-gl.css";document.head.appendChild(l);var s=document.createElement("script");s.src=C+"maplibre-gl.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function pin(cls,txt,lab){var e=document.createElement("div");e.className="pin "+cls;e.innerHTML="<i>"+txt+"</i>"+(lab?"<span>"+lab+"</span>":"");return e}
function go(){load().then(function(){
box.classList.add("on");
var pts=D.p.filter(function(p){return p.l}),all=pts.map(function(p){return p.l}).concat([D.h]);
var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;all.forEach(function(c){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1])});
var one=x1-x0<.01&&y1-y0<.01,m=new maplibregl.Map({container:"mapc",style:"https://tiles.openfreemap.org/styles/liberty",center:D.f||D.h,zoom:one?(D.z||11):9,attributionControl:{compact:false},cooperativeGestures:true,dragRotate:false,pitchWithRotate:false,maxZoom:16});
m.touchZoomRotate.disableRotation();m.addControl(new maplibregl.NavigationControl({showCompass:false}),"top-right");
if(!one&&!D.f)m.fitBounds([[x0,y0],[x1,y1]],{padding:{top:50,bottom:40,left:60,right:70},maxZoom:13,duration:0});
if(D.f)m.jumpTo({center:D.f,zoom:13});
new maplibregl.Marker({element:pin("hub","",D.hn)}).setLngLat(D.h).addTo(m);
var card=document.getElementById("mapcard"),pins=[];
function sel(p,e){pins.forEach(function(x){x.classList.toggle("sel",x===e)});if(!card||!p.u)return;card.innerHTML='<button type="button" class="mcx" aria-label="Zamknij">✕</button><b>'+p.i+". "+p.n+'</b><span class="mcm"><span class="tag '+p.c+'">'+(p.d||"")+'</span>'+(p.t?" · "+p.t:"")+'</span><a class="mcgo" href="'+p.u+'">Zobacz szlak →</a>';card.classList.add("on");card.querySelector(".mcx").onclick=function(){card.classList.remove("on");sel({},null)};m.easeTo({center:p.l,duration:350})}
pts.forEach(function(p){var e=pin((p.c||"")+(p.on?" on":""),p.i,p.on||D.f?p.n:"");if(p.u){e.style.cursor="pointer";e.title=p.n;e.onclick=function(ev){ev.stopPropagation();sel(p,e)}}pins.push(e);new maplibregl.Marker({element:e,anchor:"left",offset:[-12,0]}).setLngLat(p.l).addTo(m)});
}).catch(function(){box.querySelector(".mph").textContent="Nie udało się wczytać mapy."})}
if("IntersectionObserver"in window){var io=new IntersectionObserver(function(e){if(e[0].isIntersecting){io.disconnect();go()}},{rootMargin:"200px"});io.observe(box)}else go();
})();