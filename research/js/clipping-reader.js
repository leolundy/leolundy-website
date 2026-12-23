/* Open the unchanged scan in a scrollable, accessible viewport-sized reader. */
(() => {
 const links = [...document.querySelectorAll('a[data-clipping]')];
 if (!links.length || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
 const dialog = document.createElement('dialog');
 dialog.className = 'clipping-reader';
 dialog.setAttribute('aria-labelledby','clipping-reader-title');
 dialog.innerHTML = '<div class="reader-toolbar"><h2 id="clipping-reader-title">Newspaper clipping</h2><div class="reader-controls"><button type="button" data-reader="out" aria-label="Zoom out">−</button><span class="reader-percent" aria-live="polite">100%</span><button type="button" data-reader="in" aria-label="Zoom in">+</button><button type="button" data-reader="fit">Fit width</button><button type="button" data-reader="actual">100%</button><button type="button" data-reader="close" autofocus>Close ×</button></div></div><div class="reader-scroll" tabindex="0" aria-label="Scrollable newspaper scan"><img class="reader-scan" alt=""></div>';
 document.body.append(dialog);
 const scan=dialog.querySelector('img'), scroll=dialog.querySelector('.reader-scroll'), percentage=dialog.querySelector('.reader-percent');
 let originalWidth=1, scale=1, trigger=null;
 const setScale=value=>{
  scale=Math.max(.15,Math.min(5,value));
  scan.style.width=Math.round(originalWidth*scale)+'px';
  percentage.textContent=Math.round(scale*100)+'%';
 };
 const fit=()=>setScale(Math.min(2,(scroll.clientWidth-32)/originalWidth));
 dialog.querySelector('[data-reader="out"]').addEventListener('click',()=>setScale(scale/1.25));
 dialog.querySelector('[data-reader="in"]').addEventListener('click',()=>setScale(scale*1.25));
 dialog.querySelector('[data-reader="fit"]').addEventListener('click',fit);
 dialog.querySelector('[data-reader="actual"]').addEventListener('click',()=>setScale(1));
 dialog.querySelector('[data-reader="close"]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{
  scan.removeAttribute('src');
  document.documentElement.classList.remove('reader-open');
  if(trigger&&trigger.isConnected&&!trigger.closest('[hidden]'))trigger.focus({preventScroll:true});
 });
 scan.addEventListener('load',()=>{if(dialog.open){originalWidth=scan.naturalWidth||originalWidth;fit();}});
 links.forEach(link=>{
  link.setAttribute('aria-haspopup','dialog');
  link.addEventListener('click',event=>{
   if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   const card=link.closest('.clipping-item'), img=card?.querySelector('img');
   if(!img)return;
   event.preventDefault();
   trigger=link;originalWidth=Number(img.getAttribute('width'))||img.naturalWidth||1;
   dialog.querySelector('h2').textContent=card.querySelector('h2').textContent;
   scan.alt=img.alt;
   document.documentElement.classList.add('reader-open');
   dialog.showModal();scroll.scrollTop=0;scroll.scrollLeft=0;
   fit();scan.src=img.currentSrc||img.src;
  });
 });
})();
