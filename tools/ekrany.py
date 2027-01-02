# Zrzuty ekranów na sztucznych danych (atrapa Supabase, sieć zewnętrzna odcięta).
#   python3 tools/ekrany.py KATALOG [-m w,s] [-t light,dark] [-e lista,karta] [-l pl] [-r 390x800] [--audyt]
# Zapisuje KATALOG/arkusz-<tryb>-<motyw>-<nr>.png (stykówki po 12 ekranów) i pojedyncze pliki; --audyt wypisuje rozmiary pisma,
# rogi, za małe pola dotyku, za słaby kontrast i wystający tekst zamiast robić zrzuty.
import argparse, collections, functools, http.server, io, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = argparse.ArgumentParser()
A.add_argument("out"); A.add_argument("-m", default="w,s"); A.add_argument("-t", default="light,dark"); A.add_argument("-e", default="")
A.add_argument("-l", default="pl"); A.add_argument("-r", default="390x800"); A.add_argument("--audyt", action="store_true"); A.add_argument("-k", type=int, default=6, help="kolumny stykówki")
A.add_argument("--gosc", action="store_true", help="bez logowania")
A = A.parse_args()
VW, VH = map(int, A.r.split("x"))

MOCK = r"""
window.supabase={createClient(){
 const iso=k=>{const d=new Date();d.setDate(d.getDate()+k);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
 const st=(y,m,d,km,vm)=>({y,m,d,km,vm});
 const id=n=>(DATA.resorts.find(r=>r.n.includes(n))||{}).id;
 const V={},H={};
 [["Madonna","A",5,[st("2024","2",5,180,60),st("2026","1",4,150,64)]],["Ischgl","A",5,[st("2025","3",3,120,71)]],["Kasprowy","S",4,[st("2026","2",1,22,58)]],["Livigno","B",4,[st("2023","1",6,200,62)]],["Szczyrk","C",3,[st("2025","1",2,40,55),st("2026","12",1,18,52)]]].forEach(([n,t,r,s])=>{const i=id(n);if(i)V[i]={s:"v",stays:s,r,t,n:n=="Madonna"?"Świetne trasy, dobre schroniska.":""}});
 [["Zermatt",1],["Sölden",2]].forEach(([n,p])=>{const i=id(n);if(i)V[i]={s:"p",pr:p,pd:"2027-02",stays:[]}});
 H["h-zakopane"]={s:"v",stays:[st("2025","8",4)],r:5,done:{0:1,2:1,3:1},hp:{4:1},ht:{0:"A",2:"S",3:"B"},hd:{0:"2025-08-02",2:"2025-08-04"}};
 H["h-karpacz"]={s:"v",stays:[st("2024","7",2)],r:4,done:{0:1,1:1},ht:{0:"B"},hd:{0:"2024-07-11"}};
 H["h-grindelwald"]={s:"p",pr:1,stays:[],hp:{0:1,1:1}};
 const F={ania:{visits:V,hvisits:H},marek:{visits:{[id("Ischgl")]:{s:"v",stays:[st("2025","2",4,160,66)],r:4}},hvisits:{"h-zakopane":{s:"v",done:{0:1},stays:[]}}}};
 const now=new Date().toISOString();
 const MD=()=>MODE,PL=()=>MODE=="w"?id("Madonna"):"h-zakopane";
 const trips=()=>{const T=["w","s"].map(m=>{const old=MODE;try{setMode0(m);const t=tourDemo();t.id="t-"+m;t.name=m=="w"?"Dolomity z ekipą":"Tatry w długi weekend";t.owner_name="bartek";t.members=["ania","marek"];const s=JSON.stringify(t).replace(/test1/g,"bartek").replace(/test2/g,"ania").replace(/test3/g,"marek");return JSON.parse(s)}finally{setMode0(old)}});T.forEach(t=>{delete t.demo;t.shared=false});return T};
 const setMode0=m=>{MODE=m;R=m=="w"?WINTER.R:SUMMER.R;byId=m=="w"?byIdW:byIdS};
 let prof;
 const T={
  profiles:()=>prof||(prof={data:{visits:V,hvisits:H,friends:[],trips:trips(),packs:[{id:"pk1",name:"Narty 5 dni",items:[{id:"a",n:"Kask",ok:true},{id:"b",n:"Gogle",ok:false}]}]},updated_at:now,username:"bartek",is_public:true,show_notes:true}),
  friend_requests:()=>[["bartek","ania"],["bartek","marek"],["ania","bartek"]].map(([a,b],i)=>({id:i,from_name:a,to_name:b,status:"accepted",created_at:now})).concat([{id:9,from_name:"kasia_gory",to_name:"bartek",status:"pending",created_at:now}]),
  notifications:()=>[{id:1,kind:"follow",ref:"ania",text:"@ania obserwuje Cię",read:false,created_at:now},{id:2,kind:"trip_item",ref:"t-w",text:"@marek dodał miejsce do wyjazdu Dolomity z ekipą",read:true,created_at:now}]};
 const RP={
  get_friend_profiles:()=>Object.fromEntries(Object.entries(F).map(([k,d])=>[k,{h:"x",d}])),
  get_friend_profile:()=>Object.assign({username:"ania",is_public:true,show_notes:true},F.ania),
  get_follow_counts:()=>({followers:12,following:8,is_public:true}),
  get_follow_list:()=>[{username:"marek"},{username:"ania"}],
  suggest_friends:()=>[{username:"tomek_ski",via:["ania"]}],find_users:()=>[{username:"tomek_ski"}],
  get_place_ratings:a=>(a.md=="w"?Object.keys(V):Object.keys(H)).map((p,i)=>({place_id:p,avg_rating:4.6-i*.2,n:14-i})),
  get_place_comment_counts:a=>(a.md=="w"?Object.keys(V):Object.keys(H)).map((p,i)=>({place_id:p,n:5-i})),
  get_hike_ratings:()=>[0,1,2,3].map(i=>({place_id:"h-zakopane",hike:i,avg_rating:4.8-i*.2,n:9-i})),
  get_community_stats:a=>(a.md=="w"?Object.keys(V):Object.keys(H)).map((p,i)=>({place_id:p,visited:20-i*2,planned:6})),
  get_community_pies:()=>[],get_hike_stats:()=>[0,1,2,3].map(i=>({place_id:"h-zakopane",hike:i,visited:14-i,planned:3})),
  get_community_km:()=>Object.keys(V).map((p,i)=>({place_id:p,km:2400-i*300,n:9})),
  get_place_opinions:()=>[{author:"ania",username:"ania",rating:5,note:"Długie, szerokie trasy i mało kolejek w tygodniu.",likes:3,liked:false,updated_at:now},{author:"marek",username:"marek",rating:4,note:"Drogo, ale warto.",likes:1,liked:true,updated_at:now}],
  get_hike_opinions:()=>[{author:"ania",username:"ania",hike:0,rating:5,note:"Najlepiej wyjść przed siódmą, potem robi się tłoczno.",likes:4,liked:false},{author:"x1",username:null,hike:0,rating:4,note:"Długo, ale widoki wynagradzają.",likes:1,liked:false},{author:"x2",username:"tomek_ski",hike:2,rating:4,note:"Spokojny spacer na pół dnia.",likes:2,liked:false}],get_place_cat_ratings:()=>[],get_run_favs:()=>[],nick_free:()=>true,
  list_outings:()=>[{id:"o1",place_id:PL(),hike:MODE=="s"?"Rysy":"",day:iso(4),owner_name:"ania",cnt:2,lim:4,join_mode:"open",descr:"Spokojne tempo, start rano.",mine:false,my_status:""},{id:"o2",place_id:PL(),hike:MODE=="s"?"Morskie Oko":"",day:iso(9),owner_name:"bartek",cnt:1,lim:3,join_mode:"approval",descr:"",mine:true,my_status:""}]};
 const q=(n)=>{let one=false,ins=null;const p=new Proxy(function(){},{get(_,k){if(k=="then"){let d=T[n]?T[n]():[];if(n=="notifications"&&ins!=null)d=d.filter(x=>x.read===ins);if(one&&Array.isArray(d))d=d[0]||null;else if(!one&&d&&!Array.isArray(d))d=[d];const r=Promise.resolve({data:d,error:null});return r.then.bind(r)}if(k=="catch"||k=="finally"){return()=>p}return(...a)=>{if(k=="single"||k=="maybeSingle")one=true;if(k=="eq"&&a[0]=="read")ins=a[1];return p}}});return p};
 const ses=window.__GOSC?null:{user:{id:"u1",email:"test@example.com",created_at:"2024-01-01T00:00:00Z",user_metadata:{nick:"bartek"}}};
 const ch={on(){return ch},subscribe(){return ch},unsubscribe(){},send(){},track(){}};
 return{from:q,rpc:(n,a)=>Promise.resolve(RP[n]?{data:RP[n](a||{}),error:null}:{data:null,error:null}),channel:()=>ch,removeChannel(){},
  auth:{getSession:async()=>({data:{session:ses}}),getUser:async()=>({data:{user:ses&&ses.user}}),onAuthStateChange(f){setTimeout(()=>f("INITIAL_SESSION",ses),50);return{data:{subscription:{unsubscribe(){}}}}},signOut:async()=>({})},storage:{from:()=>({})},functions:{invoke:async()=>({data:null,error:null})}}}};
"""
PLACE = "(MODE=='w'?R.find(r=>r.n.includes('Madonna')):byId['h-zakopane'])"
CLOSE = "try{ddClose()}catch(e){}try{closeSheet()}catch(e){}try{closeAccount()}catch(e){}try{$('shareov').style.display='none'}catch(e){}document.querySelectorAll('#appdlg,.ghost,#wpick').forEach(e=>e.remove());"
KOSZTY = "show('wyjazdy');tripOpen='t-'+MODE;TRIPS.find(t=>t.id==tripOpen).shared=true;tripTab='k';costEditId=null;renderTrips();$('v-wyjazdy').scrollTop=0;"
S = [  # nazwa, kod, ewentualnie tylko jeden tryb
    ("mapa", "show('mapa')"), ("zrodla", "show('mapa');openMapSources()"), ("tutaj", "show('mapa');ME=MODE=='w'?{x:R.find(r=>r.n.includes('Madonna')).x,y:R.find(r=>r.n.includes('Madonna')).y}:{x:19.98,y:49.27};meMark();mePanel()"), ("filtry", "try{meClose()}catch(e){}show('mapa');openMapFilters()"),
    ("lista", "show('lista')"), ("lista-filtry", "show('lista');openMapFilters()"), ("lista-kraje", "show('lista');document.querySelectorAll('.lcc')[1]&&document.querySelectorAll('.lcc')[1].click()"), ("lista-cele", "show('lista');document.querySelector('#lview [data-v=h]').click()", "s"),
    ("ranking", "show('ranking');$('v-ranking').scrollTop=0"), ("ranking-moje", "RKWHO='me';show('ranking');renderRank()"), ("ranking-moje2", "rkPick(MODE=='w'?'groups':'stamps')"), ("ranking3", "RKWHO='all';renderRank()"), ("ranking2", "$('v-ranking').scrollTop=700"), ("staty", "DN.v='list';STSEL[MODE]=null;show('statystyki');$('v-statystyki').scrollTop=0"), ("staty-kal", "DN.v='cal';STSEL[MODE]='all';renderStats()"), ("staty-mapa", "DN.v='map';renderStats()"), ("staty-rok", "DN.v='list';STSEL[MODE]=null;renderStats();dnYears()"), ("ksiazeczka", "show('ksiazka')", "s"), ("ksiazeczka-tatry", "KSK.k='ktt';renderBook()", "s"), ("staty2", "show('statystyki');$('v-statystyki').scrollTop=600"), ("staty3", "$('v-statystyki').scrollTop=1300"),
    ("tier", "show('tier');$('v-tier').scrollTop=0"), ("tier2", "$('v-tier').scrollTop=9999"),
    ("wyjazdy", "show('wyjazdy');tripOpen=null;renderTrips()"), ("wyjazd", "show('wyjazdy');tripOpen='t-'+MODE;renderTrips()"),
    ("wyjazd2", "$('v-wyjazdy').scrollTop=700"), ("wyjazd3", "$('v-wyjazdy').scrollTop=1500"), ("wyjazd4", "$('v-wyjazdy').scrollTop=2300"),
    ("wyjazd-prop", "show('wyjazdy');tripOpen='t-'+MODE;TRIPS.find(t=>t.id==tripOpen).shared=true;cmOpen.clear();renderTrips();document.querySelector('.pday.t0 .pitb').click();document.querySelector('.pday.t0').scrollIntoView()"), ("wyjazd-cel", "show('wyjazdy');tripOpen='t-'+MODE;TRIPS.find(t=>t.id==tripOpen).shared=true;cmOpen.clear();renderTrips();$('v-wyjazdy').scrollTop=0;document.querySelector('.pday .pitb').click()"), ("wyjazd-edycja", "cmOpen.clear();openTripEdit(TRIPS.find(t=>t.id=='t-'+MODE))"), ("wyjazd-dzien", "openTripAdd(TRIPS.find(t=>t.id=='t-'+MODE),1)"),
    ("wyjazd-przed", "show('wyjazdy');tripOpen='t-'+MODE;{const t=TRIPS.find(t=>t.id==tripOpen);const f=k=>isoDay(new Date(Date.now()+k*864e5));t.demo=0;t.shared=true;t.from=f(3);t.to=f(5);}tripTab='p';renderTrips();$('v-wyjazdy').scrollTop=0"), ("wyjazd-dzis", "show('wyjazdy');tripOpen='t-'+MODE;{const t=TRIPS.find(t=>t.id==tripOpen);const f=k=>isoDay(new Date(Date.now()+k*864e5));t.demo=0;t.shared=true;t.from=f(-1);t.to=f(1);}tripTab='p';renderTrips();$('v-wyjazdy').scrollTop=0"), ("wyjazd-po", "show('wyjazdy');tripOpen='t-'+MODE;{const t=TRIPS.find(t=>t.id==tripOpen);const f=k=>isoDay(new Date(Date.now()+k*864e5));t.demo=0;t.shared=true;t.from=f(-4);t.to=f(-2);}tripTab='p';renderTrips();$('v-wyjazdy').scrollTop=0"), ("wyjazd-gdzie", "finishTrip(TRIPS.find(t=>t.id=='t-'+MODE));setTimeout(()=>document.querySelector('#appdlg [data-a=ok],#appdlg .pri')?.click(),200)"), ("wyjazd-obraz", "tripImage(TRIPS.find(t=>t.id=='t-'+MODE))"), ("wyjscie-szybkie", "outQuick(MODE=='w'?R.find(r=>r.n.includes('Madonna')).id:'h-zakopane',MODE=='w'?'':2)"), ("wyjscia-puste", "show('wyjscia');setTimeout(()=>{OUT.tk++;OUT.list=[];renderOutings()},400)"), ("pakowanie-puste", "PACKS.length=0;packOpen=null;show('pakowanie');renderPacks(true)"),
    ("okladka", "openTripCover(TRIPS.find(t=>t.id=='t-'+MODE))"),
    ("pakowanie", "packOpen=null;show('pakowanie')"), ("pakowanie-nowa", "show('pakowanie');($('pknew0')||document.querySelector('#v-pakowanie .pkpre,#v-pakowanie [data-pre]')||{click(){}}).click()"), ("pakowanie-lista", "MODE=='w'&&PACKS.push({id:'pw',mode:'w',name:'Narty 5 dni',items:['Kask','Gogle','Rękawice'].map((n,i)=>({id:'i'+i,n,ok:!i}))});packOpen=MODE=='w'?'pw':'pk1';show('pakowanie')"),
    ("wyjscia", "show('wyjscia');loadOutings()"), ("wyjscie-nowe", "show('wyjscia');outForm()"), ("wyjscie", "outOpen(OUT.list[1])"),
    ("niska", f"show('mapa');mapOpen({PLACE}.id)"), ("niska-nowa", "show('mapa');mapOpen(MODE=='w'?R.find(r=>r.n.includes('Zermatt')).id:'h-garmisch')"), ("niska-punkt", "show('mapa');mapOpen('h-zakopane',2)", "s"),
    ("karta", f"show('mapa');openSheet({PLACE}.id)"), ("karta2", "$('sheet').scrollTop=620"), ("karta3", "$('sheet').scrollTop=1400"),
    ("niska-kiedy", "show('mapa');mapOpen(MODE=='w'?R.find(r=>r.n.includes('Zermatt')).id:'h-zakopane',MODE=='w'?null:5);setTimeout(()=>document.querySelector('#lowc .lwb [data-s=v]').click(),300)"), ("karta-nowa", "openSheet(MODE=='w'?R.find(r=>r.n.includes('Zermatt')).id:'h-garmisch')"),
    ("szlak", "openSheet('h-zakopane');setTimeout(()=>{try{trvOpen('h-zakopane',2)}catch(e){}},200)", "s"),
    ("edycja", f"openEditPlace({PLACE})"), ("dodaj", "MODE=='w'?openSuggest(''):openAddSummer('')"),
    ("dialog", "void appConfirm('Usunąć ten wyjazd?')"),
    ("ustawienia", "openAccount()"), ("ustawienia-wyglad", "openAccount();setGo('look')"), ("ustawienia-konto", "openAccount();setGo('acc')"), ("ustawienia-dane", "openAccount();setGo('data')"), ("ustawienia-pomoc", "openAccount();setGo('help')"), ("ustawienia-mapa", "openAccount();setGo('map')"), ("ustawienia-jezyk", "openAccount();setGo('lang')"),
    ("znajomi", "openFriends()"), ("plus", "actSet('t-'+MODE);show('mapa');updateFab();$('fabx').click();actSet('')"), ("plus-wyjazd", "show('wyjazdy');tripOpen='t-'+MODE;renderTrips();$('fabx').click()"), ("osoba", "openPerson('ania')"), ("skrzynka", "closePerson();openInbox()"),
    ("karta-menu", f"show('mapa');openSheet({PLACE}.id);setTimeout(()=>$('hgear').click(),500)"), ("lista-wybor", "show('lista');[...document.querySelectorAll('#v-lista .ddb')].find(b=>b.offsetParent&&b.textContent.includes(MODE=='w'?'Krajami':'Krajami')||0)?.click()"), ("wizyta", f"show('mapa');openSheet({PLACE}.id);setTimeout(()=>document.querySelector('#sheet .sgear,#sheet .nedit')?.click(),500)"), ("wyjazd-dol", "show('wyjazdy');tripOpen='t-'+MODE;cmOpen.clear();renderTrips();$('v-wyjazdy').scrollTop=9999"), ("szlak-menu", "openSheet('h-zakopane');setTimeout(()=>{const h=document.querySelector('#sheet .hkhead');h&&h.click();setTimeout(()=>{document.querySelector('#sheet .hike.op,#sheet .hkgear')?.scrollIntoView();document.querySelector('#sheet .hkgear')?.click()},250)},300)", "s"), ("waluty", KOSZTY + "document.querySelector('.tfx').open=true;document.querySelector('.tfx').scrollIntoView()"),
    ("szybko", "openQuickVisit()"), ("import", "openHealthImport()"), ("ai", "openAi()"), ("ai-trasa", "const r=byIdS['h-zakopane'];AI.chat=[{me:true,t:'Ułóż trasę'},Object.assign({me:false,t:'Start w Kuźnicach.'},{route:{rid:r.id,keys:rtPool(r).slice(0,4).map(x=>x.k),skipped:[],hours:5.5,name:'Pętla'}})];openAi()"), ("ai-wyjscie", "AI.chat=[{me:true,t:'Zrób wyjście'},{me:false,t:'Sprawdź dane.',out:aiParseOut('OUT: '+JSON.stringify({mode:MODE,place:MODE=='w'?R.find(r=>r.n.includes('Madonna')).n:byIdS['h-zakopane'].n,hike:MODE=='w'?'':byIdS['h-zakopane'].hikes[2].n,date:isoDay(new Date(Date.now()+4e8)),people:4})).out}];openAi()"), ("ai-braki", "AI.chat=[{me:true,t:'Zrób wyjście'},{me:false,t:'Sprawdź dane.',out:aiParseOut('OUT: {\"mode\":\"s\",\"place\":\"Nibylandia\",\"hike\":\"X\",\"date\":\"2020-01-01\",\"people\":900}').out}];openAi()"), ("blad", "openBugReport()"),
    ("skipass", f"localStorage.setItem('skibeen.sheetview','skipass');openSheet({PLACE}.id);localStorage.removeItem('skibeen.sheetview')"), ("koszty", KOSZTY), ("koszty2", "document.querySelectorAll('.kzd').forEach(e=>e.open=true);document.querySelector('.kzx .kzm').click();$('tsn').value='Kawa';$('tsn').oninput();$('v-wyjazdy').scrollTop=600"), ("koszty3", "$('v-wyjazdy').scrollTop=1500"),
    ("koszty-edycja", KOSZTY + "document.querySelector('.kzx .kzm').click();document.querySelector('.kzo .tced')?.click()"), ("koszt", KOSZTY + "$('kadd').click()"), ("kupic", KOSZTY + "openQuickShop(TRIPS.find(t=>t.id==tripOpen))"),
    ("trasa", "rtBuild(byId['h-zakopane'],rtPool(byId['h-zakopane']).slice(0,3).map(x=>x.k))", "s"), ("trasa-widok", "rtView(byId['h-zakopane'],'',{draft:{p:rtPool(byId['h-zakopane']).slice(0,4).map(x=>x.k)}})", "s"), ("mapa-szlakow", "openHubMap(byId['h-zakopane'])", "s"),
    ("trasa-ukladanie", "show('mapa');TR={r:byId['h-zakopane'],p:['Morskie Oko','Czarny Staw pod Rysami','Rysy'].map(n=>rtPool(byId['h-zakopane']).find(x=>x.n.startsWith(n)).k),h:[]};trBar()", "s"), ("trasa-bylem", "document.querySelector('#trsh [data-s=v]').click()", "s"), ("trasa-zapisana", "$('rtok').click()", "s"),
    ("snieg", "show('mapa');R.forEach((r,i)=>WXA['w:'+r.id]={d:(i*37)%240,s:[(i*13)%60],p:[],c:[]});setView('z')", "w"), ("snieg-spadnie", "show('mapa');snowMode||setView('z');document.querySelector('.legend [data-sk=s]').click()", "w"),
    ("cel-komentarze", KOSZTY.replace("tripTab='k'", "tripTab='p';cmOpen.clear()") + "TRIPS.find(t=>t.id==tripOpen).items[0].cm=[{u:'ania',t:'Weźmy ten dłuższy wariant.'},{u:'bartek',t:'Pasuje.'}];renderTrips();document.querySelector('.pday .pitb').click();$('v-wyjazdy').scrollTop=380"),
    ("uczestnicy", "const t=TRIPS.find(t=>t.id=='t-'+MODE);t.shared=true;t.owner=store.uid;t.invite='abc';openTripShare(t)"),
    ("wydatek-otwarty", KOSZTY + "[...document.querySelectorAll('.kzx .kzm')].pop().click();$('v-wyjazdy').scrollTop=300"),
    ("data", "openTripEdit(TRIPS.find(t=>t.id=='t-'+MODE));setTimeout(()=>document.querySelector('#acctov .ddb').click(),300)"),
    ("wyjscie-czat", "show('wyjscia');ovBox().innerHTML=outDetail({id:'o9',place_id:MODE=='w'?R.find(r=>r.n.includes('Madonna')).id:'h-zakopane',hike:'',day:isoDay(new Date(Date.now()+4e8)),lim:4,mine:true,owner_name:'bartek',descr:'Spokojne tempo.'},[{username:'bartek',user_id:'u1',status:'joined'},{username:'marek',user_id:'u3',status:'requested'}],'⏰ 08:30 · Parking',[{user_id:'u2',username:'ania',txt:'Biorę termos.'}],true)"),
    ("szlak-otwarty", "show('mapa');openSheet('h-zakopane');setTimeout(()=>{document.querySelectorAll('#sheet .hkhead')[2].click();setTimeout(()=>document.querySelector('#sheet .hike.op').scrollIntoView(),300)},300)", "s"),
    ("notatka-karty", f"show('mapa');openSheet({PLACE}.id);setTimeout(()=>document.querySelector('#sheet .nview .nedit')?.click(),300)"),
    ("udostepnij", "show('statystyki');openShare(MODE=='w'?'gory':'map',MODE=='w'?STM.per:null)"),
    ("poradnik", "startTour(true)"), ("pierwsze", "wpPlaces()"), ("pierwsze-3", "wpPlaces();document.querySelectorAll('.wpi').forEach((b,i)=>i<3&&b.click())"),
]
AUD = r"""()=>{const o={fs:{},br:{},tap:{},con:{},over:{},pri:[]};
const P=c=>{const m=c.match(/[\d.]+/g)||[0,0,0,0];return[+m[0],+m[1],+m[2],m[3]===undefined?1:+m[3]]},L=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
const nm=e=>{let s=e.tagName.toLowerCase()+(e.id?"#"+e.id:"")+(typeof e.className=="string"&&e.className?"."+e.className.trim().split(/\s+/).join("."):"");return s},pn=e=>(e.parentElement?nm(e.parentElement)+">":"")+nm(e);
const top=(e,r)=>{const x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)return false;const t=document.elementFromPoint(x,y);return t&&(e.contains(t)||t.contains(e))};
document.querySelectorAll("body *").forEach(e=>{if(e.closest("svg")&&e.tagName!="svg")return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const c=getComputedStyle(e);if(c.visibility=="hidden"||!top(e,r))return;
 const t=[...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim());
 if(t||/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)){const k=parseFloat(c.fontSize);(o.fs[k]=o.fs[k]||new Set).add(pn(e))}
 const b=c.borderTopLeftRadius;if(b!="0px"){const v=parseFloat(b);if(!(b.includes("%")||v*2>=Math.min(r.width,r.height)-1))(o.br[b]=o.br[b]||new Set).add(pn(e))}
 if(e.matches("button,a,select,input,textarea,[role=button],[onclick]")&&!e.matches("input[type=checkbox],input[type=range]")){const h=Math.min(r.height,r.width);if(h<43.5){let ok=false;const q=getComputedStyle(e,"::after");if(q.content!="none"&&parseFloat(q.height)>=43.5&&parseFloat(q.width)>=43.5)ok=true;if(!ok)o.tap[pn(e)]=Math.round(r.width)+"x"+Math.round(r.height)}}
 if(e.matches(".btn.pri,.btn.ok,.btn.warn"))o.pri.push(nm(e)+":"+e.textContent.trim().slice(0,24));
 if(t&&!e.disabled){let bg=[0,0,0,0],n=e,st=[],img=false,op=1;for(;n;n=n.parentElement){const k=getComputedStyle(n);op*=+k.opacity;if(k.backgroundImage!="none"&&n!=document.body){img=true;}const q=P(k.backgroundColor);if(q[3]>0){st.push(q);if(q[3]==1)break}}
  let x=st.length&&st[st.length-1][3]==1?st.pop():P(getComputedStyle(document.body).backgroundColor);while(st.length){const q=st.pop();x=x.map((v,i)=>i<3?q[i]*q[3]+v*(1-q[3]):1)}
  let f=P(c.webkitTextFillColor||c.color);f=f.map((v,i)=>i<3?v*f[3]*op+x[i]*(1-f[3]*op):1);const a=L(f),d=L(x),z=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);if(z<4.5)o.con[pn(e)]=z.toFixed(1)+(img?" (obraz w tle)":"")+" „"+e.textContent.trim().slice(0,14)+"”";
  if(e.scrollWidth>Math.max(e.clientWidth+2,e.matches("button,a")?45:0)&&c.display!="inline"&&e.clientWidth>0)o.over[pn(e)]=(c.textOverflow=="ellipsis"?"… ":"")+e.textContent.trim().slice(0,30);
  if(r.right>innerWidth+2||r.left<-2)o.over[pn(e)]="poza ekranem "+e.textContent.trim().slice(0,30)}
});document.querySelectorAll("button,a").forEach(e=>{const r=e.getBoundingClientRect(),q=getComputedStyle(e,"::after");if(r.width&&q.content!="none"&&q.position=="absolute"&&(parseFloat(q.width)>Math.max(r.width,44)+8||parseFloat(q.height)>Math.max(r.height,44)+8))o.over["POLE DOTYKU ROZLANE "+nm(e)]=q.width+"x"+q.height});document.querySelectorAll(".view.on,#sheet.open,#acctov,#acctov .card,.fbody,.pcb").forEach(e=>{if(e.offsetWidth&&e.scrollWidth>e.clientWidth+1)o.over["PRZEWIJA SIĘ W BOK "+nm(e)]=e.scrollWidth+">"+e.clientWidth});for(const k of["fs","br"])for(const j in o[k])o[k][j]=[...o[k][j]];return o}"""


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def sheet(files, out):
    from PIL import Image, ImageDraw
    w = 260 if VW <= 500 else 520; h = round(w * VH / VW); k = A.k; n = (len(files) + k - 1) // k
    im = Image.new("RGB", (k * (w + 8), n * (h + 22)), "#888"); d = ImageDraw.Draw(im)
    for i, (nm, f) in enumerate(files):
        x, y = i % k * (w + 8), i // k * (h + 22)
        im.paste(Image.open(f).convert("RGB").resize((w, h)), (x, y + 18)); d.text((x + 4, y + 3), nm, fill="white")
    im.save(out)


