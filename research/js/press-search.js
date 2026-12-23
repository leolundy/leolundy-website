/* The archive is fully readable without JS; enhance with search when available. */
document.querySelectorAll(".media-search").forEach(box=>{
 const page=box.closest("main"), input=box.querySelector("input"), result=box.querySelector(".search-results");
 const sections=Array.from(page.querySelectorAll(".country-section")), jump=page.querySelector(".country-jump");
 const normalize=s=>s.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
 box.hidden=false;
 function filter(){
  const q=normalize(input.value.trim());let visible=0;
  sections.forEach(section=>{
   const country=section.querySelector("h2").textContent;
   let found=0;
   section.querySelectorAll(".press-item").forEach(item=>{
    const match=normalize(country+" "+item.textContent).includes(q);
    item.hidden=!match;if(match){found++;visible++;}
   });
   section.hidden=found===0;
  });
  jump.hidden=!!q;
  result.textContent=q?visible+" matching "+(visible===1?"article":"articles"):"";
 }
 input.addEventListener("input",filter);filter();
});
