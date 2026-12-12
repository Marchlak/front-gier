"use strict";
function crateArt(ctx,x,y,scale=1) {
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  function face(points,fill){ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle="#282331";ctx.lineWidth=2;ctx.stroke()}
  ctx.fillStyle="#10111cb0";ctx.beginPath();ctx.ellipse(6,64,100,14,0,0,Math.PI*2);ctx.fill();
  face([[-91,-38],[60,-38],[88,-55],[-60,-55]],"#ffc78b");
  face([[60,-38],[88,-55],[88,36],[60,57]],"#9f623f");
  face([[-91,-38],[60,-38],[60,57],[-91,57]],"#d89760");
  face([[-91,-15],[60,-15],[60,-7],[-91,-7]],"#745347");
  for(const a of [-78,39]){ctx.fillStyle="#444657";ctx.fillRect(a,-38,11,95);ctx.fillStyle="#c1b6a4";for(const b of [-30,45])ctx.fillRect(a+3,b,4,4)}
  ctx.fillStyle="#504336";ctx.fillRect(-28,-19,23,17);ctx.fillStyle="#f1c99b";ctx.fillRect(-20,-15,6,9);
  label(ctx,tekst("mini_skrzynka_strzalki"),-17,34,24,"#694e43");ctx.restore();
}
const returnPhoto = new Image();
returnPhoto.src = "media/powrot.png";

async function crate(){
  const signal=controller.signal;
  // CS:GO Case + Knife Opening Sound Effect — https://www.youtube.com/watch?v=0YQPHTrHbvA
  const sound=new Audio("media/otwarcie.ogg");
  sound.volume=.65;
  sound.play().catch(()=>{});
  signal.addEventListener("abort",()=>sound.pause(),{once:true});
  try { await returnPhoto.decode(); } catch {
    if (!signal.aborted) {el("p",tekst("mini_skrzynka_blad"));again.hidden=false}
    return;
  }
  if(signal.aborted)return;
  const ctx=board(225);
  const target=28;
  const pitch=112, duration=matchMedia("(prefers-reduced-motion: reduce)").matches?.65:7.15;
  animate(t=>{
    const f=Math.min(t/duration,1),offset=target*pitch*(1-(1-f)**3);
    back(ctx);
    for(let i=0;i<34;i++){
      const x=300+i*pitch-offset;if(x < -60 || x > 660)continue;
      ctx.fillStyle="#2c3041";ctx.fillRect(x-53,45,106,120);
      ctx.imageSmoothingEnabled=true;
      const h=100*returnPhoto.height/returnPhoto.width;
      ctx.drawImage(returnPhoto,x-50,48+(100-h)/2,100,h);
      ctx.fillStyle="#a6e3a1";ctx.fillRect(x-53,160,106,5);
    }
    ctx.fillStyle="#f9d49f";ctx.beginPath();ctx.moveTo(292,31);ctx.lineTo(308,31);ctx.lineTo(300,45);ctx.fill();
    if(f===1){
      later(500,()=>finish(true,tekst("mini_skrzynka_wynik")));
      return false;
    }
  });
}
games.push({id:1,name:tekst("mini_skrzynka_nazwa"),genre:tekst("mini_skrzynka_rodzaj"),symbol:tekst("mini_skrzynka_symbol"),rules:tekst("mini_skrzynka_zasady"),start:tekst("mini_skrzynka_start"),run:crate});

