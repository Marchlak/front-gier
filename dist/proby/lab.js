"use strict";
games.sort((a,b)=>a.id-b.id);
const testing=new URLSearchParams(location.search).has("test");
const review=document.querySelector("#review");
review.hidden=!testing;
const approve=document.querySelector("#approve");
const gameList=document.querySelector("#game-list");
for(const game of games)gameList.add(new Option(tekst("proby_pozycja", {numer:game.id, nazwa:game.name}),String(game.id)));
gameList.addEventListener("change",()=>{location.hash=gameList.value});
const key="front-gier:proby:v1";
function ratings(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function routeId(){return Number(location.hash.slice(1))||1}
function show(id){
  resetGame();active=games.find(g=>g.id===id)||games[0];
  gameList.value=String(active.id);
  document.querySelector("#rules").textContent=active.rules;
  approve.textContent=ratings()[active.id]==="ok"?tekst("proby_zatwierdzona"):tekst("proby_zatwierdz");
  again.hidden=false;again.textContent=active.start ?? tekst("przycisk_start");
  if(active.id===5){el("div",tekst("wspolne_sekundy", {liczba:(0).toLocaleString("pl-PL",{minimumFractionDigits:2})}),"big clock");return}
  const ctx=board(228);back(ctx);
  if(active.id===1)crateArt(ctx,300,109,1.3);
  else if(active.poster)active.poster(ctx);
  else label(ctx,active.symbol,300,149,84,"#fab387");
}
function advance(accept){
  if(!testing)return;
  if(accept){try{localStorage.setItem(key,JSON.stringify({...ratings(),[active.id]:"ok"}))}catch{}}
  const index=games.indexOf(active);
  const next=games[index+1];
  if(next){location.hash=String(next.id);return}
  // Refresh the list so a newly added game is available in an already open tab.
  const id=active.id===20?1:active.id+1;
  location.replace("index.html?test=1&rev="+Date.now()+"#"+id);
}
again.onclick=()=>{
  if(!document.fullscreenElement && document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
  resetGame();document.querySelector("#rules").textContent=active.rules;again.hidden=true;active.run();
};
approve.onclick=()=>advance(true);
document.querySelector("#next").onclick=()=>advance(false);
window.addEventListener("hashchange",()=>show(routeId()));
window.addEventListener("pagehide",()=>clearTimeout(resultNavigation));
window.addEventListener("pageshow",event=>{if(event.persisted)show(routeId())});
show(routeId());
