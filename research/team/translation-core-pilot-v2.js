/* Reusable controlled localization. Page catalogues supply exact original text
   and complete translated units; the renderer never splits a grammatical sentence.
   No existing exclusion is removed, and links, layout and event handlers stay intact. */
(function(){
  'use strict';
  const registrations=[];
  const packs=window.llLocalePacks||[];
  function register(pack){
    if(!document.querySelector(pack.root))return;
    const pending=[];
    for(const record of pack.records){
      const matches=[...document.querySelectorAll(record.selector)];
      if(matches.length!==record.count){
        console.warn('Controlled localization not applied: selector count changed',pack.id,record.selector);
        return;
      }
      for(const el of matches){
        const mode=record.mode;
        const tail=mode==='tail'?el.lastChild:null;
        const read=()=>mode==='attribute'?el.getAttribute(record.attribute):mode==='tail'?tail?.nodeValue:el.textContent;
        const write=value=>{
          if(read()===value)return;
          if(mode==='attribute')el.setAttribute(record.attribute,value);
          else if(mode==='tail')tail.nodeValue=value;
          else el.textContent=value;
        };
        // Do not silently flatten links, nested emphasis or changed source copy.
        if(read()!==record.expected||
           (mode==='text'&&el.children.length)||
           (mode==='tail'&&tail?.nodeType!==3)){
          console.warn('Controlled localization not applied: original text or structure changed',pack.id,record.selector);
          return;
        }
        pending.push({el,record,read,write,originalLang:el.getAttribute('lang')});
      }
    }
    for(const slot of pending){
      slot.el.setAttribute('translate','no');
      slot.el.classList.add('notranslate');
      registrations.push(slot);
    }
  }
  function render(lang){
    for(const {el,record,write,originalLang} of registrations){
      const supported=Object.prototype.hasOwnProperty.call(record.values,lang);
      const effective=supported?lang:'en';
      write(record.values[effective]);
      if(effective==='en'){
        if(originalLang===null)el.removeAttribute('lang');
        else el.setAttribute('lang',originalLang);
      }else el.setAttribute('lang',effective);
    }
  }
  packs.forEach(register);
  window.addEventListener('ll:language',e=>render(e.detail?.lang||'en'));
})();

