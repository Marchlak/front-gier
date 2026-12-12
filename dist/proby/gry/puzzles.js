"use strict";

function typing(){
  const quote=shuffle([
    tekst("mini_pisanie_tekst_1"),
    tekst("mini_pisanie_tekst_2"),
    tekst("mini_pisanie_tekst_3")
  ])[0];
  const area=el("div","","type-area");
  const prompt=el("div","","type-prompt",area);
  prompt.setAttribute("aria-hidden","true");
  const glyphs=Array.from(quote,char=>el("span",char,"glyph",prompt));
  const input=el("textarea","","type-input",area);
  input.autocomplete="off";input.spellcheck=false;input.autocapitalize="off";
  input.setAttribute("aria-label",tekst("mini_pisanie_aria", {tekst:quote}));
  let start=null;
  function paint(){
    const typed=input.value, cursor=input.selectionEnd;
    glyphs.forEach((g,i)=>{
      g.classList.toggle("correct",i<typed.length && typed[i]===quote[i]);
      g.classList.toggle("incorrect",i<typed.length && typed[i]!==quote[i]);
      g.classList.toggle("cursor",i===cursor);
    });
    prompt.classList.toggle("end-cursor",cursor>=glyphs.length);
  }
  input.maxLength=quote.length;
  listen(input,"paste",e=>e.preventDefault());listen(input,"drop",e=>e.preventDefault());
  listen(input,"beforeinput",e=>{if(e.inputType.startsWith("insert"))start??=performance.now()});
  listen(input,"input",e=>{
    start??=performance.now();paint();
    if(e.isComposing || input.value!==quote)return;
    const speed=Math.floor(quote.length*12000/Math.max(1,performance.now()-start));
    finish(speed>=60,tekst("mini_pisanie_wynik", {predkosc:speed}));
  });
  listen(input,"keyup",paint);listen(input,"click",paint);listen(document,"selectionchange",paint);
  paint();input.focus();
}
function arithmetic(){
  const a=integer(5,16),b=integer(2,7),c=integer(3,10),d=integer(2,17),sign=Math.random()<.5?1:-1;
  const clock=el("div",tekst("wspolne_sekundy", {liczba:15}),"math-clock");clock.setAttribute("role","timer");
  el("div",tekst(sign===1 ? "mini_rachunek_dodawanie" : "mini_rachunek_odejmowanie", {a,b,c,d}),"equation");
  const target=(a+b)*c+sign*d;
  const start=performance.now(),deadline=start+15000;
  function submit(value){
    const elapsed=performance.now()-start;
    const timely=elapsed<15000;
    const detail=timely?tekst("mini_rachunek_odpowiedz", {wynik:value}):tekst("mini_rachunek_czas_minal");
    const seconds=(Math.min(15000,elapsed)/1000).toLocaleString("pl-PL",{maximumFractionDigits:2});
    finish(timely && Number(value)===target,tekst("mini_rachunek_wynik", {odpowiedz:detail, wynik:target, sekundy:seconds}));
  }
  const input=answerForm(tekst("mini_rachunek_pole"),submit,"number");
  input.form.classList.add("math-answer");
  animate(()=>{
    const left=deadline-performance.now();
    clock.textContent=tekst("wspolne_sekundy", {liczba:Math.max(0,Math.ceil(left/1000))});
    clock.classList.toggle("urgent",left<=5000);
    if(left<=0){submit(input.value);return false}
  });
}
function stopwatch(){
  const format=seconds=>tekst("wspolne_sekundy", {liczba:seconds.toLocaleString("pl-PL",{minimumFractionDigits:2,maximumFractionDigits:2})});
  const clock=el("div",format(0),"big clock");
  const start=performance.now();
  let stopped=false;
  const stop=button(tekst("przycisk_stop"),()=>{
    if(stopped)return;
    const elapsed=(performance.now()-start)/1000;
    stopped=true;
    stop.disabled=true;
    clock.textContent=format(elapsed);
    clock.setAttribute("role","status");
    later(3000,()=>finish(elapsed>=9.5 && elapsed<=10.5,tekst("mini_stoper_wynik", {czas:format(elapsed)})));
  });
  animate(()=>{
    if(stopped)return false;
    const seconds=(performance.now()-start)/1000;
    clock.textContent=seconds<2?format(seconds):tekst("mini_stoper_ukryty");
  });
}
function rgb(){
  const target=Array.from({length:3},()=>integer(18,237));
  const swatch=el("div","","swatch");swatch.style.backgroundColor="rgb("+target+")";
  later(2600,()=>{
    const values=[128,128,128];swatch.style.backgroundColor="rgb("+values+")";
    [tekst("mini_kolor_kanal_r"),tekst("mini_kolor_kanal_g"),tekst("mini_kolor_kanal_b")].forEach((channel,i)=>{
      const row=el("label","","slider");el("span",channel,"",row);const range=el("input","","",row);range.type="range";range.min=0;range.max=255;range.value=128;
      const out=el("span",String(values[i]),"",row);listen(range,"input",()=>{values[i]=Number(range.value);out.textContent=range.value;swatch.style.backgroundColor="rgb("+values+")"});
    });
    button(tekst("przycisk_sprawdz"),()=>{
      const error=Math.hypot(...target.map((n,i)=>n-values[i]))/(255*Math.sqrt(3));
      const similarity=Math.round((1-error)*10000)/100;
      play.replaceChildren();
      document.querySelector("#rules").textContent="";
      const comparison=el("div","","color-comparison");
      for(const [name,color] of [[tekst("mini_kolor_wzor"),target],[tekst("mini_kolor_twoj"),values]]){
        const figure=el("figure","","",comparison);
        const sample=el("div","","color-sample",figure);
        sample.style.backgroundColor="rgb("+color.join(",")+")";
        const caption=el("figcaption",name,"",figure);
        el("span",tekst("mini_kolor_rgb", {r:color[0], g:color[1], b:color[2]}),"color-rgb",caption);
      }
      const score=tekst("mini_kolor_wynik", {procent:similarity.toLocaleString("pl-PL",{maximumFractionDigits:2})});
      el("strong",score,"color-similarity");
      const next=button(tekst("przycisk_dalej"),()=>finish(similarity>=85,score));
      next.focus();
    });
  });
}
function clues(line){
  const blocks=[];let n=0;
  for(const on of [...line,0]){if(on)n++;else if(n){blocks.push(n);n=0}}
  return blocks.join(" ")||"0";
}
function nonogram(){
  // Each base grid has a unique solution, as do its rotations and reflections.
  const patterns=[
    ["00100","01110","11111","00100","00100"],["11011","11111","01110","00100","00000"],
    ["00100","01110","11111","01110","00100"],["11111","10000","11110","10000","11111"]
  ];
  let grid=shuffle(patterns)[0].map(row=>Array.from(row,Number));
  if(Math.random()<.5)grid=grid.map(row=>row.reverse());
  for(let n=integer(0,3);n>0;n--)grid=grid[0].map((_,i)=>grid.map(row=>row[i]).reverse());
  const board=el("div","","grid");board.style.gridTemplateColumns="repeat(6,auto)";el("span","","",board);
  for(let col=0;col<5;col++)el("span",clues(grid.map(row=>row[col])),"clue",board);
  const input=[];
  grid.forEach((row,r)=>{el("span",clues(row),"clue",board);row.forEach((_,c)=>{
    const cell=button("",()=>{cell.classList.toggle("ink");cell.setAttribute("aria-pressed",String(cell.classList.contains("ink")))},board);
    cell.className="cell";cell.setAttribute("aria-label",tekst("mini_nonogram_aria", {wiersz:r+1, kolumna:c+1}));input.push(cell);
  })});
  button(tekst("przycisk_sprawdz"),()=>{const drawn=grid.map((row,r)=>row.map((_,c)=>Number(input[r*5+c].classList.contains("ink"))));
    const rows=drawn.filter((row,i)=>clues(row)===clues(grid[i])).length;
    const cols=grid[0].filter((_,i)=>clues(drawn.map(r=>r[i]))===clues(grid.map(r=>r[i]))).length;
    finish(rows===5 && cols===5,tekst("mini_nonogram_wynik", {wiersze:rows, kolumny:cols}));
  });
}
function swaps(){
  const symbols=shuffle(Array.from(tekst("mini_zamiana_symbole"))).slice(0,16);
  const indices=shuffle([...symbols.keys()]).slice(0,2);
  const grid=el("div","","grid");grid.style.gridTemplateColumns="repeat(4,1fr)";
  const cells=symbols.map(s=>el("button",s,"cell",grid));cells.forEach(b=>b.disabled=true);
  later(5200,()=>{cells.forEach(b=>b.textContent=tekst("mini_zamiana_zakryte"));later(400,()=>{
    const [a,b]=indices;[symbols[a],symbols[b]]=[symbols[b],symbols[a]];
    const selected=new Set();
    cells.forEach((cell,i)=>{cell.textContent=symbols[i];cell.disabled=false;listen(cell,"click",()=>{
      cell.disabled=true;cell.classList.add("chosen");selected.add(i);
      if(selected.size===2){const hits=indices.filter(n=>selected.has(n)).length;finish(hits===2,tekst("mini_zamiana_wynik", {trafienia:hits, pierwszy:symbols[a], drugi:symbols[b]}))}
    })});
  })});
}
games.push(
 {id:3,name:tekst("mini_pisanie_nazwa"),symbol:tekst("mini_pisanie_symbol"),rules:tekst("mini_pisanie_zasady"),run:typing},
 {id:4,name:tekst("mini_rachunek_nazwa"),symbol:tekst("mini_rachunek_symbol"),rules:tekst("mini_rachunek_zasady"),run:arithmetic},
 {id:5,name:tekst("mini_stoper_nazwa"),symbol:tekst("mini_stoper_symbol"),rules:tekst("mini_stoper_zasady"),run:stopwatch},
 {id:6,name:tekst("mini_kolor_nazwa"),symbol:tekst("mini_kolor_symbol"),rules:tekst("mini_kolor_zasady"),run:rgb},
 {id:7,name:tekst("mini_nonogram_nazwa"),symbol:tekst("mini_nonogram_symbol"),rules:tekst("mini_nonogram_zasady"),run:nonogram},
 {id:8,name:tekst("mini_zamiana_nazwa"),symbol:tekst("mini_zamiana_symbol"),rules:tekst("mini_zamiana_zasady"),run:swaps}
);

