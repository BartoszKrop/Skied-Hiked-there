/* jedna biblioteka mapy dla mapy i dla gór u góry strony (gora.js): własna kopia, ta sama co w aplikacji */
window.mapLib=function(){return mapLib.p=mapLib.p||(function(C){function add(t,o){return new Promise(function(ok,no){var e=document.createElement(t);for(var k in o)e[k]=o[k];e.onload=ok;e.onerror=no;document.head.appendChild(e)})}
/* mapa dopiero po swoim stylu: inaczej płótno bywa przesunięte */
return Promise.all([add("link",{rel:"stylesheet",href:C+".css"}),add("script",{src:C+".js"})])})("/lib/maplibre-gl-5.24.2")};
(function(){
var box=document.getElementById("map");if(!box)return;
var D=JSON.parse(box.getAttribute("data-m"));
function pin(cls,txt,lab){var e=document.createElement("div");e.className="pin "+cls;e.innerHTML="<i>"+txt+"</i>"+(lab?"<span>"+lab+"</span>":"");return e}
/* trasy narciarskie z tych samych plików co mapa w aplikacji (pistes/) */
function runs(m){
var R=Promise.all(D.c.map(function(k){return fetch("/pistes/"+k+".json").then(function(r){return r.ok?r.json():{r:[],l:[]}}).catch(function(){return{r:[],l:[]}})}));
function line(t,c,a){var o=[],x=0,y=0;for(var i=0;i<a.length;i+=2)o.push([(x+=a[i])/1e5,(y+=a[i+1])/1e5]);return{type:"Feature",properties:{t:t,c:c},geometry:{type:"LineString",coordinates:o}}}
m.on("load",function(){R.then(function(L){var F=[];L.forEach(function(j){j.l.forEach(function(a){F.push(line("l",0,a))});j.r.forEach(function(r){F.push(line("r",r[0],r[1]))})});
m.addSource("ps",{type:"geojson",data:{type:"FeatureCollection",features:F},attribution:"Trasy: © OpenStreetMap, OpenSkiMap"});
var rd={"line-cap":"round","line-join":"round"},w=function(a,b){return["interpolate",["linear"],["zoom"],9,a,14,b]},run=["==",["get","t"],"r"];
m.addLayer({id:"ps-l",type:"line",source:"ps",filter:["==",["get","t"],"l"],paint:{"line-color":"#4a5568","line-width":w(.5,1.6)}});
m.addLayer({id:"ps-c",type:"line",source:"ps",filter:run,layout:rd,paint:{"line-color":"#fff","line-width":w(2,6.5)}});
m.addLayer({id:"ps-r",type:"line",source:"ps",filter:run,layout:rd,paint:{"line-color":["match",["get","c"],0,"#2fae66",1,"#2b72e0",2,"#e0392f",3,"#1c2430","#8a93a3"],"line-width":w(1.1,4)}})})})}
function go(){mapLib().then(function(){
box.classList.add("on");
var pts=D.p.filter(function(p){return p.l}),all=pts.map(function(p){return p.l}).concat([D.h]);
var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;all.forEach(function(c){x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);y0=Math.min(y0,c[1]);y1=Math.max(y1,c[1])});
var one=x1-x0<.01&&y1-y0<.01,m=new maplibregl.Map({container:"mapc",style:"https://tiles.openfreemap.org/styles/liberty",center:D.f||D.h,zoom:one?(D.z||11):9,attributionControl:{compact:false},cooperativeGestures:true,dragRotate:false,pitchWithRotate:false,maxZoom:16});
m.touchZoomRotate.disableRotation();m.addControl(new maplibregl.NavigationControl({showCompass:false}),"top-right");
if(!one&&!D.f)m.fitBounds([[x0,y0],[x1,y1]],{padding:{top:50,bottom:40,left:60,right:70},maxZoom:13,duration:0});
if(D.f)m.jumpTo({center:D.f,zoom:13});
if(D.b)m.fitBounds(D.b,{padding:{top:34,bottom:34,left:24,right:44},maxZoom:14,duration:0});
if(D.c)runs(m);
new maplibregl.Marker({element:pin("hub","",D.hn)}).setLngLat(D.h).addTo(m);
var card=document.getElementById("mapcard"),pins=[];
function sel(p,e){pins.forEach(function(x){x.classList.toggle("sel",x===e)});if(!card||!p.u)return;card.innerHTML='<button type="button" class="mcx" aria-label="Zamknij">✕</button><b>'+p.i+". "+p.n+'</b><span class="mcm"><span class="tag '+p.c+'">'+(p.d||"")+'</span>'+(p.t?" · "+p.t:"")+'</span><a class="mcgo" href="'+p.u+'">Zobacz szlak →</a>';card.classList.add("on");card.querySelector(".mcx").onclick=function(){card.classList.remove("on");sel({},null)};m.easeTo({center:p.l,duration:350})}
pts.forEach(function(p){var e=pin((p.c||"")+(p.on?" on":""),p.i,p.on||D.f?p.n:"");if(p.u){e.style.cursor="pointer";e.title=p.n;e.onclick=function(ev){ev.stopPropagation();sel(p,e)}}pins.push(e);new maplibregl.Marker({element:e,anchor:"left",offset:[-12,0]}).setLngLat(p.l).addTo(m)});
}).catch(function(){box.querySelector(".mph").textContent="Nie udało się wczytać mapy."})}
function start(){if("IntersectionObserver"in window){var io=new IntersectionObserver(function(e){if(e[0].isIntersecting){io.disconnect();go()}},{rootMargin:"200px"});io.observe(box)}else go()}
/* najpierw reszta strony, potem mapa */
if(document.readyState==="complete")start();else addEventListener("load",start);
})();