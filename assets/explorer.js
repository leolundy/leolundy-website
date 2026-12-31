(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const main=$('main'),shell=$('explorer-shell'),visual=$('explorer-visual'),globe=$('globe-panel'),host=$('explorer-host'),loading=$('explorer-loading');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const frames={},cameras={},ready={},counts={},requestedCameras={}; 
 let activity='marathons', view='globe', language='en', revision=0, timer=0, loadTimer=0;
 const validViews=new Set(['globe','map','counties','challenges']);
 const activityBtns=[...document.querySelectorAll('[data-explorer-activity]')];
 const viewBtns=[...document.querySelectorAll('[data-explorer-view]')];
 const strings={
 en:["Marathons & Ultras","Parkruns","Globe","Venues","Countries","Counties","Extras","Marathon history","Parkrun history","Marathons & ultras","Parkruns","Countries / territories","Loading explorer…"],
 ga:["Maratóin agus ultramharatóin","Parkruns","Cruinneog","Ionaid","Tíortha","Contaetha","Rudaí breise","Mo stair mharatóin","Mo stair Parkrun","Maratóin & ultramharatóin","Parkruns","Tíortha / críocha","Ag lódáil…"],
 fr:["Marathons et ultras","Parkruns","Globe","Lieux","Pays","Comtés","Extras","Mes marathons","Mes parkruns","Marathons et ultras","Parkruns","Pays / territoires","Chargement…"],
 de:["Marathons & Ultras","Parkruns","Globus","Orte","Länder","Grafschaften","Extras","Meine Marathons","Meine Parkruns","Marathons und Ultras","Parkruns","Länder / Gebiete","Wird geladen…"],
 es:["Maratones y ultras","Parkruns","Globo","Lugares","Países","Condados","Extras","Mis maratones","Mis parkruns","Maratones y ultras","Parkruns","Países / territorios","Cargando…"],
 pt:["Maratonas e ultras","Parkruns","Globo","Locais","Países","Condados","Extras","As minhas maratonas","Os meus parkruns","Maratonas e ultras","Parkruns","Países / territórios","A carregar…"],
 it:["Maratone e ultra","Parkruns","Globo","Luoghi","Paesi","Contee","Extra","Le mie maratone","I miei parkrun","Maratone e ultra","Parkruns","Paesi / territori","Caricamento…"],
 nl:["Marathons & ultras","Parkruns","Wereldbol","Locaties","Landen","Counties","Extra’s","Mijn marathons","Mijn parkruns","Marathons en ultras","Parkruns","Landen / gebieden","Laden…"],
 pl:["Maratony i ultra","Parkruny","Globus","Lokalizacje","Kraje","Hrabstwa","Dodatki","Moje maratony","Moje parkruny","Maratony i ultra","Parkruny","Kraje / terytoria","Ładowanie…"],
 da:["Maraton og ultra","Parkruns","Globus","Steder","Lande","Grevskaber","Ekstra","Mine maratonløb","Mine parkruns","Maraton og ultra","Parkruns","Lande / territorier","Indlæser…"],
 sv:["Maraton och ultra","Parkruns","Jordglob","Platser","Länder","Grevskap","Extra","Mina maraton","Mina parkruns","Maraton och ultra","Parkruns","Länder / territorier","Laddar…"],
 no:["Maraton og ultra","Parkruns","Globus","Steder","Land","Grevskap","Ekstra","Mine maraton","Mine parkruns","Maraton og ultra","Parkruns","Land / territorier","Laster…"],
 fi:["Maratonit ja ultrat","Parkrunit","Maapallo","Paikat","Maat","Kreivikunnat","Lisät","Maratonhistoriani","Parkrun-historiani","Maratonit ja ultrat","Parkrunit","Maat / alueet","Ladataan…"],
 'zh-CN':["马拉松及超马","Parkrun","地球仪","赛事地点","国家","郡","更多","我的马拉松记录","我的 Parkrun 记录","马拉松及超马","Parkrun","国家 / 地区","正在加载…"],
 'zh-TW':["馬拉松及超馬","Parkrun","地球儀","賽事地點","國家","郡","更多","我的馬拉松紀錄","我的 Parkrun 紀錄","馬拉松及超馬","Parkrun","國家 / 地區","載入中…"],
 ja:["マラソン・ウルトラ","Parkrun","地球儀","開催地","国","州・郡","その他","マラソンの記録","Parkrun の記録","マラソン・ウルトラ","Parkrun","国・地域","読み込み中…"],
 ko:["마라톤 및 울트라","Parkrun","지구본","개최지","국가","카운티","기타","마라톤 기록","Parkrun 기록","마라톤 및 울트라","Parkrun","국가 / 지역","불러오는 중…"],
 et:["Maratonid ja ultrajooksud","Parkruns","Maailmagloobus","Toimumiskohad","Riigid","Maakonnad","Lisad","Minu maratonid","Minu parkrunid","Maratonid ja ultrajooksud","Parkruns","Riigid / territooriumid","Laadimine…"]
 };
 const groupLabels={"en": ["Maps", "Running & Research"], "ga": ["Léarscáileanna", "Rith agus taighde"], "fr": ["Cartes", "Course à pied et recherche"], "de": ["Karten", "Laufen & Forschung"], "es": ["Mapas", "Carrera a pie e investigación"], "pt": ["Mapas", "Corrida e investigação"], "it": ["Mappe", "Corsa e ricerca"], "nl": ["Kaarten", "Hardlopen & onderzoek"], "pl": ["Mapy", "Bieganie i badania"], "da": ["Kort", "Løb og forskning"], "sv": ["Kartor", "Löpning och forskning"], "no": ["Kart", "Løping og forskning"], "fi": ["Kartat", "Juoksu ja tutkimus"], "zh-CN": ["地图", "跑步与研究"], "zh-TW": ["地圖", "跑步與研究"], "ja": ["地図", "ランニングと研究"], "ko": ["지도", "달리기와 연구"], "et": ["Kaardid", "Jooksmine ja teadustöö"]};
 const mapBackLabels={en:'Back to map',ga:'Ar ais chuig an léarscáil',fr:'Retour à la carte',de:'Zur Karte',es:'Volver al mapa',pt:'Voltar ao mapa',it:'Torna alla mappa',nl:'Terug naar kaart',pl:'Wróć do mapy',da:'Tilbage til kort',sv:'Till kartan',no:'Tilbake til kart',fi:'Takaisin kartalle','zh-CN':'返回地图','zh-TW':'返回地圖',ja:'地図に戻る',ko:'지도로 돌아가기',et:'Tagasi kaardile'};
 const completedLabels={en:'Completed events',ga:'Imeachtaí críochnaithe',fr:'Épreuves terminées',de:'Abgeschlossene Läufe',es:'Pruebas completadas',pt:'Provas concluídas',it:'Eventi completati',nl:'Voltooide evenementen',pl:'Ukończone biegi',da:'Gennemførte løb',sv:'Genomförda lopp',no:'Fullførte løp',fi:'Suoritetut tapahtumat','zh-CN':'已完成赛事','zh-TW':'已完成賽事',ja:'完走イベント',ko:'완주 이벤트',et:'Lõpetatud võistlused'};
 const toolLabels={"en":["Switch to map","Switch to globe","Reset view","Full screen","Exit full screen"],"ga":["Athraigh go léarscáil","Athraigh go cruinneog","Athshocraigh an t-amharc","Lánscáileán","Scoir den lánscáileán"],"fr":["Passer à la carte","Passer au globe","Réinitialiser la vue","Plein écran","Quitter le plein écran"],"de":["Zur Karte wechseln","Zum Globus wechseln","Ansicht zurücksetzen","Vollbild","Vollbild beenden"],"es":["Cambiar al mapa","Cambiar al globo","Restablecer vista","Pantalla completa","Salir de pantalla completa"],"pt":["Mudar para o mapa","Mudar para o globo","Repor vista","Ecrã inteiro","Sair do ecrã inteiro"],"it":["Passa alla mappa","Passa al globo","Ripristina vista","Schermo intero","Esci da schermo intero"],"nl":["Naar de kaart","Naar de wereldbol","Weergave herstellen","Volledig scherm","Volledig scherm verlaten"],"pl":["Przełącz na mapę","Przełącz na globus","Resetuj widok","Pełny ekran","Wyjdź z pełnego ekranu"],"da":["Skift til kort","Skift til globus","Nulstil visning","Fuld skærm","Afslut fuld skærm"],"sv":["Byt till karta","Byt till jordglob","Återställ vy","Helskärm","Avsluta helskärm"],"no":["Bytt til kart","Bytt til globus","Tilbakestill visning","Fullskjerm","Avslutt fullskjerm"],"fi":["Vaihda karttaan","Vaihda maapalloon","Palauta näkymä","Koko näyttö","Poistu koko näytöstä"],"zh-CN":["切换到地图","切换到地球仪","重置视图","全屏","退出全屏"],"zh-TW":["切換至地圖","切換至地球儀","重設視圖","全螢幕","退出全螢幕"],"ja":["地図に切り替え","地球儀に切り替え","表示をリセット","全画面","全画面を終了"],"ko":["지도로 전환","지구본으로 전환","보기 초기화","전체 화면","전체 화면 종료"],"et":["Lülitu kaardile","Lülitu gloobusele","Lähtesta vaade","Täisekraan","Välju täisekraanilt"]};

 const toolPaths=[
 '<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
 '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 '<path d="M3 11a9 9 0 1 1 2.6 7M3 4v7h7"/>',
 '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
 '<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/>'];
 function setTool(button,index,lang){
   const name=(toolLabels[lang]||toolLabels.en)[index];
   button.classList.add('ll-visual-tool','notranslate');
   button.setAttribute('translate','no');button.type='button';
   button.title=name;button.setAttribute('aria-label',name);
   if(button.dataset.llTool!==String(index)){
     button.dataset.llTool=index;
     button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+toolPaths[index]+'</svg>';
   }
 }
 function createTool(index,lang,action){
   const button=document.createElement('button');setTool(button,index,lang);
   button.addEventListener('click',action);return button;
 }
 const lastMaps={marathons:{view:"globe"},parkruns:{view:"globe"}};
 let expanded=false,nativeExpanded=false,globeTools;
 function translate(lang){
   language=strings[lang]?lang:'en';const s=strings[language];
   document.querySelectorAll('[data-explorer-label]').forEach(x=>{const i=Number(x.dataset.explorerLabel);x.textContent=i>=13?(groupLabels[language]||groupLabels.en)[i-13]:(s[i]||'');});
   const challengeButton=document.querySelector('[data-explorer-view=challenges]');
   if(view==='challenges'){const label=mapBackLabels[language]||mapBackLabels.en;challengeButton.textContent='← '+label;challengeButton.setAttribute('aria-label',label);challengeButton.removeAttribute('aria-pressed');challengeButton.dataset.returnToMap='true';}
   else{challengeButton.textContent=s[6];challengeButton.removeAttribute('aria-label');challengeButton.setAttribute('aria-pressed','false');delete challengeButton.dataset.returnToMap;}
   $('journey-heading').textContent=s[activity==='marathons'?7:8];$('journey-count-label').textContent=completedLabels[language]||completedLabels.en;$('journey-country-label').textContent=s[11];$('journey-events-shortcut').title=window.LLMarathonJourney.label();$('journey-events-shortcut').classList.add('ll-journey-trigger');$('journey-events-shortcut').setAttribute('aria-label',window.LLMarathonJourney.label());$('journey-country-shortcut').title=s[11]+' — '+s[3];$('journey-county-shortcut').title='GB & I '+s[5];
   if(globeTools){setTool(globeTools[0],0,language);setTool(globeTools[1],2,language);setTool(globeTools[2],expanded?4:3,language);}
   Object.values(frames).forEach(f=>f.contentWindow?.postMessage({type:'ll-explorer-language',lang:language},'*'));
 }
 window.addEventListener('ll:language',e=>translate(e.detail?.lang||'en'));
 try{const p=JSON.parse(localStorage.getItem('ll-site-language-v2'));if(p?.lang)language=p.lang;}catch(_){}
 const post=(frame,message)=>frame?.contentWindow?.postMessage(message,'*');
 const initialCamera=(a,v)=>({region:v==='counties'?'isles':a==='marathons'?'europe':'home'});
 const command=(f,a,v,camera)=>post(f,{type:'ll-explorer-command',view:v,camera:camera||initialCamera(a,v)});

 function syncExpanded(){
   visual.classList.toggle('ll-visual-expanded',expanded);
   document.documentElement.classList.toggle('ll-visual-lock',expanded);
   if(globeTools)setTool(globeTools[2],expanded?4:3,language);
   Object.values(frames).forEach(f=>post(f,{type:'ll-explorer-expanded',expanded}));
   requestAnimationFrame(viewport);
 }
 function setExpanded(value){
   expanded=value;syncExpanded();
   if(value&&visual.requestFullscreen&&!document.fullscreenElement){
     try{Promise.resolve(visual.requestFullscreen()).then(()=>{nativeExpanded=true;}).catch(()=>{});}catch(_){}
   }else if(!value&&document.fullscreenElement===visual){
     document.exitFullscreen?.().catch(()=>{});
   }
 }
 document.addEventListener('fullscreenchange',()=>{
   if(document.fullscreenElement===visual)nativeExpanded=true;
   else if(nativeExpanded){nativeExpanded=false;expanded=false;syncExpanded();}
 });
 addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded){e.preventDefault();setExpanded(false);}});
 const globeToolGroup=document.createElement('div');globeToolGroup.className='ll-visual-tools';
 globeTools=[
   createTool(0,language,()=>show(activity,'map',{camera:window.LLGlobe?.capture()})),
   createTool(2,language,()=>{const key=activity==='parkruns'?'home':'europe';window.LLGlobe?.activate({region:key});}),
   createTool(3,language,()=>setExpanded(!expanded))
 ];
 globeToolGroup.append(...globeTools);$('globe').append(globeToolGroup);
 const scrollToWorkspace=()=>document.querySelector('.explorer-header').scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});

 function route(a,v){return a==='marathons'&&v==='globe'?'#home':'#'+a+(v==='map'?'':'/'+v)}
 function parse(){let h=location.hash.slice(1).toLowerCase();if(h==='parkrun')h='parkruns';const [a,v]=h.split('/');if(!['marathons','parkruns'].includes(a))return ['marathons','globe'];if(v==='countries')return [a,'map',{region:'world'}];return [a,validViews.has(v)?v:'map'];}
 function viewport(){
   const f=frames[activity];if(!f||f.hidden)return;const rect=f.getBoundingClientRect();const header=expanded?0:document.querySelector('.ll-header')?.getBoundingClientRect().height||0;
   post(f,{type:'ll-explorer-viewport',top:Math.max(0,header-rect.top),height:Math.max(160,Math.min(innerHeight-header,rect.bottom-Math.max(header,rect.top)))});
 }
 window.addEventListener('scroll',viewport,{passive:true});window.addEventListener('resize',viewport,{passive:true});
 function frameFor(a){
  if(frames[a])return frames[a];
  const f=document.createElement('iframe');f.title=a==='marathons'?'Marathon maps and challenges':'Parkrun maps and challenges';
  f.src=a+'.html?explorer=1&lang='+encodeURIComponent(language);f.style.height='680px';f.loading='eager';f.hidden=true;
  f.addEventListener('load',()=>{
    if(activity===a&&view!=='globe'){command(f,a,view,requestedCameras[a]);viewport();}
    post(f,{type:'ll-explorer-language',lang:language});post(f,{type:'ll-explorer-expanded',expanded});
  });host.append(f);frames[a]=f;return f;
 }
 function syncButtons(){
  activityBtns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.explorerActivity===activity)));
  viewBtns.forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.explorerView===view||(view==='counties'&&b.dataset.explorerView==='map')));});
  $('journey-county-shortcut').hidden=activity==='parkruns';
  document.querySelectorAll('.ll-primary a.ll-home-icon,.ll-mobile-panel a.ll-home-icon').forEach(a=>a.setAttribute('aria-current','page'));
  translate(language);
 }
 function finishTransition(r){if(r!==revision)return;visual.classList.remove('switching');if(view!=='globe')globe.hidden=true;}
 function show(a,v,{push=true,camera,scroll=false}={}){
  if(!['marathons','parkruns'].includes(a))a='marathons';if(!validViews.has(v))v='map';if(a==='parkruns'&&v==='counties')v='map';
  if(a!==activity||v!==view){window.LLGlobeJourney?.exit();Object.values(frames).forEach(frame=>post(frame,{type:'ll-journey-exit'}));}
  const previousActivity=activity,previousView=view,r=++revision; clearTimeout(timer);clearTimeout(loadTimer);
  if(previousView!=='challenges'){lastMaps[previousActivity]={view:previousView,camera:previousView==='globe'?window.LLGlobe?.capture():cameras[previousActivity]};}
  if(previousView==='globe' && previousActivity===a && v!=='globe'){
    const cam=window.LLGlobe?.capture();if(cam)cameras[a]=cam;
    window.LLGlobe?.pauseForMap(v==='map'&&camera?.region==='world'?'countries':v);
  }
  if(v==='challenges'&&expanded)setExpanded(false);
  activity=a;view=v;main.dataset.activeExplorerView=v;syncButtons();
  if(push){const hash=route(a,v);if(location.hash!==hash)history.pushState(null,'',hash);}
  if(v==='globe'){
    main.classList.remove('explorer-open');host.hidden=true;Object.values(frames).forEach(f=>f.hidden=true);globe.hidden=false;visual.classList.remove('switching');
    window.LLGlobe?.setActivity(a);if(camera)window.LLGlobe?.activate(camera);else window.LLGlobe?.start(a);
  } else {
    main.classList.add('explorer-open');
    const f=frameFor(a);Object.entries(frames).forEach(([key,el])=>el.hidden=key!==a);
    host.hidden=false;loading.hidden=!!ready[a];f.hidden=!ready[a];
    if(previousView==='globe'&&!reduced&&!globe.hidden){visual.classList.add('switching');timer=setTimeout(()=>finishTransition(r),650);}else{globe.hidden=true;visual.classList.remove('switching');}
    window.LLGlobe?.suspend();
    const requestedCamera=camera||initialCamera(a,v);requestedCameras[a]=requestedCamera;
    command(f,a,v,requestedCamera);
    loadTimer=setTimeout(()=>{if(r!==revision||ready[a])return;loading.hidden=true;f.hidden=false;command(f,a,v,requestedCamera);},6500);
    viewport();
  }
  if(scroll)requestAnimationFrame(scrollToWorkspace);
 }
 window.addEventListener('message',e=>{
  const a=Object.keys(frames).find(k=>frames[k].contentWindow===e.source);if(!a||!e.data||typeof e.data!=='object')return;
  const d=e.data,f=frames[a];
  if(d.type==='ll-explorer-toggle-fullscreen'&&a===activity&&view!=='challenges'&&view!=='globe'){setExpanded(!expanded);return;}
  if(d.type==='ll-explorer-exit-fullscreen'&&a===activity&&expanded){setExpanded(false);return;}
  if(d.type==='ll-explorer-height'&&Number.isFinite(d.height)&&d.height>0&&d.height<100000){f.style.height=Math.ceil(d.height)+'px';viewport();}
  if(d.type==='ll-explorer-ready'){
    ready[a]=true;post(f,{type:'ll-explorer-expanded',expanded});if(a===activity&&view!=='globe'){loading.hidden=true;f.hidden=false;command(f,a,view,requestedCameras[a]);viewport();}
  }
  if(d.type==='ll-explorer-request-view'&&a===activity&&view!=='globe'&&['globe','map','counties'].includes(d.view)){show(a,d.view,{camera:d.camera});return;}
  if(d.type==='ll-explorer-camera'&&Number.isFinite(d.lat)&&Number.isFinite(d.lon))cameras[a]={lat:d.lat,lon:d.lon,zoom:d.zoom,height:d.height,region:d.region};
  if(d.type==='ll-explorer-layer'&&a===activity&&view!=='globe'&&validViews.has(d.view)){
    if(view===d.view)return;
    if(d.view==='challenges'){show(a,d.view,{scroll:true});return;}
    const wasChallenges=view==='challenges';view=d.view;main.dataset.activeExplorerView=view;syncButtons();history.replaceState(null,'',route(a,view));if(wasChallenges){command(f,a,view);scrollToWorkspace();}
  }
 });
 window.addEventListener('ll:globe-detail',e=>{if(view==='globe'&&e.detail?.camera)show(activity,'map',{camera:e.detail.camera});});
 $('journey-events-shortcut').addEventListener('click',()=>window.LLGlobeJourney.open());
 $('journey-country-shortcut').addEventListener('click',()=>{
   const a=activity,r=revision,from=window.LLGlobe?.capture();
   if(reduced||!from||Math.abs(from.z-1)<.05||!window.LLGlobe?.zoomToWorld){show(a,'map',{camera:{region:'world'}});return;}
   // Start the map's loading during the actual globe zoom, then crossfade.
   frameFor(a);window.LLGlobe.zoomToWorld(700);
   setTimeout(()=>{if(revision===r&&activity===a&&view==='globe')show(a,'map',{camera:{region:'world'}});},730);
 });
 $('journey-county-shortcut').addEventListener('click',()=>show('marathons','counties'));
 function returnToActivity(a){const last=lastMaps[a]||{view:'globe'};show(a,last.view,{camera:last.camera});}
 activityBtns.forEach(b=>b.addEventListener('click',()=>{
   const a=b.dataset.explorerActivity;
   if(view==='challenges'){returnToActivity(a);return;}
   if(a===activity)return;
   show(a,view==='counties'?'map':view);
 }));
 viewBtns.forEach(b=>b.addEventListener('click',()=>{
   if(view==='challenges'){returnToActivity(activity);return;}
   show(activity,'challenges');
 }));
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');
   if(['#marathons','#parkruns','#home'].includes(h)){
      e.preventDefault();document.querySelector('.ll-mobile')?.removeAttribute('open');
      if(h==='#home')show('marathons','globe',{scroll:true});else show(h.slice(1),'map',{scroll:true});
   }
 });
 addEventListener('popstate',()=>{const [a,v,camera]=parse();show(a,v,{push:false,camera});});
 addEventListener('hashchange',()=>{const [a,v,camera]=parse();if(a!==activity||v!==view||camera)show(a,v,{push:false,camera});});
 const [a,v,camera]=parse();show(a,v,{push:false,camera,scroll:location.hash==='#marathons/map'});
})();