function anagram(){
  const [word,hint]=shuffle([
    [tekst("mini_rozsypanka_slowo_1"),tekst("mini_rozsypanka_wskazowka_1")],
    [tekst("mini_rozsypanka_slowo_2"),tekst("mini_rozsypanka_wskazowka_2")],
    [tekst("mini_rozsypanka_slowo_3"),tekst("mini_rozsypanka_wskazowka_3")],
    [tekst("mini_rozsypanka_slowo_4"),tekst("mini_rozsypanka_wskazowka_4")],
    [tekst("mini_rozsypanka_slowo_5"),tekst("mini_rozsypanka_wskazowka_5")]
  ])[0];
  let letters=shuffle([...word]).join("");if(letters===word)letters=letters.slice(1)+letters[0];
  el("div",letters.split("").join(" "),"big");el("p",hint,"msg");answerForm(tekst("mini_rozsypanka_pole"),v=>finish(v.toLocaleUpperCase("pl-PL")===word.toLocaleUpperCase("pl-PL"),tekst("mini_rozsypanka_wynik", {wpis:v, slowo:word})));
}
function coins(){
  const heavy=integer(0,8),pans=Array(9).fill(0);let weighings=0,guessing=false;
  const status=el("div",tekst("mini_monety_wazenie", {numer:1}),"msg");const grid=el("div","","grid");grid.style.gridTemplateColumns="repeat(3,1fr)";
  const cells=pans.map((_,i)=>button(String(i+1),()=>{
    if(guessing){finish(i===heavy,tekst("mini_monety_wynik", {wybor:i+1, moneta:heavy+1}));return}
    pans[i]=(pans[i]+1)%3;cells[i].textContent=(i+1)+["",tekst("mini_monety_lewa"),tekst("mini_monety_prawa")][pans[i]];
    cells[i].classList.toggle("chosen",pans[i]!==0);update();
  },grid));
  const history=el("div","","msg"), weigh=button(tekst("mini_monety_zwaz"),()=>{
    const result=[tekst("mini_monety_rownowaga"),tekst("mini_monety_lewa_ciezsza"),tekst("mini_monety_prawa_ciezsza")][pans[heavy]];
    const left=pans.flatMap((v,i)=>v===1?[i+1]:[]),right=pans.flatMap((v,i)=>v===2?[i+1]:[]);
    el("div",tekst("mini_monety_historia", {lewa:left.join(", "), prawa:right.join(", "), wynik:result}),"",history);weighings++;
    if(weighings===2){guessing=true;weigh.hidden=true;status.textContent=tekst("mini_monety_wskaz")}
    else status.textContent=tekst("mini_monety_wazenie", {numer:2});
    pans.fill(0);cells.forEach((b,i)=>{b.textContent=i+1;b.classList.remove("chosen")});update();
  });
  function update(){const l=pans.filter(n=>n===1).length;weigh.disabled=!l||l!==pans.filter(n=>n===2).length}
  update();
}
function rhythm(){
  const beat=el("div","","beacon");const key=el("button",tekst("mini_rytm_przycisk"));key.disabled=true;
  const gaps=Array.from({length:4},()=>shuffle([320,460,650])[0]);let time=350;
  const taps=[];const audio=window.AudioContext?new AudioContext():null;
  if(audio){audio.resume().catch(()=>{});controller.signal.addEventListener("abort",()=>audio.close().catch(()=>{}),{once:true})}
  function pulse(){beat.classList.add("on");later(110,()=>beat.classList.remove("on"));
    if(audio?.state==="running"){const osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=590;
      gain.gain.setValueAtTime(.08,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.1);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.11)}
  }
  later(time,pulse);for(const gap of gaps){time+=gap;later(time,pulse)}
  later(time+420,()=>{key.disabled=false;key.focus()});
  listen(key,"click",()=>{const now=performance.now();taps.push(now);pulse();
    if(taps.length===5){const errors=gaps.map((g,i)=>Math.abs(taps[i+1]-taps[i]-g));const hits=errors.filter(ms=>ms<=150).length;finish(hits===4,tekst("mini_rytm_wynik", {trafienia:hits, blad:Math.round(errors.reduce((a,b)=>a+b)/4)}))}
  });
}
function safe(){
  const ctx=board(240),starts=Array.from({length:3},()=>Math.random()*Math.PI*2);
  const angles=starts.slice(),halfGap=.15;let ring=0;
  button(tekst("mini_sejf_zatrzymaj"),()=>{const off=Math.atan2(Math.sin(angles[ring]),Math.cos(angles[ring]));
    if(Math.abs(off)>halfGap){finish(false,tekst("mini_sejf_wynik", {liczba:ring}));return}
    ring++;paint();if(ring===3)finish(true,tekst("mini_sejf_wynik", {liczba:3}));
  });
  function paint(){
    back(ctx);label(ctx,tekst("mini_znak_celu"),300,24,16,"#fab387");
    for(let i=0;i<3;i++){const radius=92-i*23;
      const a=angles[i]-Math.PI/2;ctx.strokeStyle=i<ring?"#a6e3a1":i===ring?"#fab387":"#565c71";ctx.lineWidth=10;ctx.beginPath();ctx.arc(300,126,radius,a+halfGap,a+2*Math.PI-halfGap);ctx.stroke();
    }
  }
  paint();
  animate(t=>{
    for(let i=ring;i<3;i++)angles[i]=starts[i]+t*[1.8,-2.3,2.7][i];
    paint();
  });
}
function linePuzzle(){
  const ctx=board(265),dots=[[220,221],[380,221],[380,107],[220,107],[300,39]];
  const edges=[[0,1],[1,2],[2,3],[3,0],[3,4],[4,2],[0,2],[3,1]];
  const used=new Set(),tolerance=17;let pointer=null,last=null,tip=null;
  function paint(){
    back(ctx);
    edges.forEach(([a,b],i)=>{ctx.strokeStyle=used.has(i)?"#fab387":"#60677b";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(...dots[a]);ctx.lineTo(...dots[b]);ctx.stroke()});
    dots.forEach(([x,y],i)=>{ctx.fillStyle=i===last || (last===null && i===0)?"#fab387":"#cdd6f4";ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill()});
    if(tip && last!==null){ctx.strokeStyle="#fab38780";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...dots[last]);ctx.lineTo(tip.x,tip.y);ctx.stroke()}
  }
  function nearby(p){return dots.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<tolerance)}
  function onOpenEdge(p){
    return edges.some(([a,b],i)=>{
      if(used.has(i)||(a!==last && b!==last))return false;
      const [x,y]=dots[a],dx=dots[b][0]-x,dy=dots[b][1]-y;
      const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy)));
      return Math.hypot(p.x-x-t*dx,p.y-y-t*dy)<=tolerance;
    });
  }
  function move(e){tip=point(e,ctx.canvas);const next=nearby(tip);
    if(!onOpenEdge(tip)){finish(false,tekst("mini_kreska_wynik", {narysowane:used.size, wszystkie:edges.length}));return}
    if(next>=0 && next!==last){const i=edges.findIndex(([a,b])=>(a===last && b===next)||(a===next && b===last));
      if(i<0||used.has(i)){finish(false,tekst("mini_kreska_wynik", {narysowane:used.size, wszystkie:edges.length}));return}used.add(i);last=next;
      if(used.size===edges.length){tip=null;paint();finish(true,tekst("mini_kreska_wynik", {narysowane:used.size, wszystkie:edges.length}));return}
    }paint();
  }
  listen(ctx.canvas,"pointerdown",e=>{if(pointer!==null || nearby(point(e,ctx.canvas))!==0)return;pointer=e.pointerId;last=0;ctx.canvas.setPointerCapture(pointer);paint()});
  listen(ctx.canvas,"pointermove",e=>{if(pointer===e.pointerId)move(e)});
  listen(ctx.canvas,"pointerup",e=>{if(pointer===e.pointerId){move(e);if(!complete)finish(false,tekst("mini_kreska_wynik", {narysowane:used.size, wszystkie:edges.length}))}});
  listen(ctx.canvas,"pointercancel",e=>{if(pointer===e.pointerId)finish(false,tekst("mini_kreska_wynik", {narysowane:used.size, wszystkie:edges.length}))});paint();
}
function mastermind(){
  const codes=[];
  for(const a of "123456")for(const b of "123456")for(const c of "123456")if(a!==b&&b!==c&&c!==a)codes.push(a+b+c);
  function clue(guess,code){let placed=0,elsewhere=0;
    for(let i=0;i<3;i++){if(guess[i]===code[i])placed++;else if(code.includes(guess[i]))elsewhere++}
    return [placed,elsewhere];
  }
  const code=shuffle(codes)[0];let possibilities=codes;const hints=[];
  for(let turn=0;turn<3;turn++){
    let best=null,options=null;
    for(const guess of shuffle(codes)){
      if(guess===code || hints.includes(guess))continue;
      const feedback=clue(guess,code).join();
      const left=possibilities.filter(other=>clue(guess,other).join()===feedback);
      if(!options||left.length<options.length){best=guess;options=left}
      if(left.length===1)break;
    }
    hints.push(best);possibilities=options;
  }
  const list=el("div","","quote");for(const guess of hints){const [p,e]=clue(guess,code);
    el("div",tekst("mini_kod_wskazowka", {proba:guess, na_miejscu:p, inne:e}),"",list)}
  answerForm(tekst("mini_kod_pole"),v=>finish(possibilities.includes(v),tekst("mini_kod_wynik", {wpis:v, kod:possibilities.includes(v)?v:code})));
}
games.push(
 {id:11,name:tekst("mini_rozsypanka_nazwa"),symbol:tekst("mini_rozsypanka_symbol"),rules:tekst("mini_rozsypanka_zasady"),run:anagram},
 {id:13,name:tekst("mini_monety_nazwa"),symbol:tekst("mini_monety_symbol"),rules:tekst("mini_monety_zasady"),run:coins},
 {id:14,name:tekst("mini_rytm_nazwa"),symbol:tekst("mini_rytm_symbol"),rules:tekst("mini_rytm_zasady"),run:rhythm},
 {id:15,name:tekst("mini_sejf_nazwa"),symbol:tekst("mini_sejf_symbol"),rules:tekst("mini_sejf_zasady"),run:safe},
 {id:16,name:tekst("mini_kreska_nazwa"),symbol:tekst("mini_kreska_symbol"),rules:tekst("mini_kreska_zasady"),run:linePuzzle},
 {id:19,name:tekst("mini_kod_nazwa"),symbol:tekst("mini_kod_symbol"),rules:tekst("mini_kod_zasady"),run:mastermind}
);