/* Site-wide GTranslate free widget; original English layout and source files preserved. */
(function () {
  'use strict';
  const bar = document.querySelector('.ll-bar, .header .nav');
  if (!bar || document.querySelector('.ll-translation-trigger')) return;
  const brand = bar.querySelector('.ll-brand, .brand');
  const nav = bar.querySelector('.ll-primary, .navlinks');
  const mobile = bar.querySelector('.ll-mobile, .mobile-menu');
  if (!brand || !nav || !mobile) return;

  // The supported list is shared by every page. English is always the source language.
  const supportedLanguages = [
    'en', 'ga', 'fr', 'de', 'es', 'pt', 'it', 'nl', 'pl',
    'da', 'sv', 'no', 'fi', 'et', 'zh-CN', 'zh-TW', 'ja', 'ko'
  ];
  const preferenceKey = 'll-site-language-v2';
  const providerKey = '__GT_TRANSLATE_LANGS';
  const supported = lang => supportedLanguages.includes(lang);
  function normalizeLanguage(locale) {
    const tag = String(locale || '').replace(/_/g, '-').toLowerCase();
    if (/^zh(?:-|$)/.test(tag)) return /(?:^|-)(hant|tw|hk|mo)(?:-|$)/.test(tag) ? 'zh-TW' : 'zh-CN';
    const base = tag.split('-')[0];
    return base === 'nb' || base === 'nn' ? 'no' : base;
  }
  function browserLanguage() {
    const locale = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    const lang = normalizeLanguage(locale);
    return supported(lang) ? lang : 'en';
  }
  function readStorage(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; }
  }
  const embeddedExplorer = window.parent !== window && new URLSearchParams(location.search).get('explorer')==='1';
  function savePreference(mode, lang) {
    if(!embeddedExplorer) try { localStorage.setItem(preferenceKey, JSON.stringify({mode, lang})); } catch (_) {}
    window.dispatchEvent(new CustomEvent('ll:language',{detail:{lang}}));
  }
  let preference = readStorage(preferenceKey);
  const oldProviderPreference = readStorage(providerKey);
  // Prevent a previously selected, now-excluded language from being restored
  // automatically by the provider. Supported saved preferences are untouched.
  if (oldProviderPreference && !supported(oldProviderPreference.tgtLang)) {
    try { localStorage.removeItem(providerKey); } catch (_) {}
  }
  // Import a previously chosen language from the first implementation, once.
  if (!preference && oldProviderPreference && supported(oldProviderPreference.tgtLang)) {
    preference = {mode:'manual', lang:oldProviderPreference.tgtLang};
  }
  let preferenceMode = preference && preference.mode === 'manual' && supported(preference.lang) ? 'manual' : 'auto';
  let desiredLanguage = preferenceMode === 'manual' ? preference.lang : browserLanguage();
  const initialExplorerLang=new URLSearchParams(location.search).get('lang');
  if(embeddedExplorer && supported(initialExplorerLang))desiredLanguage=initialExplorerLang;
  savePreference(preferenceMode, desiredLanguage);

  // The globe's own JavaScript rewrites this text when its rotation state changes.
  // Localise those two labels ourselves so they remain in the selected language.
  const rotationLabels = {
    en:['Pause rotation','Resume rotation'],
    ga:['Cuir an rothlú ar sos','Lean leis an rothlú'],
    fr:['Mettre en pause','Reprendre la rotation'],
    de:['Drehung anhalten','Drehung fortsetzen'],
    es:['Pausar rotación','Reanudar rotación'],
    pt:['Pausar rotação','Retomar rotação'],
    it:['Sospendi rotazione','Riprendi rotazione'],
    nl:['Rotatie pauzeren','Rotatie hervatten'],
    pl:['Wstrzymaj obrót','Wznów obrót'],
    da:['Sæt rotation på pause','Genoptag rotation'],
    sv:['Pausa rotation','Återuppta rotation'],
    no:['Sett rotasjon på pause','Gjenoppta rotasjon'],
    fi:['Pysäytä pyöriminen','Jatka pyörimistä'],
    'zh-CN':['暂停旋转','继续旋转'],
    'zh-TW':['暫停旋轉','繼續旋轉'],
    ja:['回転を一時停止','回転を再開'],
    ko:['회전 일시 정지','회전 재개'],
    et:['Peata pöörlemine','Jätka pöörlemist'],
  };
  const rotation = document.querySelector('#earth') && document.querySelector('#rotation');
  let displayLanguage = 'en';
  let rotating = rotation ? rotation.textContent.trim() !== 'Resume rotation' : false;
  function localizeRotation() {
    if (!rotation) return;
    const source = rotation.textContent.trim();
    if (source === 'Pause rotation') rotating = true;
    else if (source === 'Resume rotation') rotating = false;
    const labels = rotationLabels[displayLanguage] || rotationLabels.en;
    const label = labels[rotating ? 0 : 1];
    if (rotation.textContent !== label) rotation.textContent = label;
  }
  if (rotation) {
    rotation.setAttribute('translate','no');
    rotation.classList.add('notranslate');
    new MutationObserver(records => {
      if (records.some(record => record.type === 'attributes')) {
        rotating = rotation.getAttribute('aria-pressed') === 'true';
      }
      localizeRotation();
    }).observe(rotation, {childList:true, characterData:true, subtree:true, attributes:true, attributeFilter:['aria-pressed']});
  }

  // Short, context-aware UI translations. The rest of the site remains
  // machine-translated. These labels preserve the control's purpose and avoid
  // literal mistranslations (for example German Speisekarte for site Menu).
  const interfaceLabels = {
    en: ['Menu','Marathons & Ultras','A–Z challenges','Reset view','Ireland','Britain','Europe','Worldwide','Parkruns & Challenges','Challenges'],
    ga: ['Roghchlár','Maratóin agus ultraí','Dúshláin A–Z','Athshocraigh an radharc','Éire','An Bhreatain','An Eoraip','Ar fud an domhain','Parkruns agus dúshláin','Dúshláin'],
    fr: ['Menu','Marathons et ultras','Défis A–Z','Réinitialiser','Irlande','Grande-Bretagne','Europe','Monde','Parkruns et défis','Défis'],
    de: ['Menü','Marathons & Ultras','A–Z-Challenges','Zurücksetzen','Irland','Großbritannien','Europa','Weltweit','Parkruns & Challenges','Challenges'],
    es: ['Menú','Maratones y ultras','Retos A–Z','Restablecer vista','Irlanda','Gran Bretaña','Europa','Mundo','Parkruns y retos','Retos'],
    pt: ['Menu','Maratonas e ultras','Desafios A–Z','Repor vista','Irlanda','Grã-Bretanha','Europa','Mundo','Parkruns e desafios','Desafios'],
    it: ['Menu','Maratone e ultra','Sfide A–Z','Ripristina vista','Irlanda','Gran Bretagna','Europa','Mondo','Parkruns e sfide','Sfide'],
    nl: ['Menu','Marathons & ultralopen','A–Z-uitdagingen','Weergave herstellen','Ierland','Groot-Brittannië','Europa','Wereldwijd','Parkruns & uitdagingen','Uitdagingen'],
    pl: ['Menu','Maratony i ultramaratony','Wyzwania A–Z','Przywróć widok','Irlandia','Wielka Brytania','Europa','Świat','Parkruns i wyzwania','Wyzwania'],
    da: ['Menu','Maraton og ultraløb','A–Z-udfordringer','Nulstil visning','Irland','Storbritannien','Europa','Hele verden','Parkruns og udfordringer','Udfordringer'],
    sv: ['Meny','Maraton och ultralopp','A–Z-utmaningar','Återställ vy','Irland','Storbritannien','Europa','Hela världen','Parkruns och utmaningar','Utmaningar'],
    no: ['Meny','Maraton og ultraløp','A–Z-utfordringer','Tilbakestill visning','Irland','Storbritannia','Europa','Hele verden','Parkruns og utfordringer','Utfordringer'],
    fi: ['Valikko','Maratonit ja ultrat','A–Z-haasteet','Palauta näkymä','Irlanti','Britannia','Eurooppa','Maailma','Parkruns ja haasteet','Haasteet'],
    'zh-CN': ['菜单','马拉松与超马','A–Z 挑战','重置视图','爱尔兰','英国','欧洲','全球','Parkruns 与挑战','挑战'],
    'zh-TW': ['選單','馬拉松與超馬','A–Z 挑戰','重設檢視','愛爾蘭','英國','歐洲','全球','Parkruns 與挑戰','挑戰'],
    ja: ['メニュー','マラソン・ウルトラ','A–Z チャレンジ','表示を戻す','アイルランド','英国','ヨーロッパ','世界','Parkruns とチャレンジ','チャレンジ'],
    ko: ['메뉴','마라톤 및 울트라','A–Z 챌린지','보기 초기화','아일랜드','영국','유럽','전 세계','Parkruns 및 챌린지','챌린지'],
    et:['Menüü','Maratonid ja ultrajooksud','A–Z väljakutsed','Taasta vaade','Iirimaa','Suurbritannia','Euroopa','Kogu maailm','Parkruns ja väljakutsed','Väljakutsed']
  };
  // Controlled localization for ambiguous controls and rules whose meaning
  // depends on exact English words or letter patterns. Never send these strings
  // through the automatic translator. The pattern is inserted without alteration.
  // Entries: Close, Back to, Spelling pattern, Needed, Collected,
  // Qualifying title, spell, initials, contained terms.
  const challengeLanguage = {
    en:['Close','BACK TO','Spell it out','Needed','Collected','Qualifying title:','Spell {p} using distinct event titles.','Collect distinct events with these initials: {p}.','Collect event titles featuring these terms: {p}.'],
    ga:['Dún','AR AIS GO','Patrún litrithe','Ag teastáil','Bailithe','Teideal cáilitheach:','Litrigh {p} le teidil imeachtaí éagsúla.','Bailigh imeachtaí éagsúla leis na túslitreacha seo: {p}.','Bailigh teidil imeachtaí leis na téarmaí seo: {p}.'],
    fr:['Fermer','RETOUR À','Mot à épeler','À obtenir','Obtenu','Titre qualificatif :','Épelez {p} avec des titres d’événements distincts.','Collectez des événements distincts avec ces initiales : {p}.','Collectez des titres d’événements contenant ces termes : {p}.'],
    de:['Schließen','ZURÜCK ZU','Buchstabiermuster','Noch offen','Gesammelt','Qualifizierender Titel:','Bilde {p} aus den Anfangsbuchstaben verschiedener Veranstaltungsnamen.','Sammle verschiedene Veranstaltungen mit diesen Anfangsbuchstaben: {p}.','Sammle Veranstaltungsnamen mit diesen Begriffen: {p}.'],
    es:['Cerrar','VOLVER A','Patrón de letras','Pendiente','Conseguido','Título válido:','Deletrea {p} con los títulos de eventos distintos.','Completa eventos distintos con estas iniciales: {p}.','Completa eventos cuyos títulos contengan estos términos: {p}.'],
    pt:['Fechar','VOLTAR A','Padrão de letras','Em falta','Recolhido','Título qualificativo:','Forma {p} com as iniciais de títulos de eventos distintos.','Completa eventos distintos com estas iniciais: {p}.','Completa eventos cujos títulos contenham estes termos: {p}.'],
    it:['Chiudi','TORNA A','Schema di lettere','Da completare','Completato','Titolo valido:','Componi {p} con le iniziali dei titoli di eventi distinti.','Completa eventi distinti con queste iniziali: {p}.','Completa eventi i cui titoli contengano questi termini: {p}.'],
    nl:['Sluiten','TERUG NAAR','Spellingpatroon','Nog nodig','Verzameld','Kwalificerende titel:','Spel {p} met de beginletters van verschillende evenementnamen.','Verzamel verschillende evenementen met deze beginletters: {p}.','Verzamel evenementnamen met deze termen: {p}.'],
    pl:['Zamknij','WRÓĆ DO','Wzór literowy','Brakuje','Zebrano','Tytuł kwalifikujący:','Ułóż {p} z pierwszych liter nazw różnych wydarzeń.','Zbierz różne wydarzenia o tych pierwszych literach: {p}.','Zbierz wydarzenia, których nazwy zawierają te wyrazy: {p}.'],
    da:['Luk','TILBAGE TIL','Bogstavmønster','Mangler','Samlet','Kvalificerende titel:','Stav {p} med begyndelsesbogstaverne i forskellige løbsnavne.','Saml forskellige løb med disse begyndelsesbogstaver: {p}.','Saml løbsnavne med disse udtryk: {p}.'],
    sv:['Stäng','TILLBAKA TILL','Bokstavsmönster','Saknas','Samlat','Kvalificerande namn:','Stava {p} med begynnelsebokstäver från olika loppnamn.','Samla olika lopp med dessa begynnelsebokstäver: {p}.','Samla loppnamn som innehåller dessa ord: {p}.'],
    no:['Lukk','TILBAKE TIL','Bokstavmønster','Mangler','Samlet','Kvalifiserende navn:','Stav {p} med forbokstavene i forskjellige løpsnavn.','Samle forskjellige løp med disse forbokstavene: {p}.','Samle løpsnavn med disse ordene: {p}.'],
    fi:['Sulje','PALAA SIVULLE','Kirjainkuvio','Puuttuu','Kerätty','Kelpuuttava nimi:','Muodosta {p} eri tapahtumien nimien alkukirjaimista.','Kerää eri tapahtumia, joiden alkukirjaimet ovat: {p}.','Kerää tapahtumia, joiden nimissä on nämä sanat: {p}.'],
    'zh-CN':['关闭','返回','字母组合','待完成','已收集','符合条件的名称：','用不同赛事名称的首字母拼出 {p}。','收集首字母符合以下要求的不同赛事：{p}。','收集名称含有以下原始词语的赛事：{p}。'],
    'zh-TW':['關閉','返回','字母組合','待完成','已收集','符合條件的名稱：','用不同賽事名稱的首字母拼出 {p}。','收集首字母符合以下要求的不同賽事：{p}。','收集名稱含有以下原始詞語的賽事：{p}。'],
    ja:['閉じる','戻る','文字パターン','未達成','達成済み','対象イベント名：','異なる大会名の頭文字を使って {p} を綴ります。','次の頭文字を持つ異なる大会を集めます：{p}。','次の原語を含む大会名を集めます：{p}。'],
    ko:['닫기','돌아가기','글자 패턴','미완료','완료','해당 대회명:','서로 다른 대회명의 첫 글자로 {p}을(를) 완성하세요.','다음 첫 글자에 해당하는 서로 다른 대회를 모으세요: {p}.','다음 원어가 포함된 대회명을 모으세요: {p}.'],
    et:['Sulge','TAGASI','Tähemuster','Vajalik','Kogutud','Sobiv võistluse nimi:','Moodusta {p} eri võistluste nimede algustähtedest.','Kogu eri võistlused, mille algustähed on {p}.','Kogu võistlused, mille nimedes esinevad järgmised sõnad: {p}.']
  };
  const uiKeys={close:0,back:1,spelling:2,needed:3,collected:4,qualifying:5};
  const ruleKeys={spell:6,initials:7,terms:8};
  function keepText(el) {
    if (!el) return;
    el.setAttribute('translate','no');
    el.classList.add('notranslate');
  }
  function applyControlled(el,lang) {
    if (!el) return;
    const labels=challengeLanguage[lang]||challengeLanguage.en;
    if (el.dataset.llUi in uiKeys || el.dataset.llUi==='closeX') {
      keepText(el);
      const translated=el.dataset.llUi==='closeX'?labels[0]+' ×':labels[uiKeys[el.dataset.llUi]];
      const value=lang==='en'?(el.dataset.llUiSource||translated):translated;
      if (el.textContent!==value) el.textContent=value;
    }
    if (el.dataset.llWordRule in ruleKeys) {
      keepText(el);
      const value=lang==='en'?el.dataset.llRuleSource:labels[ruleKeys[el.dataset.llWordRule]].replace('{p}',el.dataset.llPattern);
      if (el.textContent!==value) el.textContent=value;
    }
    if (el.dataset.llAria==='close') {
      keepText(el);
      const aria=lang==='en'?(el.dataset.llAriaSource||labels[0]):labels[0];
      el.setAttribute('aria-label',aria);
      el.title=aria;
    }
  }
  function controlledLabel(el,key,source) {
    if (!el) return el;
    el.dataset.llUi=key;
    el.dataset.llUiSource=source??el.textContent;
    keepText(el);
    applyControlled(el,displayLanguage);
    return el;
  }
  function setChallengeRule(el,title,source,isParkrun=false) {
    const wordRules={
      'Name Badge — LEO':['spell',isParkrun?'L-E-O':'LEO'],
      'Namely':['spell',isParkrun?'LEO LUNDY':'LEOLUNDY'],
      'MARATHON':['spell','MARATHON'],
      'parkrun':['spell','P-A-R-K-R-U-N'],
      'Old MacDonald':['spell','E-I-E-I-O'],
      'Pirates':['initials','7 × C + 1 × R'],
      'Bee Gees':['initials','3 × B + 3 × G'],
      'Staying Alive':['initials','3 × B + 3 × G'],
      'Snakes':['initials','10 × S'],
      'Compass Club':['terms','North · East · South · West'],
      'Creature Feature':['terms','Cow · Shark · Dragon · Rabbit · Bear']
    };
    const r=wordRules[title];
    if (r) {
      el.dataset.llWordRule=r[0];el.dataset.llPattern=r[1];el.dataset.llRuleSource=source;
      keepText(el);applyControlled(el,displayLanguage);
    } else {
      delete el.dataset.llWordRule;delete el.dataset.llPattern;delete el.dataset.llRuleSource;
      el.classList.remove('notranslate');el.removeAttribute('translate');
      el.textContent=source;
    }
  }
  // Dashboards call these helpers while their evidence is being created,
  // before the nodes can be considered for automatic translation.
  window.LLTranslation={original:keepText,label:controlledLabel,challengeRule:setChallengeRule};
  const controlledSelector='[data-ll-ui],[data-ll-word-rule],[data-ll-aria]';
  document.querySelectorAll('.challenge-dialog-close-bottom').forEach(el=>controlledLabel(el,'close'));
  document.querySelectorAll('.detail-back small,#mc-back small').forEach(el=>controlledLabel(el,'back'));
  // All known dialog and map close controls, including dynamically added
  // Leaflet and globe popups. Protect the X and keep the accessible label valid.
  const closeSelector='button[aria-label^="Close"],button.close,button.azclose,button.country-pop-close,button.pr-drawer-close,a.leaflet-popup-close-button';
  function setupClose(el) {
    if (!el.dataset.llAria) {
      el.dataset.llAria='close';el.dataset.llAriaSource=el.getAttribute('aria-label')||'Close';
      if (/^Close\s*×$/i.test(el.textContent.trim())) controlledLabel(el,'closeX');
    }
    applyControlled(el,displayLanguage);
  }
  document.querySelectorAll(closeSelector).forEach(setupClose);
  function localizeControlled(lang) {
    document.querySelectorAll(controlledSelector).forEach(el=>applyControlled(el,lang));
  }

  // Explicit contextual navigation labels, shared across every page.
  const navigationLabels = {
    en:['Home','Research','The Book','Marathons','Parkruns','Contact','Research overview'],
    ga:['Baile','Taighde','An Leabhar','Maratóin','Parkruns','Teagmháil','Forbhreathnú taighde'],
    fr:['Accueil','Recherche','Le livre','Marathons','Parkruns','Contact','Présentation de la recherche'],
    de:['Startseite','Forschung','Das Buch','Marathons','Parkruns','Kontakt','Forschungsübersicht'],
    es:['Inicio','Investigación','El libro','Maratones','Parkruns','Contacto','Resumen de investigación'],
    pt:['Início','Investigação','O livro','Maratonas','Parkruns','Contacto','Visão geral da investigação'],
    it:['Home','Ricerca','Il libro','Maratone','Parkruns','Contatti','Panoramica della ricerca'],
    nl:['Home','Onderzoek','Het boek','Marathons','Parkruns','Contact','Onderzoeksoverzicht'],
    pl:['Strona główna','Badania','Książka','Maratony','Parkruns','Kontakt','Przegląd badań'],
    da:['Forside','Forskning','Bogen','Maratonløb','Parkruns','Kontakt','Forskningsoversigt'],
    sv:['Startsida','Forskning','Boken','Maraton','Parkruns','Kontakt','Forskningsöversikt'],
    no:['Forside','Forskning','Boken','Maraton','Parkruns','Kontakt','Forskningsoversikt'],
    fi:['Etusivu','Tutkimus','Kirja','Maratonit','Parkruns','Yhteystiedot','Tutkimuksen yleiskatsaus'],
    'zh-CN':['首页','研究','著作','马拉松','Parkruns','联系','研究概览'],
    'zh-TW':['首頁','研究','著作','馬拉松','Parkruns','聯絡','研究概覽'],
    ja:['ホーム','研究','書籍','マラソン','Parkruns','お問い合わせ','研究概要'],
    ko:['홈','연구','도서','마라톤','Parkruns','문의','연구 개요'],
    et:['Avaleht','Teadustöö','Raamat','Maratonid','Parkruns','Kontakt','Teadustöö ülevaade']
  };
  const hubLabels={"en": "Research Hub", "ga": "Mol Taighde", "fr": "Pôle de recherche", "de": "Forschungsportal", "es": "Centro de investigación", "pt": "Centro de investigação", "it": "Hub di ricerca", "nl": "Onderzoeksportaal", "pl": "Centrum badawcze", "da": "Forskningsportal", "sv": "Forskningsportal", "no": "Forskningsportal", "fi": "Tutkimusportaali", "zh-CN": "研究中心", "zh-TW": "研究中心", "ja": "研究ハブ", "ko": "연구 허브", "et": "Teadustöö keskus"};
  const journeyLabels={"en": "My running journey", "ga": "Mo thuras reatha", "fr": "Mon parcours de coureur", "de": "Meine Laufgeschichte", "es": "Mi trayectoria como corredor", "pt": "O meu percurso na corrida", "it": "Il mio percorso di corsa", "nl": "Mijn hardloopverhaal", "pl": "Moja biegowa historia", "da": "Min løberejse", "sv": "Min löparresa", "no": "Min løpereise", "fi": "Juoksumatkani", "zh-CN": "我的跑步历程", "zh-TW": "我的跑步歷程", "ja": "私のランニングの歩み", "ko": "나의 러닝 여정", "et": "Minu jooksuteekond"};
  const backLabels={en:'Back',ga:'Siar',fr:'Retour',de:'Zurück',es:'Volver',pt:'Voltar',it:'Indietro',nl:'Terug',pl:'Wstecz',da:'Tilbage',sv:'Tillbaka',no:'Tilbake',fi:'Takaisin','zh-CN':'返回','zh-TW':'返回',ja:'戻る',ko:'뒤로',et:'Tagasi'};
  const navKeys=navigationLabels.en;
  const navItems=[...document.querySelectorAll('nav a')].map(el=>{const home=el.classList.contains('ll-home-icon')||el.textContent.trim()==='Home';const hub=el.textContent.trim()==='Research Hub';return {el,key:home?0:hub?1:navKeys.indexOf(el.textContent.trim()),home,hub}}).filter(x=>x.key>=0);
  function localizeNavigation(lang) {
    const labels=navigationLabels[lang]||navigationLabels.en;
    document.querySelectorAll('[data-ll-back-home]').forEach(el=>{keepText(el);const label=backLabels[lang]||backLabels.en;el.querySelector('[data-ll-back-label]').textContent=label;el.title=labels[0];el.setAttribute('aria-label',label+' — '+labels[0]);});
    for(const {el,key,home,hub} of navItems){
      keepText(el);
      if(home){
        if(!el.classList.contains('ll-home-icon')){
          el.classList.add('ll-home-icon');
          el.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>';
        }
        el.setAttribute('aria-label',labels[key]+' — '+(journeyLabels[lang]||journeyLabels.en));el.title=journeyLabels[lang]||journeyLabels.en;
      } else {const label=hub?(hubLabels[lang]||hubLabels.en):labels[key];if(el.textContent!==label)el.textContent=label;}
    }
    document.querySelectorAll('[data-ll-hub-title],[data-ll-book-title]').forEach(el=>{keepText(el);el.textContent=el.hasAttribute('data-ll-hub-title')?(hubLabels[lang]||hubLabels.en):labels[2];});
  }
  function localizeInterface(lang) {
    localizeNavigation(lang);
    const labels = interfaceLabels[lang] || interfaceLabels.en;
    function setText(el, value) {
      if (!el) return;
      el.setAttribute('translate','no');
      el.classList.add('notranslate');
      if (el.textContent !== value) el.textContent = value;
    }
    setText(mobile.querySelector('summary'), labels[0]);
    setText(document.querySelector('.worldNavTitle > b'),labels[1]);
    setText(document.querySelector('.worldNavTitle > .ll-az-jump'),labels[2]+' ↓');
    for (const el of document.querySelectorAll('#resetView:not(.explorer-globe-return), #resetViewMobile')) {
      setText(el,'↺ '+labels[3]);
      el.setAttribute('aria-label',lang==='en'?'Reset to normal marathon map':labels[3]);
    }
    const regions = {ireland:4,britain:5,europe:6,world:7};
    for (const el of document.querySelectorAll('.map-region[data-region], .pr-map-btn[data-region]')) {
      const field=regions[el.dataset.region];
      if (field !== undefined) setText(el,labels[field]);
    }
    setText(document.querySelector('.pr-heading-label')||document.querySelector('.pr-map-heading > b'),labels[8]);
    setText(document.querySelector('#prChallengesJump'),labels[9]+' ↓');
    const prReset = document.querySelector('#pr-map-reset');
    if (prReset&&!prReset.classList.contains('explorer-globe-return')) {
      setText(prReset.querySelector('.pr-reset-label'),labels[3]);
      prReset.setAttribute('translate','no');
      prReset.classList.add('notranslate');
      prReset.title=labels[3];
      prReset.setAttribute('aria-label',lang==='en'?'Reset to Ireland and Britain':labels[3]);
    }
    // CSS targets only a non-English selection on mobile. English remains
    // pixel-for-pixel as before, including the compact dashboard toolbar.
    document.documentElement.dataset.llLanguage=lang;
    localizeControlled(lang);
  }
  localizeInterface('en');

  // Permanent site-wide translation rule: proper names, named challenges,
  // identity codes and exact recorded results must retain their original spelling.
  // Translate explanatory prose, statuses and instructions instead.
  // Challenge titles are also lookup keys for their rules and visual displays.
  // Observe dynamically rendered map pins/callouts and cloned A–Z templates too.
  let protectedSelectors = [
    '.ll-brand', '.header .brand', 'abbr', 'cite',
    '[data-ll-original]', '.challenge-close', '.stat-close', '.run-close',
    '[data-challenge-close]', '[data-stat-close]', 'button[data-close]',
    '.publication-record h3', '.publication-authors', '.publication-record .publication-journal',
    '.resource-journal', '.resource-title', '.person h3', '.home-book-author',
    'input', 'textarea', 'canvas'
  ];
  if (document.querySelector('.study-publication')) {
    protectedSelectors.push('main h1', '.study-authors');
  }
  if (document.querySelector('#azAlphabet')) {
    protectedSelectors.push(
      '.azletter', '.azglyph', '#azRace', '#azLocation', '#azYear', '#azFinish',
      '.aztop h3', '.azmissing', '.qualifying-letter', '.az-art', '.az-art-number',
      '.rt', '.rm', '.county-popup-race b', '.details dd',
      '.mc-name', '.mc-icon', '.mc-score', '#mc-dialog-title', '#mc-dialog-score',
      '.mc-art-glyph', '.mc-scene-symbol', '.mc-ticket-date', '.mc-ticket-meta',
      '.mc-compass-point > i', '.mc-compass-distance', '.mc-cell', '.mc-bar-value',
      '.mc-stamp-year', '.mc-country-score',
      '.az-tile[data-az-open] .az-tile-title', '.az-tile-number'
    );
  }
  if (document.querySelector('#pr-map')) {
    protectedSelectors.push(
      '.letter b', '.letter.done span', '.letter.done small', '.alpha-sculpture', '#runSet',
      '#runLetter', '#runVenue', '#runDate', '#runTime', '#runPosition', '#runWava',
      '#runAge', '#runEvent', '#runPersonal', '#runPace', '#runLink',
      '#statMetrics strong', '#statList .stat-list-row:not(.head)',
      '.country-venue-head b', '.country-result-date', '.country-result-metrics b',
      '.venue', '.pr-directory-entry b', '.venue-history-row', '#pr-drawer-title',
      '.challenge .ct h3', '.challenge .ci', '.challenge > strong',
      '#challengeTitle', '#challengeIcon', '#challengeProgress', '#challengePercent',
      '.explore-card[data-view^="alpha"] .explore-kicker', '.explore-number',
      '#challengeVisual .token .glyph', '#challengeVisual .token b',
      '#challengeVisual .compass-point .dir', '#challengeVisual .compass-point b',
      '#challengeVisual .farm-letter', '#challengeVisual .farm-post b',
      '#challengeVisual .pirate-coin .coin', '#challengeVisual .pirate-coin b',
      '#challengeVisual .snake-dot', '#challengeVisual .snake-node b',
      '#challengeVisual .route-stop .num', '#challengeVisual .route-stop b',
      '#challengeVisual .bee-line', '#challengeVisual .disco-tile b',
      '#challengeVisual .disco-tile small', '#challengeVisual .origin-title',
      '#challengeVisual .mirror-caption', '#challengeVisual .mirror-time',
      '#challengeVisual .bingo-cell', '#challengeVisual .position-cell',
      '#challengeVisual .compass-point small', '#challengeVisual .repeat-time strong',
      '#challengeVisual .match-number strong', '#challengeVisual .festive-badge'
    );
  }
  if (document.querySelector('#earth')) protectedSelectors.push('#tip h2', '#tip article strong');
  const selector = protectedSelectors.join(',');
  const challengeNames = new Set([...document.querySelectorAll('.challenge .ct h3')]
    .map(el => el.textContent.trim()));
  function markOriginal(el) {
    el.setAttribute('translate', 'no');
    el.classList.add('notranslate');
    if (el.matches('.mc-icon') && /^[A-Z0-9]{3,}$/.test(el.textContent.trim())) {
      el.dataset.llIdentityCode = 'true';
    }
  }

  // Names inside ordinary prose need inline protection, not an exemption for
  // the entire paragraph. Add verified new personal names here as the site grows.
  const personalNames = [
    'Leo Lundy, PhD', 'Leo Lundy', 'LeoLundy.com', 'Leo', 'LEO', 'Lundy',
    'Richard B. Reilly', 'Neil Fleming', 'Alejandro Lopez Valdes',
    'Dominika Wilczyńska', 'Clodagh O’Keeffe', "Clodagh O'Keeffe",
    'Lindsay J. Sedgwick', 'Pascal Comte', 'Leonel Wallau Noronha',
    'Rik Vercoe', 'Traviss Wilcox', 'Michael Haydon',
    'Paul Laursen', 'Mateusz Ziemba', 'Ewelina Cichoń', 'Marcin Dornowski'
  ];
  const namePattern = new RegExp(
    '(^|[^\\p{L}\\p{N}])(' + personalNames.sort((a,b) => b.length-a.length)
      .map(name => name.replace(/[.*+?^$\\{}()|[\]\\]/g, '\\$&')).join('|') +
    ')(?![\\p{L}\\p{N}])', 'gu'
  );
  const excludedNameParents = '[translate="no"],.notranslate,script,style,noscript,template,title,svg,code,pre,textarea,select,option';
  function protectPersonalNames(node) {
    if (!node || !node.parentElement || node.parentElement.closest(excludedNameParents)) return;
    const value = node.nodeValue;
    if (!value || !value.trim()) return;
    namePattern.lastIndex = 0;
    const matches = [...value.matchAll(namePattern)];
    if (!matches.length) return;
    if (matches.length === 1 && value.trim() === matches[0][2] &&
        node.parentElement.childNodes.length === 1) {
      markOriginal(node.parentElement);
      return;
    }
    const fragment = document.createDocumentFragment();
    let end = 0;
    for (const match of matches) {
      const start = match.index + match[1].length;
      if (start > end) fragment.append(value.slice(end, start));
      const span = document.createElement('span');
      markOriginal(span);
      span.textContent = match[2];
      fragment.append(span);
      end = start + match[2].length;
    }
    if (end < value.length) fragment.append(value.slice(end));
    node.replaceWith(fragment);
  }
  function protect(el) {
    if (!el) return;
    if (el.nodeType === 3) { protectPersonalNames(el); return; }
    if (el.nodeType !== 1 || el.matches('script,style,noscript,template,svg,option')) return;
    if (el.matches(closeSelector)) setupClose(el);
    for (const child of el.querySelectorAll(closeSelector)) setupClose(child);
    if (el.matches(controlledSelector)) applyControlled(el,displayLanguage);
    for (const child of el.querySelectorAll(controlledSelector)) applyControlled(child,displayLanguage);
    if (el.matches(selector)) markOriginal(el);
    for (const child of el.querySelectorAll(selector)) markOriginal(child);
    if (challengeNames.size) {
      const headings = el.querySelectorAll('.challenge-visual-title');
      for (const heading of headings) {
        if (challengeNames.has(heading.textContent.trim())) markOriginal(heading);
      }
      if (el.matches('.challenge-visual-title') && challengeNames.has(el.textContent.trim())) markOriginal(el);
    }
    if (el.closest(excludedNameParents)) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(protectPersonalNames);
  }
  protect(document.body);
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) protect(node);
  }).observe(document.body, { childList: true, subtree: true });

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'll-translation-trigger notranslate';
  button.setAttribute('translate', 'no');
  button.setAttribute('aria-label', 'Choose website language');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'll-language-popover');
  button.title = 'Translate website';
  button.innerHTML = '<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.4 4 5.6 4 9.5s-1.4 7.1-4 9.5c-2.6-2.4-4-5.6-4-9.5s1.4-7.1 4-9.5Z"/></svg><span class="ll-translation-code">EN</span>';
  const pop = document.createElement('div');
  pop.id = 'll-language-popover';
  pop.className = 'll-translation-popover notranslate';
  pop.setAttribute('translate', 'no');
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-labelledby', 'll-language-heading');
  pop.hidden = true;
  pop.innerHTML = '<h2 class="ll-translation-heading" id="ll-language-heading">Language / Translate</h2><div class="gtranslate_wrapper" id="ll-gtranslate-widget"></div><div class="ll-translation-quick-actions"><button type="button" class="ll-translation-english-reset" aria-label="Return to original English">English (EN)</button><button type="button" class="ll-translation-browser-reset" aria-label="Use browser language automatically" title="Use browser language">Auto</button></div><p class="ll-translation-status" role="status">Loading languages…</p><p class="ll-translation-note">Automatic translation by GTranslate. English is the original version; some names and figures remain unchanged.</p>';
  const status = pop.querySelector('.ll-translation-status');
  const code = button.querySelector('.ll-translation-code');

  if (getComputedStyle(bar).position === 'static') bar.classList.add('ll-translation-anchor');
  bar.appendChild(button);
  document.body.appendChild(pop);

  function positionPopup() {
    if (pop.hidden) return;
    const rect = button.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.max(12, Math.min(rect.right - pw, innerWidth - pw - 12)) + 'px';
    const below = rect.bottom + 8;
    const y = below + ph <= innerHeight - 12 ? below : Math.max(12, rect.top - ph - 8);
    pop.style.top = y + 'px';
  }
  function positionButton() {
    const desktop = nav.getClientRects().length > 0;
    bar.classList.toggle('ll-translation-desktop', desktop);
    button.toggleAttribute('data-desktop', desktop);
    if (desktop) {
      // The desktop navigation shifts left only as a group; its individual links,
      // font sizes, spacing, bar height and brand remain unchanged.
      button.removeAttribute('data-compact');
      button.removeAttribute('data-fallback');
      button.style.removeProperty('left');
    } else {
      const bounds = bar.getBoundingClientRect();
      const start = brand.getBoundingClientRect().right;
      const end = mobile.getBoundingClientRect().left;
      const free = end - start;
      const compact = free < 80;
      const width = compact ? 34 : 58;
      button.toggleAttribute('data-compact', compact);
      button.toggleAttribute('data-fallback', free < width + 10);
      button.style.left = Math.round(end - bounds.left - width - Math.min(12, (free - width) / 2) - bar.clientLeft) + 'px';
    }
    button.setAttribute('data-ready', '');
    positionPopup();
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(positionButton);
    [bar, brand, nav, mobile, pop].forEach(el => observer.observe(el));
  }
  addEventListener('resize', positionButton, { passive: true });
  addEventListener('scroll', positionPopup, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(positionButton);
  positionButton();

  function close(focus) {
    pop.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (focus) button.focus();
  }
  button.addEventListener('click', () => {
    if (!pop.hidden) { close(true); return; }
    pop.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    positionPopup();
    loadWidget();
    const select = pop.querySelector('select');
    if (select) select.focus({preventScroll:true});
  });
  document.addEventListener('pointerdown', e => {
    if (!pop.hidden && !pop.contains(e.target) && !button.contains(e.target)) close(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); e.stopPropagation(); close(true); }
  }, true);
  function languageLabel(value) {
    const lang = String(value || 'en').split('|').pop() || 'en';
    displayLanguage = supported(lang) ? lang : 'en';
    code.textContent = displayLanguage.startsWith('zh-') ? 'ZH' : displayLanguage.toUpperCase();
    button.title = 'Translate website (' + displayLanguage.toUpperCase() + ')';
    localizeRotation();
    localizeInterface(displayLanguage);
    window.dispatchEvent(new CustomEvent('ll:language',{detail:{lang:displayLanguage}}));
  }
  // Browser detection is performed before loading the provider, so English visits
  // don't contact GTranslate unless the language selector is opened.
  window.gtranslateSettings = {
    default_language: 'en', native_language_names: true,
    languages: supportedLanguages,
    detect_browser_language: false, wrapper_selector: '#ll-gtranslate-widget',
    select_language_label: 'Select language'
  };
  const reset = pop.querySelector('.ll-translation-browser-reset');
  const englishReset = pop.querySelector('.ll-translation-english-reset');
  function updateQuickActions() {
    englishReset.setAttribute('aria-pressed',String(preferenceMode === 'manual' && desiredLanguage === 'en'));
    reset.setAttribute('aria-pressed',String(preferenceMode === 'auto'));
  }
  updateQuickActions();
  let programmaticChange = false;
  function applyLanguage(select, lang) {
    const value = 'en|' + lang;
    if (select.value !== value) {
      select.value = value;
      programmaticChange = true;
      try { select.dispatchEvent(new Event('change', {bubbles:true})); }
      finally { programmaticChange = false; }
    } else {
      languageLabel(value);
      if (lang !== 'en') watchTranslation(select);
      else status.hidden = true;
    }
  }
  reset.addEventListener('click', () => {
    preferenceMode = 'auto';
    desiredLanguage = browserLanguage();
    savePreference(preferenceMode, desiredLanguage);
    updateQuickActions();
    const select = pop.querySelector('select');
    if (select) applyLanguage(select, desiredLanguage);
    else loadWidget();
  });
  englishReset.addEventListener('click', () => {
    preferenceMode = 'manual';
    desiredLanguage = 'en';
    savePreference(preferenceMode,desiredLanguage);
    updateQuickActions();
    const select = pop.querySelector('select');
    if (select) applyLanguage(select,'en');
    else {
      try { localStorage.removeItem(providerKey); } catch (_) {}
      languageLabel('en');
    }
  });
  let watchTimer;
  function watchTranslation(select) {
    clearInterval(watchTimer);
    const requested = select.value;
    if (!requested || requested === 'en|en') { status.hidden = true; return; }
    status.textContent = 'Translating…';
    status.hidden = false;
    const began = Date.now();
    watchTimer = setInterval(() => {
      const translator = window.__GT && window.__GT.translator;
      if (translator && translator.error) {
        clearInterval(watchTimer);
        status.textContent = 'Translation could not be completed. Choose English or try a language again.';
        status.hidden = false;
        // The provider restores English on service failure. Reflect the stored preference.
        try {
          const providerPreference = readStorage(providerKey);
          if (!providerPreference || !providerPreference.tgtLang) {
            select.value = 'en|en';
            languageLabel('en');
          }
        } catch (_) {}
      } else if (translator && translator.finished) {
        clearInterval(watchTimer);
        status.hidden = true;
      } else if (Date.now() - began > 20000) {
        clearInterval(watchTimer);
        status.textContent = 'Translation is taking longer than expected. Please check your connection.';
      }
    }, 350);
  }
  let widgetRequested = false;
  function loadWidget() {
    if (widgetRequested) return;
    widgetRequested = true;
    const script = document.createElement('script');
    script.src = 'https://cdn.gtranslate.net/widgets/latest/dropdown.js';
    script.async = true;
    const timeout = setTimeout(() => {
      if (!pop.querySelector('select')) status.textContent = 'Translation service is taking longer than expected. Please check your connection or reload.';
    }, 10000);
    script.addEventListener('load', () => {
      clearTimeout(timeout);
      const select = pop.querySelector('select');
      if (!select) {
        status.textContent = 'Translation service is unavailable. Please reload to try again.';
        return;
      }
      status.hidden = true;
      const etOption=[...select.options].find(option=>option.value.split('|').pop()==='et');
      if(etOption)etOption.textContent='Eesti';
      if (!pop.hidden && document.activeElement === button) select.focus({preventScroll:true});
      select.addEventListener('change', () => {
        if (!select.value) return;
        const lang = select.value.split('|').pop();
        if (!supported(lang)) return;
        if (!programmaticChange) {
          preferenceMode = 'manual';
          desiredLanguage = lang;
          savePreference(preferenceMode, desiredLanguage);
          updateQuickActions();
        }
        languageLabel(select.value);
        watchTranslation(select);
        const lib = window.gt_translate_script;
        if (lib) lib.addEventListener('error', () => {
          clearInterval(watchTimer);
          status.textContent = 'Translation could not load. Check your connection and reload the page.';
          status.hidden = false;
          select.value = 'en|en';
          languageLabel('en');
        }, {once:true});
      });
      // The widget selects an existing provider preference, if present. Apply
      // our browser/manual preference even when English was explicitly chosen.
      applyLanguage(select, desiredLanguage);
      positionPopup();
    });
    script.addEventListener('error', () => {
      clearTimeout(timeout);
      status.textContent = 'Translation service could not load. Check your connection and reload to try again.';
      languageLabel('en');
    });
    document.head.appendChild(script);
  }
  if(embeddedExplorer) window.addEventListener('message', e=>{
    if(e.source!==window.parent||e.data?.type!=='ll-explorer-language'||!supported(e.data.lang))return;
    if(desiredLanguage===e.data.lang)return;
    desiredLanguage=e.data.lang; preferenceMode='manual'; updateQuickActions();
    const select=pop.querySelector('select');
    if(select)applyLanguage(select,desiredLanguage);
    else if(desiredLanguage!=='en')loadWidget();
    else languageLabel('en');
  });
  // Show the original English while a new translation is loading.
  if (desiredLanguage !== 'en') loadWidget();
})();
