/* Chronological playback: the source is always the current event register. */
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const labels={
 en:['Running journey','Play','Pause','Replay','Close journey','Playback speed','Timeline'],
 ga:['Mo thuras reatha','Seinn','Cuir ar sos','Seinn arís','Dún an turas','Luas','Amlíne'],
 fr:['Parcours de course','Lecture','Pause','Rejouer','Fermer le parcours','Vitesse','Chronologie'],
 de:['Laufreise','Abspielen','Pause','Wiederholen','Reise schließen','Tempo','Zeitleiste'],
 es:['Trayectoria deportiva','Reproducir','Pausa','Repetir','Cerrar recorrido','Velocidad','Cronología'],
 pt:['Percurso de corrida','Reproduzir','Pausa','Repetir','Fechar percurso','Velocidade','Cronologia'],
 it:['Percorso di corsa','Riproduci','Pausa','Rivedi','Chiudi percorso','Velocità','Cronologia'],
 nl:['Hardloopreis','Afspelen','Pauze','Opnieuw','Sluit reis','Snelheid','Tijdlijn'],
 pl:['Biegowa podróż','Odtwórz','Pauza','Od nowa','Zamknij podróż','Prędkość','Oś czasu'],
 da:['Løberejse','Afspil','Pause','Gentag','Luk rejse','Hastighed','Tidslinje'],
 sv:['Löparresa','Spela','Paus','Spela igen','Stäng resan','Hastighet','Tidslinje'],
 no:['Løpereise','Spill av','Pause','Spill igjen','Lukk reisen','Hastighet','Tidslinje'],
 fi:['Juoksumatka','Toista','Tauko','Toista uudelleen','Sulje matka','Nopeus','Aikajana'],
 'zh-CN':['跑步历程','播放','暂停','重播','关闭历程','速度','时间轴'],
 'zh-TW':['跑步歷程','播放','暫停','重播','關閉歷程','速度','時間軸'],
 ja:['ランニングの軌跡','再生','一時停止','再生し直す','閉じる','速度','タイムライン'],
 ko:['달리기 여정','재생','일시 정지','다시 재생','여정 닫기','속도','타임라인'],
 et:['Jooksuteekond','Esita','Paus','Korda','Sulge teekond','Kiirus','Ajajoon']
 };
 let lang=new URLSearchParams(location.search).get('lang')||'en';
 try{lang=JSON.parse(localStorage.getItem('ll-site-language-v2'))?.lang||lang}catch(_){}
 const instances=[];
 function localize(l){lang=labels[l]?l:'en';instances.forEach(i=>i.localize());}
 addEventListener('ll:language',e=>localize(e.detail?.lang));
 addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='ll-explorer-language')localize(e.data.lang);});
 // Group by sensible geographical views, not by whether a country has
 // ever been seen before. A repeat visit must pan back to that region too.
 const homeCountries=new Set(['ire','ireland','republic of ireland','n ireland','n. ireland','northern ireland','england','scotland','wales','isle of man','united kingdom','uk','great britain','britain','jersey','guernsey']);
 const europeCountries=new Set(['fra','france','ger','germany','nl','netherlands','mal','malta','hun','hungary','spain','poland','switzerland','cyprus','finland','greece','italy','lichenstein','liechtenstein','romania','belgium','portugal','austria','denmark','sweden','norway','estonia','latvia','lithuania','czechia','czech republic','slovakia','slovenia','croatia','luxembourg','iceland','bulgaria','serbia','andorra','monaco','san marino']);
 const regions={
  home:{key:'home',label:'Ireland & Britain',bounds:[[49.4,-11.8],[60.1,2.5]],globe:{lat:54,lon:-4,z:5}},
  europe:{key:'europe',label:'Europe',bounds:[[33.5,-12],[62.5,36.5]],globe:{lat:49,lon:12,z:2.3}},
  usa:{key:'usa',label:'United States',bounds:[[24,-126],[50,-66]],globe:{lat:39,lon:-98,z:2.15}},
  australia:{key:'australia',label:'Australia',bounds:[[-45,111],[-10,155]],globe:{lat:-25,lon:134,z:2.5}}
 };
 function regionFor(e){
  const c=String(e?.country||'').trim().toLowerCase();
  if(homeCountries.has(c))return 'home';
  if(['usa','us','u.s.a.','united states','united states of america'].includes(c))return 'usa';
  if(['aus','australia'].includes(c))return 'australia';
  if(europeCountries.has(c)||(e?.lat>=33&&e?.lat<=72&&e?.lon>=-25&&e?.lon<=45))return 'europe';
  return 'other:'+c;
 }
 function regionView(e){
  const key=regionFor(e),standard=regions[key];
  if(standard){
   // A future venue outside a usual regional extent should still be visible.
   if(Number.isFinite(e.lat)&&Number.isFinite(e.lon)&&!(e.lat>=standard.bounds[0][0]&&e.lat<=standard.bounds[1][0]&&e.lon>=standard.bounds[0][1]&&e.lon<=standard.bounds[1][1])){
    if(key==='home'||key==='europe')return {...standard,bounds:[[Math.min(standard.bounds[0][0],e.lat-1),Math.min(standard.bounds[0][1],e.lon-1)],[Math.max(standard.bounds[1][0],e.lat+1),Math.max(standard.bounds[1][1],e.lon+1)]]};
    return {key,label:standard.label,bounds:[[e.lat-5,e.lon-7],[e.lat+5,e.lon+7]],globe:{lat:e.lat,lon:e.lon,z:2.5}};
   }
   return standard;
  }
  if(!Number.isFinite(e.lat)||!Number.isFinite(e.lon))return null;
  return {key,label:e.country||'Worldwide',bounds:[[Math.max(-85,e.lat-5),Math.max(-180,e.lon-7)],[Math.min(85,e.lat+5),Math.min(180,e.lon+7)]],globe:{lat:e.lat,lon:e.lon,z:2.8}};
 }
 function overseas(from,to){return !!from&&from!==to&&(!['home','europe'].includes(from)||!['home','europe'].includes(to));}
 function focusMap(map,event,markPreset,homeKey,transitionMs){
  const cfg=regionView(event);if(!cfg||!map?.getContainer().clientWidth)return;
  const key=cfg.key==='home'?homeKey:cfg.key==='europe'?'europe':null;
  markPreset(key);map.stop();
  const mobile=map.getContainer().clientWidth<520;
  const options=mobile?{paddingTopLeft:[10,42],paddingBottomRight:[10,98],maxZoom:10}:{paddingTopLeft:[150,45],paddingBottomRight:[18,35],maxZoom:10};
  if(reduced)map.fitBounds(cfg.bounds,{...options,animate:false});
  else map.flyToBounds(cfg.bounds,{...options,duration:Math.max(.18,transitionMs/1000),easeLinearity:.25});
 }
 const sorted=rows=>rows.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
 function create({surface,tile,getRows,onStart,onFrame,onClose}){
  let active=false,playing=false,rows=[],index=0,speed=1,timer=0,nextAt=0,lastHold=0;
  const panel=document.createElement('section');panel.className='ll-journey-player notranslate';panel.translate=false;panel.hidden=true;
  panel.innerHTML='<div class="ll-jp-head"><strong class="ll-jp-title"></strong><span class="ll-jp-count"></span><button type="button" class="ll-jp-close">×</button></div><div class="ll-jp-event"><time></time><span></span></div><div class="ll-jp-controls"><button type="button" class="ll-jp-play">▶</button><button type="button" class="ll-jp-replay">↺</button><input type="range" min="1" step="1" value="1"><button type="button" class="ll-jp-speed">1×</button></div><div class="ll-jp-years"><span></span><span></span></div>';
  surface.append(panel);const q=s=>panel.querySelector(s),range=q('input'),play=q('.ll-jp-play'),replay=q('.ll-jp-replay'),close=q('.ll-jp-close'),speedBtn=q('.ll-jp-speed');
  function localize(){const s=labels[lang]||labels.en;q('.ll-jp-title').textContent=s[0];panel.setAttribute('aria-label',s[0]);play.title=playing?s[2]:s[1];play.setAttribute('aria-label',play.title);replay.title=s[3];replay.setAttribute('aria-label',s[3]);close.title=s[4];close.setAttribute('aria-label',s[4]);speedBtn.title=s[5];speedBtn.setAttribute('aria-label',s[5]+': '+speed+'×');range.setAttribute('aria-label',s[6]);}
  function draw(n,seek=false){
   const old=index;index=Math.max(1,Math.min(rows.length,n));range.value=String(index);
   const event=rows[index-1];q('.ll-jp-count').textContent=index+' / '+rows.length;
   q('time').textContent=event.date;q('time').dateTime=event.date;
   q('.ll-jp-event span').textContent=event.venue;
   const previousRegion=old?regionFor(rows[old-1]):null,region=regionFor(event);
   const regionChanged=seek||region!==previousRegion;
   const acrossOcean=overseas(previousRegion,region);
   const transitionMs=regionChanged?Math.max(200,(seek?400:acrossOcean?740:460)/speed):0;
   // The next record cannot arrive until this geographical view has had
   // time to settle and be seen. Keep the minimum even at 2× speed.
   lastHold=regionChanged?transitionMs+Math.max(240,(acrossOcean?650:400)/speed):0;
   onFrame(rows.slice(0,index),event,{seek,region,previousRegion,regionChanged,acrossOcean,transitionMs,final:index===rows.length});
  }
  function stop(){playing=false;clearInterval(timer);play.textContent='▶';localize();}
  const stepMs=()=>30000/Math.max(1,rows.length-1)/speed;
  function tick(){
   const now=performance.now();if(now<nextAt)return;
   if(index>=rows.length){stop();return;}
   const old=index,region=regionFor(rows[index-1]);
   let n=index+1;
   if(regionFor(rows[n-1])===region){
    // Catch up only within the same region. Never jump over a new regional
    // view, even when a frame is delayed or playback runs at 2×.
    const limit=Math.min(rows.length,index+1+Math.floor((now-nextAt)/stepMs()));
    while(n<limit&&regionFor(rows[n])===region)n++;
   }
   draw(n);
   nextAt=lastHold?now+lastHold+stepMs():Math.max(now-100,nextAt+(n-old)*stepMs());
   if(index===rows.length)stop();
  }
  function resume(){if(!active)return;if(index===rows.length)draw(1,true);nextAt=performance.now()+Math.max(stepMs(),lastHold);playing=true;play.textContent='Ⅱ';localize();clearInterval(timer);timer=setInterval(tick,50);}
  function open(){if(active){exit();return;}rows=sorted(getRows()).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.date));if(!rows.length)return;
   active=true;index=0;panel.hidden=false;surface.classList.add('ll-journey-active');tile.setAttribute('aria-pressed','true');range.max=String(rows.length);q('.ll-jp-years span:first-child').textContent=rows[0].date.slice(0,4);q('.ll-jp-years span:last-child').textContent=rows.at(-1).date.slice(0,4);onStart();draw(1,true);if(!reduced)resume();else localize();
  }
  function exit(){if(!active)return;stop();active=false;panel.hidden=true;surface.classList.remove('ll-journey-active');tile.setAttribute('aria-pressed','false');onClose();}
  play.onclick=()=>playing?stop():resume();replay.onclick=()=>{stop();draw(1,true);resume();};
  close.onclick=()=>{exit();tile.focus({preventScroll:true});};range.oninput=()=>{stop();draw(+range.value,true);};
  speedBtn.onclick=()=>{const was=playing;stop();speed=speed===1?2:speed===2?.5:1;speedBtn.textContent=speed+'×';localize();if(was)resume();};
  surface.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.stopPropagation();exit();tile.focus({preventScroll:true});}});
  const api={open,exit,get active(){return active},localize};instances.push(api);localize();return api;
 }
 function isoDate(value){
  const s=String(value||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
  const match=s.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
  if(!match)return null;
  const month=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(match[2].slice(0,3).toLowerCase())+1;
  if(!month||+match[1]<1||+match[1]>31)return null;
  return match[3]+'-'+String(month).padStart(2,'0')+'-'+match[1].padStart(2,'0');
 }
 window.LLMarathonJourney={create,isoDate,regionFor,regionView,focusMap,label:()=> (labels[lang]||labels.en)[0]};
})();
