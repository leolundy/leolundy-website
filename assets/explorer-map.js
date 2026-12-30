/* Shared country view and parent/embedded dashboard bridge. No data are invented:
   each country/territory marker is anchored to a recorded event. */
(() => {
  const embedded = new URLSearchParams(location.search).get('explorer') === '1' && parent !== window;
  if (embedded) document.documentElement.classList.add('explorer-embedded');
  let latestCamera;
  const notify = (type, payload={}) => { if(embedded){if(type==='ll-explorer-request-view'&&payload.view==='globe'&&!payload.camera&&latestCamera)payload={...payload,camera:latestCamera};if(type==='ll-explorer-layer'&&payload.view)document.documentElement.dataset.explorerView=payload.view;parent.postMessage({type, ...payload}, '*');} };
  const names = {'Ire':'Ireland','N Ireland':'Northern Ireland','Ger':'Germany','Fra':'France','NL':'Netherlands','Mal':'Malta','Hun':'Hungary','AUS':'Australia','USA':'United States','Lichenstein':'Liechtenstein'};
  const countryName = x => names[x] || x;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function offlineBase(map){
    if(!window.LLWorldBoundaries||map.getPane('llWorldBase'))return;
    const pane=map.createPane('llWorldBase');pane.style.zIndex='150';pane.style.pointerEvents='none';
    L.geoJSON(window.LLWorldBoundaries,{pane:'llWorldBase',interactive:false,style:{color:'#b8c5c6',weight:.65,fillColor:'#f6f4eb',fillOpacity:1}}).addTo(map);
    map.attributionControl?.addAttribution('Natural Earth');
  }
  // Summary tiles are local detail actions. They never alter the current map or tab.
  function summaryFlag(key){
    const t=document.createElement('template');
    t.innerHTML=window.MarathonFlags?.html(key)||window.ParkrunFlags?.flag(key)||'';
    const img=t.content.querySelector('img');
    if(img){img.alt='';img.classList.add('explorer-summary-flag');}
    return img;
  }
  function openSummary({title,metrics=[],rows=[],subtitle=''}){
    const old=document.querySelector('.explorer-summary-dialog');
    if(old){old.close();old.remove();}
    const trigger=document.activeElement;
    const dialog=document.createElement('dialog');dialog.className='explorer-summary-dialog';
    dialog.setAttribute('aria-labelledby','explorer-summary-title');
    const head=document.createElement('div');head.className='explorer-summary-head';
    const h=document.createElement('h2');h.id='explorer-summary-title';h.textContent=title;
    const close=document.createElement('button');close.type='button';close.className='explorer-summary-close';close.setAttribute('aria-label','Close');close.textContent='×';close.addEventListener('click',()=>dialog.close());
    head.append(h,close);dialog.append(head);
    if(subtitle){const sub=document.createElement('p');sub.className='explorer-summary-sub';sub.textContent=subtitle;dialog.append(sub);}
    if(metrics.length){const grid=document.createElement('div');grid.className='explorer-summary-metrics';
      for(const [label,value,key] of metrics){const cell=document.createElement('div'),lab=document.createElement('span'),v=document.createElement('strong');lab.textContent=label;v.textContent=value;const flag=key&&summaryFlag(key);if(flag)v.prepend(flag);cell.append(lab,v);grid.append(cell);}dialog.append(grid);}
    if(rows.length){const list=document.createElement('ul');list.className='explorer-summary-list';
      for(const row of rows){const li=document.createElement('li'),label=document.createElement('span'),count=document.createElement('strong');label.textContent=row.name;const flag=row.key&&summaryFlag(row.key);if(flag)label.prepend(flag);count.textContent=row.count;li.append(label,count);list.append(li);}dialog.append(list);}
    document.body.append(dialog);
    dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
    dialog.addEventListener('close',()=>{dialog.remove();if(trigger?.isConnected)trigger.focus({preventScroll:true});},{once:true});
    dialog.showModal();
  }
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

  function configureGlobeButton(button){
    if(!button)return;
    const card=button.closest('.mapcard,.pr-map-card'),surface=card?.querySelector('.mapwrap,.pr-map-frame');
    if(!card||!surface)return;
    let lang=new URLSearchParams(location.search).get('lang')||'en', expanded=false,nativeExpanded=false;
    try{if(!embedded)lang=JSON.parse(localStorage.getItem('ll-site-language-v2'))?.lang||lang;}catch(_){}
    const group=document.createElement('div');group.className='ll-visual-tools';
    const reset=embedded?createTool(2,lang,()=>{
      const county=document.documentElement.dataset.explorerView==='counties';
      notify('ll-explorer-request-view',{view:county?'counties':'map',camera:{region:county?'isles':document.querySelector('#pr-map')?'home':'europe'}});
    }):button;
    const globe=embedded?button:createTool(1,lang,()=>{
      location.href='index.html#'+(document.querySelector('#pr-map')?'parkruns/globe':'marathons/globe');
    });
    const full=createTool(3,lang,()=>{
      if(embedded){notify('ll-explorer-toggle-fullscreen');return;}
      setExpanded(!expanded);
    });
    function paint(){setTool(globe,1,lang);setTool(reset,2,lang);setTool(full,expanded?4:3,lang);}
    function syncExpanded(){
      if(embedded)document.documentElement.classList.toggle('ll-map-expanded',expanded);
      else{card.classList.toggle('ll-map-expanded-local',expanded);document.documentElement.classList.toggle('ll-visual-lock',expanded);}
      paint();requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
    }
    function setExpanded(value){
      expanded=value;syncExpanded();
      if(value&&card.requestFullscreen&&!document.fullscreenElement){
        try{Promise.resolve(card.requestFullscreen()).then(()=>{nativeExpanded=true;}).catch(()=>{});}catch(_){}
      }else if(!value&&document.fullscreenElement===card){document.exitFullscreen?.().catch(()=>{});}
    }
    group.append(globe,reset,full);surface.append(group);paint();
    window.addEventListener('ll:language',e=>{lang=e.detail?.lang||'en';paint();});
    window.addEventListener('message',e=>{
      if(e.source!==parent)return;
      if(e.data?.type==='ll-explorer-language'){lang=e.data.lang;paint();}
      if(embedded&&e.data?.type==='ll-explorer-expanded'&&expanded!==!!e.data.expanded){expanded=!!e.data.expanded;syncExpanded();}
    });
    document.addEventListener('fullscreenchange',()=>{
      if(document.fullscreenElement===card)nativeExpanded=true;
      else if(nativeExpanded){nativeExpanded=false;expanded=false;syncExpanded();}
    });
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||!expanded)return;e.preventDefault();
      if(embedded)notify('ll-explorer-exit-fullscreen');else setExpanded(false);
    });
  }
  function durationSince(date){
    const start=new Date(date+'T12:00:00'),now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
    let years=today.getFullYear()-start.getFullYear(),anchor=new Date(start.getFullYear()+years,start.getMonth(),start.getDate(),12);
    if(anchor>today){years--;anchor=new Date(start.getFullYear()+years,start.getMonth(),start.getDate(),12);}
    let months=(today.getFullYear()-anchor.getFullYear())*12+today.getMonth()-anchor.getMonth(),monthAnchor=new Date(anchor.getFullYear(),anchor.getMonth()+months,anchor.getDate(),12);
    if(monthAnchor>today){months--;monthAnchor=new Date(anchor.getFullYear(),anchor.getMonth()+months,anchor.getDate(),12);}
    return years+'y · '+months+'m · '+Math.floor((today-monthAnchor)/604800000)+'w';
  }
  function countryLayer({map,records,locationMode,countryMode,unit,clearPreset,region,europeZoom,worldwide}) {
    const groups = new Map();
    for(const r of records) {
      if(!r.country || !Number.isFinite(r.lat) || !Number.isFinite(r.lon)) continue;
      if(!groups.has(r.country)) groups.set(r.country,[]);
      groups.get(r.country).push(r);
    }
    const stats=document.querySelector('.map-dashboard .map-summary,.pr-dashboard .pr-map-summary .stats');
    const card=document.createElement('button');card.type='button';card.className=(stats?.classList.contains('stats')?'stat':'box')+' explorer-country-stat explorer-stat-action';card.setAttribute('aria-haspopup','dialog');
    const value=document.createElement('b');value.textContent=String(groups.size);
    const caption=document.createElement('span');caption.className='metric-label';caption.textContent='Countries / territories';
    card.append(value,caption);stats?.append(card);
    const languageLabels={en:'Countries / territories',ga:'Tíortha / críocha',fr:'Pays / territoires',de:'Länder / Gebiete',
      es:'Países / territorios',pt:'Países / territórios',it:'Paesi / territori',nl:'Landen / gebieden',
      pl:'Kraje / terytoria',da:'Lande / territorier',sv:'Länder / territorier',no:'Land / territorier',
      fi:'Maat / alueet','zh-CN':'国家 / 地区','zh-TW':'國家 / 地區',ja:'国・地域',ko:'국가 / 지역',et:'Riigid / territooriumid'};
    function updateCountryAction(){
      const link=embedded&&document.documentElement.dataset.explorerView!=='challenges';
      if(link){card.removeAttribute('aria-haspopup');card.setAttribute('title',document.querySelector('[data-region=world]')?.textContent.trim()||'Worldwide');}
      else {card.setAttribute('aria-haspopup','dialog');card.removeAttribute('title');}
      card.setAttribute('aria-label',groups.size+' '+caption.textContent+(link?' — '+card.title:''));
    }
    function localize(lang){caption.textContent=languageLabels[lang]||languageLabels.en;updateCountryAction();}
    if(embedded)new MutationObserver(updateCountryAction).observe(document.documentElement,{attributes:true,attributeFilter:['data-explorer-view']});
    caption.classList.add('notranslate');caption.setAttribute('translate','no');
    // These controls are translated locally even when the optional machine
    // translation provider is unavailable. The parent owns the selected language.
    window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='ll-explorer-language')localize(e.data.lang);});
    localize(new URLSearchParams(location.search).get('lang')||'en');
    const layer=L.layerGroup(),leaders=L.layerGroup().addTo(layer),entries=[]; let enabled=false,detail=false,lastZoom=null,drillExit=null;

    const sorted=[...groups].sort((a,b)=>countryName(a[0]).localeCompare(countryName(b[0])));
    card.addEventListener('click',()=>{
      if(embedded&&document.documentElement.dataset.explorerView!=='challenges'){if(worldwide)worldwide();else notify('ll-explorer-request-view',{view:'map',camera:{region:'world'}});return;}
      openSummary({title:groups.size+' '+caption.textContent,rows:sorted.map(([key,events])=>({key,name:countryName(key),count:events.reduce((sum,r)=>sum+(r.count||1),0)}))});
    });
    function drill(key){
      const rows=groups.get(key); if(!rows||!enabled)return;
      clearPreset?.(); const bounds=L.latLngBounds(rows.map(r=>[r.lat,r.lon]));
      map.stop();map.invalidateSize({pan:false,animate:false});
      // Clicking a very large country should still reveal its event locations.
      // Keep them visible until the visitor zooms out beyond this chosen extent.
      drillExit=Math.min(exitZoom(),map.getBoundsZoom(bounds,false,L.point(70,80))-.25);
      setDetail(true);
      if(reduced())map.fitBounds(bounds,{padding:[35,40],maxZoom:9,animate:false});
      else map.flyToBounds(bounds,{padding:[35,40],maxZoom:9,duration:1.05});
    }
    for(const [key,rows] of sorted) {
      const n=rows.reduce((s,r)=>s+(r.count||1),0), name=countryName(key);
      const meanLat=rows.reduce((s,r)=>s+r.lat,0)/rows.length, meanLon=rows.reduce((s,r)=>s+r.lon,0)/rows.length;
      const anchor=[...rows].sort((a,b)=>Math.hypot(a.lat-meanLat,a.lon-meanLon)-Math.hypot(b.lat-meanLat,b.lon-meanLon))[0];
      const size=25;
      const span=document.createElement('span');span.className='explorer-country-dot';span.textContent=n;
      const marker=L.marker([anchor.lat,anchor.lon],{keyboard:true,title:name+' · '+n+' '+unit,alt:name+' · '+n+' '+unit,
        icon:L.divIcon({className:'explorer-country-icon',html:span.outerHTML,iconSize:[size,size],iconAnchor:[size/2,size/2]})});
      const tooltip=document.createElement('span');tooltip.textContent=name+' · '+n+' '+unit;marker.bindTooltip(tooltip,{direction:'top'});
      marker.on('click',()=>drill(key));layer.addLayer(marker);entries.push({marker,anchor:L.latLng(anchor.lat,anchor.lon)});
    }
    if(window.LLWorldBoundaries){
      const lookup=new Map([...groups.keys()].map(k=>[countryName(k),k]));
      L.geoJSON(window.LLWorldBoundaries,{
        filter:f=>lookup.has(f.properties.key),
        style:{color:'#e4bb6c',weight:1.55,fillColor:'#e9bf65',fillOpacity:.48},
        onEachFeature:(f,polygon)=>{
          const key=lookup.get(f.properties.key);const rows=groups.get(key);
          const tip=document.createElement('span');tip.textContent=countryName(key)+' · '+rows.reduce((s,r)=>s+(r.count||1),0)+' '+unit;
          polygon.bindTooltip(tip,{sticky:true});polygon.on('click',()=>drill(key));
        }
      }).addTo(layer);
    }
    // All country discs have equal diameter. At world scale a compact collision
    // layout makes the nearby European discs individually clickable, with thin
    // leader lines back to their recorded event locations.
    function layout(){
      if(!enabled||detail||!map._loaded)return;
      leaders.clearLayers();const extent=map.getSize(),used=[],gap=28;
      const candidates=[L.point(0,0)];
      for(let r=gap;r<=gap*6;r+=gap){const n=Math.ceil(2*Math.PI*r/gap);for(let i=0;i<n;i++){const t=2*Math.PI*i/n;candidates.push(L.point(Math.cos(t)*r,Math.sin(t)*r));}}
      const order=[...entries].sort((a,b)=>a.anchor.lat-b.anchor.lat||a.anchor.lng-b.anchor.lng);
      const near=p=>used.some(q=>q.distanceTo(p)<gap);
      const inside=p=>p.x>=15&&p.y>=15&&p.x<=extent.x-15&&p.y<=extent.y-15;
      const blocked=p=>p.y<45||(extent.x>600?(p.x<153&&p.y<215&&p.y>45):(p.x<229&&p.y>extent.y-98));
      for(const row of order){
        const p=map.latLngToContainerPoint(row.anchor);
        if(!inside(p)){row.marker.setLatLng(row.anchor);continue;}
        let q=candidates.map(d=>p.add(d)).find(q=>inside(q)&&!near(q)&&!blocked(q))||candidates.map(d=>p.add(d)).find(q=>inside(q)&&!near(q))||p;
        const at=map.containerPointToLatLng(q);row.marker.setLatLng(at);used.push(q);
        if(q.distanceTo(p)>8)L.polyline([row.anchor,at],{color:'#8b713d',weight:1,opacity:.65,interactive:false}).addTo(leaders);
      }
    }
    // The Venues explorer uses country totals at worldwide/European scale
    // and recorded events at regional scale. Use the actual fitted European extent for this viewport,
    // not a hard-coded zoom level that would differ on desktop and phones.
    const exitZoom=()=>europeZoom?.()??(map.getSize().x<520?3.5:4.25);
    const entryZoom=()=>exitZoom()+.125;
    function setDetail(value){
      if(!enabled)return;
      detail=value;
      document.documentElement.dataset.explorerCountryDetail=value?'events':'countries';
      document.documentElement.dataset.explorerView=value?'map':'countries';
      if(value){
        if(map.hasLayer(layer))map.removeLayer(layer);
        leaders.clearLayers();for(const row of entries)row.marker.setLatLng(row.anchor);
        locationMode?.();
      }else{
        countryMode?.();
        if(!map.hasLayer(layer))layer.addTo(map);
        layout();
      }
    }
    function sync(){
      if(!enabled||!map._loaded)return;
      const zoom=map.getZoom(),preset=region?.();
      // The named region is authoritative, even on a narrow phone where
      // fitting the full island may use a lower numerical Leaflet zoom.
      let next=detail;
      if(preset==='ireland'||preset==='britain'||preset==='home'||preset==='isles'){
        drillExit=null;next=true;
      }else if(preset==='world'||preset==='europe'){
        drillExit=null;next=false;
      }else if(lastZoom===null||Math.abs(zoom-lastZoom)>.001){
        if(detail&&zoom<= (drillExit??exitZoom())){next=false;drillExit=null;}
        else if(!detail&&zoom>=entryZoom())next=true;
      }
      lastZoom=zoom;
      if(next!==detail)setDetail(next);else if(!detail)layout();
    }
    map.on('zoomend moveend resize',sync);
    function show(){
      enabled=true;lastZoom=map.getZoom();drillExit=null;
      const preset=region?.();
      const broad=preset==='world'||preset==='europe';
      const local=preset==='home'||preset==='isles'||preset==='ireland'||preset==='britain';
      setDetail(local||(!broad&&lastZoom>=entryZoom()));
    }
    function hide(){
      enabled=false;detail=false;lastZoom=null;drillExit=null;
      delete document.documentElement.dataset.explorerCountryDetail;
      if(map.hasLayer(layer))map.removeLayer(layer);
      leaders.clearLayers();for(const row of entries)row.marker.setLatLng(row.anchor);
    }
    return {show,hide,get active(){return enabled;},get detailed(){return detail;}};

  }
  function connect({map,apply,challenge,region}){
    if(!embedded)return;
    let active='map';
    const tellCamera=()=>{if(!map?._loaded)return; const c=map.getCenter();latestCamera={lat:c.lat,lon:c.lng,zoom:map.getZoom(),height:map.getSize().y,region:region?.()||null};notify('ll-explorer-camera',latestCamera);};
    map?.on('moveend',tellCamera);
    window.addEventListener('message',e=>{
      if(e.source!==parent||e.data?.type!=='ll-explorer-command')return;
      const d=e.data;
      if(d.view==='challenges'){active='challenges';document.documentElement.dataset.explorerView='challenges';challenge?.();return;}
      active=d.view||'map';document.documentElement.dataset.explorerView=active;
      // Let the responsive map regain its size before asking Leaflet to fly.
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        map?.invalidateSize({pan:false,animate:false});apply(active,d.camera);tellCamera();
      }));
    });
    notify('ll-explorer-ready');
  }
  function cameraFit(map,cam,defaultPreset,clearPreset){
    if(!cam){defaultPreset();return;}
    if(cam.region&&cam.region!=='manual'&&cam.region!=='home'&&cam.region!=='isles'){
      defaultPreset(cam.region);return;
    }
    if(cam.region==='home'||cam.region==='isles'){defaultPreset('home');return;}
    if(!Number.isFinite(cam.lat)||!Number.isFinite(cam.lon)){defaultPreset();return;}
    clearPreset?.();
    const z=Number.isFinite(cam.zoom)?cam.zoom:Math.max(1,Math.min(12,Math.log2(Math.max(100,map.getSize().y)*.46*(cam.z||1)*Math.PI*2*Math.max(.2,Math.cos(cam.lat*Math.PI/180))/256)));
    map.setView([Math.min(80,Math.max(-80,cam.lat)),cam.lon],z,{animate:false});
  }
  window.LLExplorerMap={embedded,notify,countryName,countryLayer,connect,cameraFit,offlineBase,openSummary,durationSince,configureGlobeButton};
  // This independent bridge also keeps the dashboard usable if a remote map library is blocked.
  if(embedded) document.addEventListener('DOMContentLoaded',()=>{
    const root=document.querySelector('.page,main.wrap');
    if(!root)return;
    const send=()=>notify('ll-explorer-height',{height:Math.ceil(root.getBoundingClientRect().height+8)});
    if(window.ResizeObserver)new ResizeObserver(send).observe(root);window.addEventListener('load',send);window.addEventListener('resize',send);
    send();
    window.addEventListener('message',e=>{
      if(e.source!==parent||e.data?.type!=='ll-explorer-command')return;
      if(e.data.view==='challenges') document.documentElement.dataset.explorerView='challenges';
      else document.documentElement.dataset.explorerView=e.data.view||'map';
      setTimeout(send,80);
    });
    // Parent owns navigation when embedded: prevent an iframe from opening another whole site inside itself.
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[href]');if(!a)return;
      const href=a.getAttribute('href');
      if(/^#/.test(href)&&['#marathonAZ','#parkrunExplore'].includes(href)){
        e.preventDefault();notify('ll-explorer-layer',{view:'challenges'});return;
      }
    });
    if(!window.L){
      const mapBox=document.querySelector('#map,#pr-map');
      if(mapBox&&mapBox.id==='map')mapBox.innerHTML='<div class="explorer-map-unavailable">Map service unavailable. The challenges and event records remain accessible below.</div>';
      notify('ll-explorer-ready');
    }
    // Position fixed dialogs in the visible parent viewport rather than the centre of a tall iframe.
    let viewport=null;
    window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='ll-explorer-viewport'){
      viewport=e.data;document.documentElement.style.setProperty('--explorer-visible-top',Math.max(0,viewport.top)+'px');
      document.documentElement.style.setProperty('--explorer-visible-height',Math.max(160,viewport.height)+'px');
    }});
  });
})();
