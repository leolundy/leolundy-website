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
 const sorted=rows=>rows.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
 function create({surface,tile,getRows,onStart,onFrame,onClose}){
  let active=false,playing=false,rows=[],index=0,speed=1,timer=0,startTime=0,startIndex=0;
  const panel=document.createElement('section');panel.className='ll-journey-player notranslate';panel.translate=false;panel.hidden=true;
  panel.innerHTML='<div class="ll-jp-head"><strong class="ll-jp-title"></strong><span class="ll-jp-count"></span><button type="button" class="ll-jp-close">×</button></div><div class="ll-jp-event"><time></time><span></span></div><div class="ll-jp-controls"><button type="button" class="ll-jp-play">▶</button><button type="button" class="ll-jp-replay">↺</button><input type="range" min="1" step="1" value="1"><button type="button" class="ll-jp-speed">1×</button></div><div class="ll-jp-years"><span></span><span></span></div>';
  surface.append(panel);const q=s=>panel.querySelector(s),range=q('input'),play=q('.ll-jp-play'),replay=q('.ll-jp-replay'),close=q('.ll-jp-close'),speedBtn=q('.ll-jp-speed');
  function localize(){const s=labels[lang]||labels.en;q('.ll-jp-title').textContent=s[0];panel.setAttribute('aria-label',s[0]);play.title=playing?s[2]:s[1];play.setAttribute('aria-label',play.title);replay.title=s[3];replay.setAttribute('aria-label',s[3]);close.title=s[4];close.setAttribute('aria-label',s[4]);speedBtn.title=s[5];speedBtn.setAttribute('aria-label',s[5]+': '+speed+'×');range.setAttribute('aria-label',s[6]);}
  function draw(n,seek=false){
   const old=index;index=Math.max(1,Math.min(rows.length,n));range.value=String(index);
   const event=rows[index-1];q('.ll-jp-count').textContent=index+' / '+rows.length;
   q('time').textContent=event.date;q('time').dateTime=event.date;
   q('.ll-jp-event span').textContent=event.venue;
   const seen=new Set(rows.slice(0,seek?0:old).map(e=>e.country));
   const latestNew=rows.slice(seek?index-1:old,index).filter(e=>{if(seen.has(e.country))return false;seen.add(e.country);return true}).at(-1);
   onFrame(rows.slice(0,index),event,{seek,latestNew,final:index===rows.length});
  }
  function stop(){playing=false;clearInterval(timer);play.textContent='▶';localize();}
  function tick(){const n=startIndex+Math.floor((performance.now()-startTime)*speed*Math.max(1,rows.length-1)/36000);if(n!==index)draw(n);if(index===rows.length)stop();}
  function resume(){if(!active)return;if(index===rows.length)draw(1,true);startTime=performance.now();startIndex=index;playing=true;play.textContent='Ⅱ';localize();clearInterval(timer);timer=setInterval(tick,100);}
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
 window.LLMarathonJourney={create,isoDate,label:()=> (labels[lang]||labels.en)[0]};
})();
