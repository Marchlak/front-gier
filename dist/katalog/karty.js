"use strict";
const games=[
  {id:"loldle",url:"https://loldle.net/"},
  {id:"jakitohit",url:"https://jakitohit.pl/"},
  {id:"songless",url:"https://lessgames.com/songless"},
  {id:"bandle",url:"https://bandle.app/menu"},
  {id:"krill",url:"https://krillion.io/"},
  {id:"nisza",url:"https://wnisze.pl/"}
];
const cards=document.getElementById("cards");
const segments=document.getElementById("segments");
const count=document.getElementById("count");
const warning=document.getElementById("storage-warning");
const memory=new Set();
function dayKey(date){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}
function key(day,id){return "front-gier:"+day+":"+id}
function isDone(key){
  try{return memory.has(key)||localStorage.getItem(key)==="1"}
  catch{warning.hidden=false;return memory.has(key)}
}
const entries=games.map(game=>{
  const link=document.createElement("a");
  link.className="card";link.href=game.url;link.target="_blank";link.rel="noopener noreferrer";
  const badge=document.createElement("canvas");
  badge.className="badge";
  badge.setAttribute("aria-hidden","true");
  paintBadge(badge,game.id);
  const info=document.createElement("div");info.className="info";
  const domain=document.createElement("span");domain.className="domain";domain.textContent=new URL(game.url).hostname;
  const title=document.createElement("h3");title.textContent=tekst("gra_"+game.id);
  const status=document.createElement("span");status.className="status";status.dataset.znak=tekst("katalog_znak_gotowe");
  const segment=document.createElement("i");segments.append(segment);
  info.append(domain,title,status);link.append(badge,info);cards.append(link);
  function mark(){
    const storageKey=key(dayKey(new Date()),game.id);
    memory.add(storageKey);
    try{localStorage.setItem(storageKey,"1")}catch{warning.hidden=false}
    refresh();
  }
  link.addEventListener("click",mark);
  link.addEventListener("auxclick",event=>{if(event.button===1)mark()});
  return {game,link,status,segment};
});
function refresh(){
  const day=dayKey(new Date());
  let total=0;
  for(const {game,link,status,segment} of entries){
    const done=isDone(key(day,game.id));
    if(done)total++;
    link.classList.toggle("done",done);
    segment.classList.toggle("filled",done);
    status.textContent=done?tekst("katalog_ukonczona"):tekst("katalog_do_zagrania");
    link.setAttribute("aria-label",tekst("katalog_aria_karta", {gra:title.textContent, stan:status.textContent}));
  }
  count.textContent=tekst("katalog_postep", {gotowe:total, wszystkie:games.length});
}
function startDay(){
  refresh();
  const now=new Date(),midnight=new Date(now);
  midnight.setHours(24,0,0,0);
  setTimeout(startDay,midnight-now+50);
}
window.addEventListener("storage",refresh);
window.addEventListener("focus",refresh);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
startDay();
