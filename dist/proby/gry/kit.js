"use strict";
const games = [];
const play = document.querySelector("#play");
const again = document.querySelector("#again");
let active, controller, complete, resultNavigation;
function resetGame() {
  clearTimeout(resultNavigation);
  controller?.abort();
  controller = new AbortController();
  document.querySelector(".result-banner")?.remove();
  play.inert=false;play.replaceChildren(); complete=false;
}
function listen(target,event,fn) { target.addEventListener(event,fn,{signal:controller.signal}); }
function later(ms,fn) {
  const id=setTimeout(fn,ms);
  controller.signal.addEventListener("abort",()=>clearTimeout(id),{once:true});
}
function animate(fn) {
  const signal=controller.signal;
  const start=performance.now();
  function frame(now) {
    if (!signal.aborted && !complete && fn((now-start)/1000)!==false) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function el(tag,txt="",cls="",parent=play) {
  const node=document.createElement(tag);node.textContent=txt;
  if(cls) node.className=cls;
  parent.append(node);return node;
}
function button(txt,fn,parent=play) {
  const b=el("button",txt,"",parent);listen(b,"click",fn);return b;
}
function integer(lo,hi) { return lo+Math.floor(Math.random()*(hi-lo+1)); }
function shuffle(items) {
  const list=[...items];
  for(let i=list.length-1;i>0;i--){const j=integer(0,i);[list[i],list[j]]=[list[j],list[i]];}
  return list;
}
function navigateAfterResult(destination,banner) {
  again.hidden=true;
  const duration=7000;
  const deadline=performance.now()+duration;
  const timer=el("div",tekst("wspolne_sekundy", {liczba:7}),"return-countdown",banner);
  timer.setAttribute("role","timer");
  function tick() {
    const left=deadline-performance.now();
    if(left<=0){location.assign(destination);return}
    const seconds=Math.ceil(left/1000);
    timer.textContent=tekst("wspolne_sekundy", {liczba:seconds});
    resultNavigation=setTimeout(tick,left-(seconds-1)*1000);
  }
  tick();
}
function finish(win, detail) {
  if(complete)return;
  controller.abort();complete=true;
  play.inert=true;
  const banner=el("aside","","result-banner",document.querySelector(".machine"));
  el("div",win?tekst("proby_powrot"):tekst("proby_przegrana"),win?"win outcome":"lose outcome",banner);
  if(detail)el("div",detail,"result-detail",banner);
  banner.setAttribute("role","status");
  const day=new URLSearchParams(location.search).get("day");
  const validDay=/^\d{4}-\d{2}-\d{2}$/.test(day);
  const localTest=testing && location.protocol!=="chrome-extension:";
  const stats=localTest?"statystyki.html?gra="+active.id:"../seria/index.html"+(validDay?"?day="+day:"");
  navigateAfterResult(stats,banner);
}
function board(height=235) {
  const canvas=el("canvas");
  canvas.setAttribute("aria-label",active.name);
  const ctx=canvas.getContext("2d");
  let previous=null;
  function fit() {
    const rect=canvas.getBoundingClientRect();
    const density=Math.min(window.devicePixelRatio || 1,2);
    const w=Math.max(1,Math.round(rect.width*density)), h=Math.max(1,Math.round(rect.height*density));
    if(previous && canvas.width===w && canvas.height===h)return;
    const copy=previous && document.createElement("canvas");
    if(copy){
      copy.width=canvas.width;copy.height=canvas.height;
      copy.getContext("2d").drawImage(canvas,0,0);
    }
    canvas.width=w;canvas.height=h;
    const scale=Math.min(w/600,h/height);
    ctx.setTransform(scale,0,0,scale,(w-600*scale)/2,(h-height*scale)/2);
    back(ctx);
    if(copy) ctx.drawImage(copy,-previous.e/previous.a,-previous.f/previous.d,copy.width/previous.a,copy.height/previous.d);
    previous=ctx.getTransform();
  }
  fit();
  const observer=new ResizeObserver(fit);
  observer.observe(canvas);
  controller.signal.addEventListener("abort",()=>observer.disconnect(),{once:true});
  return ctx;
}
function point(event,canvas) {
  const rect=canvas.getBoundingClientRect();
  const matrix=canvas.getContext("2d").getTransform();
  return {x:((event.clientX-rect.left)*canvas.width/rect.width-matrix.e)/matrix.a,
          y:((event.clientY-rect.top)*canvas.height/rect.height-matrix.f)/matrix.d};
}
function label(ctx,text,x,y,size=18,color="#cdd6f4") {
  ctx.fillStyle=color;ctx.font="bold "+size+"px system-ui";ctx.textAlign="center";ctx.fillText(text,x,y);
}
function back(ctx) {
  const m=ctx.getTransform();
  const left=-m.e/m.a, top=-m.f/m.d;
  const w=ctx.canvas.width/m.a, h=ctx.canvas.height/m.d;
  ctx.fillStyle="#171b29";ctx.fillRect(left,top,w,h);
  ctx.strokeStyle="#252b3e";ctx.lineWidth=1;ctx.beginPath();
  for(let x=Math.floor(left/24)*24;x<left+w;x+=24){ctx.moveTo(x,top);ctx.lineTo(x,top+h)}
  for(let y=Math.floor(top/24)*24;y<top+h;y+=24){ctx.moveTo(left,y);ctx.lineTo(left+w,y)}
  ctx.stroke();
}
function hold(b,down,up) {
  let pressed=false;
  function start(){if(!pressed){pressed=true;down()}}
  function stop(){if(pressed){pressed=false;up()}}
  listen(b,"pointerdown",e=>{b.setPointerCapture(e.pointerId);start()});
  listen(b,"pointerup",stop);listen(b,"pointercancel",stop);
  listen(b,"keydown",e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();start()}});
  listen(b,"keyup",e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();stop()}});
  listen(window,"blur",stop);
}
function answerForm(caption,check,type="text") {
  const form=el("form","","controls");const input=el("input","","",form);
  input.type=type;input.required=true;input.autocomplete="off";input.setAttribute("aria-label",caption);input.placeholder=caption;
  el("button",tekst("przycisk_sprawdz"),"",form);listen(form,"submit",e=>{e.preventDefault();check(input.value.trim())});input.focus();return input;
}