function circle(){
  const ctx=board(290);back(ctx);

  let pts=[],pointer=null;
  function add(p){
    const prev=pts.at(-1);
    if(prev && Math.hypot(p.x-prev.x,p.y-prev.y)<1)return;
    pts.push(p);
    if(prev){ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(p.x,p.y);ctx.lineWidth=4;ctx.lineCap="round";ctx.strokeStyle="#fab387";ctx.stroke()}
  }
  listen(ctx.canvas,"pointerdown",e=>{
    if(pointer!==null)return;pointer=e.pointerId;ctx.canvas.setPointerCapture(pointer);
    back(ctx);pts=[];add(point(e,ctx.canvas));
  });
  listen(ctx.canvas,"pointermove",e=>{if(e.pointerId===pointer)add(point(e,ctx.canvas))});
  listen(ctx.canvas,"pointercancel",()=>{pointer=null;pts=[];back(ctx)});
  listen(ctx.canvas,"pointerup",e=>{
    if(e.pointerId!==pointer)return;add(point(e,ctx.canvas));pointer=null;
    if(pts.length<9){finish(false,tekst("mini_kolo_krotki_slad"));return}
    const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
    const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const steps=pts.slice(1).map((p,i)=>distance(p,pts[i]));
    const length=steps.reduce((a,b)=>a+b,0);
    const radii=pts.map(p=>Math.hypot(p.x-cx,p.y-cy));
    const r=steps.reduce((sum,d,i)=>sum+d*(radii[i]+radii[i+1])/2,0)/length;
    if(r<17){finish(false,tekst("mini_kolo_za_male"));return}
    const err=steps.reduce((sum,d,i)=>sum+d*Math.abs(radii[i+1]-r),0)/length/r;
    const gap=distance(pts[0],pts.at(-1))/(2*r);
    const perimeter=Math.abs(length/(2*Math.PI*r)-1);
    let sweep=0;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];const delta=Math.atan2(b.y-cy,b.x-cx)-Math.atan2(a.y-cy,a.x-cx);
      sweep+=Math.atan2(Math.sin(delta),Math.cos(delta));
    }
    const coverage=Math.min(1,Math.abs(sweep)/(2*Math.PI));
    const percent=Math.round(100*Math.max(0,1-2*err-.6*gap-.55*perimeter)*coverage);
    ctx.setLineDash([4,5]);ctx.strokeStyle="#a6e3a1";ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    finish(percent>=85,tekst("mini_kolo_wynik", {procent:percent}));
  });
}
games.push({id:2,name:tekst("mini_kolo_nazwa"),genre:tekst("mini_kolo_rodzaj"),symbol:tekst("mini_kolo_symbol"),rules:tekst("mini_kolo_zasady"),start:tekst("mini_kolo_start"),run:circle,
poster(ctx){ctx.strokeStyle="#fab387";ctx.lineWidth=5;ctx.beginPath();ctx.arc(300,112,71,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#a6e3a1";ctx.beginPath();ctx.arc(371,112,7,0,Math.PI*2);ctx.fill()}});

function basket(){
  const ctx=board(),hoop=integer(330,510),floor=205,startX=50;
  const rimY=110,ballRadius=9,gravity=456;
  let charging=false,began=0,speed=0,flight=null,endTime=Infinity,scored=false;
  const launch=el("button",tekst("mini_kosz_przycisk"));
  hold(launch,()=>{if(flight!==null)return;began=performance.now();charging=true},()=>{
    if(!charging)return;
    charging=false;
    flight=performance.now();
    speed=230+Math.min((flight-began)/1450,1)*330;
    const vy=speed*.83;
    const discriminant=vy*vy-2*gravity*(180-rimY);
    const rimTime=discriminant>0?(vy+Math.sqrt(discriminant))/gravity:Infinity;
    scored=Math.abs(startX+speed*.7*rimTime-hoop)+ballRadius<=22;
    const floorTime=(vy+Math.sqrt(vy*vy+2*gravity*(floor-ballRadius-180)))/gravity;
    const edgeTime=(600-ballRadius-startX)/(speed*.7);
    endTime=scored?rimTime:Math.min(floorTime,edgeTime);
    launch.disabled=true;
  });
  animate(()=>{
    back(ctx);ctx.fillStyle="#596477";ctx.fillRect(0,floor,600,4);ctx.fillRect(hoop+25,70,6,56);
    ctx.strokeStyle="#fab387";ctx.lineWidth=4;ctx.strokeRect(hoop-22,109,45,3);
    const t=flight===null?0:Math.min((performance.now()-flight)/1000,endTime);
    const x=startX+speed*.7*t,y=180-speed*.83*t+gravity*t*t/2;
    ctx.fillStyle="#f5a66f";ctx.beginPath();ctx.arc(x,y,ballRadius,0,Math.PI*2);ctx.fill();
    if(charging){ctx.fillStyle="#363a4c";ctx.fillRect(40,217,180,7);ctx.fillStyle="#a6e3a1";ctx.fillRect(40,217,180*Math.min((performance.now()-began)/1450,1),7)}
    if(t===endTime){
      finish(scored,tekst(scored ? "mini_kosz_trafiony" : "mini_kosz_pudlo", {procent:Math.round((speed-230)/330*100)}));
      return false;
    }
  });
}
function cups(){
  const ctx=board(205),order=[0,1,2],shell=integer(0,2),moves=[];
  for(let i=0;i<5;i++){const pair=shuffle([0,1,2]).slice(0,2);moves.push(pair)}
  const segment=.58, reveal=1.2;
  function paint(id,x,y,open){
    if(open && id===shell){ctx.fillStyle="#fab387";ctx.beginPath();ctx.ellipse(x,151,15,7,0,0,7);ctx.fill()}
    ctx.fillStyle="#969dbe";ctx.beginPath();ctx.moveTo(x-24,y-49);ctx.lineTo(x+24,y-49);ctx.lineTo(x+37,y+12);ctx.lineTo(x-37,y+12);ctx.closePath();ctx.fill();
    ctx.fillStyle="#616782";ctx.fillRect(x-39,y+12,78,8);
  }
  let applied=0;
  animate(t=>{
    back(ctx);const age=Math.max(0,t-reveal);const index=Math.min(5,Math.floor(age/segment));
    while(applied<index){const [a,b]=moves[applied++];[order[a],order[b]]=[order[b],order[a]]}
    for(let i=0;i<3;i++){let x=150+150*i,y=130;
      if(t<reveal)y-=42*Math.min(1,(reveal-t)*5);
      if(t>=reveal && index<5){const [a,b]=moves[index],f=age/segment-index;
        if(i===a||i===b){x+=150*((i===a?b:a)-i)*(1-Math.cos(Math.PI*f))/2;y+=(i===a?-1:1)*22*Math.sin(Math.PI*f)}}
      paint(order[i],x,y,t<reveal);
    }
    if(index===5){const row=el("div","","controls");const cups=[tekst("mini_kubki_lewy"),tekst("mini_kubki_srodkowy"),tekst("mini_kubki_prawy")];cups.forEach((name,i)=>button(name,()=>finish(order[i]===shell,tekst("mini_kubki_wynik", {wybor:name.toLowerCase(), kubek:cups[order.indexOf(shell)].toLowerCase()})),row));return false}
  });
}
function train(){
  const ctx=board(180),goal=integer(375,500),speed=integer(110,155),decel=115;
  const start=performance.now(),stopTime=speed/decel;
  const elapsed=()=>(performance.now()-start)/1000;
  let brakeAt=Infinity;
  const brake=button(tekst("mini_peron_hamuj"),()=>{brakeAt=elapsed();brake.disabled=true});
  animate(()=>{
    const t=elapsed(),coast=Math.min(t,brakeAt),slowing=Math.min(t-coast,stopTime);
    const x=Math.min(580,speed*(coast+slowing)-decel*slowing*slowing/2);
    back(ctx);ctx.fillStyle="#8f99a7";ctx.fillRect(0,133,600,3);ctx.fillStyle="#a6e3a1";ctx.fillRect(goal-18,137,36,6);label(ctx,tekst("mini_znak_celu"),goal,68,18,"#a6e3a1");
    ctx.fillStyle="#89b4fa";ctx.fillRect(x-63,85,125,40);ctx.fillRect(x+68,85,92,40);
    ctx.fillStyle="#484f67";ctx.fillRect(x-9,91,18,34);
    for(const n of [-48,-30,20,39,82,103])ctx.fillRect(x+n,92,12,12);
    ctx.fillStyle="#a6adc8";for(const n of [-45,40,85,140]){ctx.beginPath();ctx.arc(x+n,127,7,0,7);ctx.fill()}
    if(slowing>=stopTime || x===580){
      const scale=ctx.getTransform().a*ctx.canvas.clientWidth/ctx.canvas.width;
      const offset=Math.round(Math.abs(x-goal)*scale);
      const position=offset===0?tekst("mini_peron_srodek"):tekst(x<goal ? "mini_peron_przed" : "mini_peron_za", {odleglosc:offset});
      finish(Math.abs(x-goal)<=18,tekst("mini_peron_wynik", {pozycja:position, odleglosc:Math.round(18*scale)}));
      return false;
    }
  });
}
function race(){
  const ctx=board(220),times=shuffle([3.1,3.24,3.38,3.52]);
  const competitors=[tekst("mini_wyscig_zawodnik_a"),tekst("mini_wyscig_zawodnik_b"),tekst("mini_wyscig_zawodnik_c"),tekst("mini_wyscig_zawodnik_d")].map((name,i)=>({name,time:times[i]}));
  const fastest=Math.min(...times);
  const winner=competitors.find(c=>c.time===fastest);
  const colors=["#fab387","#94e2d5","#cba6f7","#89b4fa"];
  animate(t=>{
    back(ctx);ctx.fillStyle="#f3efe0";ctx.fillRect(535,9,4,202);
    competitors.forEach((c,i)=>{
      const f=Math.min(t/c.time,1),y=43+i*48;
      const x=64+(535-64)*(f+.035*Math.sin(f*2*Math.PI+i)*Math.sin(f*Math.PI))+Math.min(38,Math.max(0,t-c.time)*100);
      label(ctx,c.name,27,y,20,colors[i]);
      ctx.fillStyle=colors[i];ctx.beginPath();ctx.ellipse(x-17,y-4,17,5,0,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.arc(x-20,y-12,9,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#242535";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x-20,y-12,5,0,Math.PI*1.6);ctx.stroke();
      ctx.strokeStyle=colors[i];ctx.beginPath();ctx.moveTo(x-3,y-6);ctx.lineTo(x,y-15);ctx.stroke();
    });
    if(t>3.7){const row=el("div","","controls");competitors.forEach(c=>button(c.name,()=>finish(c===winner,tekst("mini_wyscig_wynik", {wybor:c.name, zwyciezca:winner.name})),row));return false}
  });
}
function lander(){
  const ctx=board(260),surface=218-17,capacity=1.65;
  let y=27,v=10,fuel=capacity,on=false,last=performance.now();
  function advance(){
    const now=performance.now();
    let remaining=(now-last)/1000;
    last=now;
    while(remaining>0){
      const burn=on && fuel>0;
      const acceleration=burn?-74:28;
      const dt=Math.min(remaining,1/120,burn?fuel:Infinity);
      // A braking lander can touch down and start rising within the same step.
      const falling=burn?Math.min(dt,Math.max(0,-v/acceleration)):dt;
      if(y+(v+acceleration*falling/2)*falling>=surface){
        const impact=Math.sqrt(Math.max(0,v*v+2*acceleration*(surface-y)));
        if(burn)fuel-=Math.min(dt,2*(surface-y)/(v+impact));
        y=surface;v=impact;
        paint(false);
        finish(impact<=24,tekst("mini_ladowanie_wynik", {predkosc:impact.toLocaleString("pl-PL",{maximumFractionDigits:2})}));
        return false;
      }
      y+=(v+acceleration*dt/2)*dt;
      v+=acceleration*dt;
      if(y<=16){y=16;v=Math.max(0,v)}
      if(burn)fuel-=dt;
      remaining-=dt;
    }
    return true;
  }
  const thruster=el("button",tekst("mini_ladowanie_ciag"));
  hold(thruster,()=>{if(advance())on=true},()=>{if(advance())on=false});
  function paint(burn){
    back(ctx);ctx.fillStyle="#718399";ctx.fillRect(0,222,600,38);ctx.fillStyle="#a6e3a1";ctx.fillRect(255,218,90,4);
    if(burn){ctx.fillStyle="#fab387";ctx.beginPath();ctx.moveTo(290,y+10);ctx.lineTo(310,y+10);ctx.lineTo(300,y+32);ctx.fill()}
    ctx.fillStyle="#cdd6f4";ctx.fillRect(286,y-9,28,21);ctx.fillStyle="#89b4fa";ctx.fillRect(294,y-5,12,8);
    ctx.strokeStyle="#bbc1d0";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(289,y+9);ctx.lineTo(279,y+17);ctx.moveTo(311,y+9);ctx.lineTo(321,y+17);ctx.stroke();
    label(ctx,tekst(v<0 ? "mini_ladowanie_w_gore" : "mini_ladowanie_w_dol", {predkosc:Math.ceil(Math.abs(v))}),81,32,17);label(ctx,tekst("mini_ladowanie_paliwo"),495,29,12);ctx.fillStyle="#fab387";ctx.fillRect(460,36,70*fuel/capacity,5);
  }
  animate(()=>{
    if(!advance())return false;
    paint(on && fuel>0);
  });
}
function candy(){
  const ctx=board(205),bottom=178,mark=85,rate=integer(19,31),overflow=141;
  let began=null;
  const colors=["#fab387","#cba6f7","#89b4fa","#a6e3a1"];
  const drops=Array.from({length:70},(_,i)=>({
    x:212+43*(i%5)+integer(-5,5),color:colors[integer(0,colors.length-1)]
  }));
  const weight=()=>began===null?0:Math.min(overflow,(performance.now()-began)*rate/1000);
  function paint(g){
    back(ctx);ctx.strokeStyle="#8994b0";ctx.lineWidth=3;ctx.strokeRect(188,24,222,154);
    label(ctx,tekst("mini_zelki_kreska"),454,mark+4,16);ctx.fillStyle="#a6adc8";ctx.fillRect(408,mark-1,12,2);
    for(let i=0;i<Math.min(drops.length,Math.floor(g/2));i++){
      const d=drops[i],grams=(i+1)*2;
      const y=Math.min(bottom-5,bottom+5-(bottom-mark)*grams/100);
      ctx.fillStyle=d.color;ctx.beginPath();ctx.ellipse(d.x,y,14,5,0,0,Math.PI*2);ctx.fill();
    }
  }
  function showWeight(mass){
    const grams=Math.round(mass);
    const opis=tekst(mass===overflow ? "mini_zelki_pelne" : "mini_zelki_wynik", {masa:grams});
    finish(grams>=95 && grams<=105,opis);
  }
  const control=el("button",tekst("mini_zelki_syp"));
  hold(control,()=>{began=performance.now()},()=>{
    const mass=weight();
    paint(mass);
    showWeight(mass);
  });
  animate(()=>{
    const mass=weight();
    paint(mass);
    if(mass===overflow){showWeight(mass);return false}
  });
}
games.push(
 {id:9,name:tekst("mini_kosz_nazwa"),symbol:tekst("mini_kosz_symbol"),rules:tekst("mini_kosz_zasady"),run:basket},
 {id:10,name:tekst("mini_kubki_nazwa"),symbol:tekst("mini_kubki_symbol"),rules:tekst("mini_kubki_zasady"),run:cups},
 {id:12,name:tekst("mini_peron_nazwa"),symbol:tekst("mini_peron_symbol"),rules:tekst("mini_peron_zasady"),run:train},
 {id:17,name:tekst("mini_wyscig_nazwa"),symbol:tekst("mini_wyscig_symbol"),rules:tekst("mini_wyscig_zasady"),run:race},
 {id:18,name:tekst("mini_ladowanie_nazwa"),symbol:tekst("mini_ladowanie_symbol"),rules:tekst("mini_ladowanie_zasady"),run:lander},
 {id:20,name:tekst("mini_zelki_nazwa"),symbol:tekst("mini_zelki_symbol"),rules:tekst("mini_zelki_zasady"),run:candy}
);