os.makedirs(A.out, exist_ok=True)
socketserver.ThreadingTCPServer.allow_reuse_address = True; socketserver.ThreadingTCPServer.daemon_threads = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
want = [x for x in A.e.split(",") if x]
tot = {k: collections.defaultdict(dict) for k in ("fs", "br", "tap", "con", "over", "pri")}
zle = 0   # błędy strony i ekrany, które się nie otworzyły: kod wyjścia 1
with sync_playwright() as p:
    b = p.chromium.launch(args=["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"])
    for mode in A.m.split(","):
        for th in A.t.split(","):
            cx = b.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=1, has_touch=VW < 700, service_workers="block")
            loc = f"http://127.0.0.1:{srv.server_address[1]}/"

            def rt(r):
                u = r.request.url
                if "supabase-js" in u: return r.fulfill(body=MOCK, content_type="application/javascript")
                if u.startswith(loc) or u.startswith("data:") or u.startswith("blob:"): return r.continue_()
                return r.abort()
            cx.route("**/*", rt)
            if A.gosc: cx.add_init_script("window.__GOSC=1")
            cx.add_init_script(f"""try{{localStorage.setItem("skibeen.lang","{A.l}");localStorage.setItem("skibeen.tour","1");localStorage.setItem("skibeen.theme","{th}");localStorage.setItem("skibeen.mode","{mode}");sessionStorage.setItem("skibeen.nosplash","1")}}catch(e){{}}""")
            pg = cx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            pg.goto(loc); pg.wait_for_timeout(3500)
            pg.evaluate("m=>{document.getElementById('wpick')&&document.getElementById('wpick').remove();if(MODE!==m)setMode(m)}", mode); pg.wait_for_timeout(700)
            files = []
            for s in S:
                nm, js = s[:2]
                if want and nm not in want or len(s) > 2 and s[2] != mode: continue
                try:
                    keep = nm[-1] in "234"
                    pg.evaluate("()=>{" + ("" if keep else CLOSE) + "}"); pg.wait_for_timeout(50 if keep else 350)
                    pg.evaluate("()=>{" + js + "}"); pg.wait_for_timeout(900)
                    if A.audyt:
                        o = pg.evaluate(AUD); key = f"{nm}/{mode}/{th}"
                        for k in ("fs", "br"):
                            for v, els in o[k].items():
                                for e in els: tot[k][v].setdefault(e, key)
                        for k in ("tap", "con", "over"):
                            for e, v in o[k].items(): tot[k][e].setdefault(v, key)
                        if len(o["pri"]) > 1: tot["pri"][" + ".join(o["pri"])][key] = 1
                    else:
                        f = os.path.join(A.out, f"{mode}-{th}-{nm}.png"); pg.screenshot(path=f); files.append((nm, f))
                except Exception as e: zle += 1; print("!!", mode, th, nm, str(e)[:160].replace("\n", " "))
            for i in range(0, len(files), A.k * 2): sheet(files[i:i + A.k * 2], os.path.join(A.out, f"arkusz-{mode}-{th}-{i // (A.k * 2) + 1}.png"))
            zle += len(errs)
            if errs: print("błędy strony", mode, th, sorted(set(errs)))
            cx.close()
    b.close()
if A.audyt: json.dump({k: v for k, v in tot.items()}, open(os.path.join(A.out, "audyt.json"), "w"), ensure_ascii=False, indent=1); print({k: len(v) for k, v in tot.items()}, "px:", sorted(map(float, tot["fs"])), "rogi:", sorted(tot["br"]))
raise SystemExit(1 if zle else 0)
