"use strict";
const send = message => chrome.runtime.sendMessage({...message,path:location.pathname});
async function playStage(step, signal) {
  const host = document.createElement("aside");
  const root = host.attachShadow({mode:"closed"});
  const style = document.createElement("style");
  style.textContent = `
    :host {
      all:initial; position:fixed; bottom:12px; left:12px; z-index:2147483646;
      --mono:"JetBrains Mono","DejaVu Sans Mono",monospace;
    }
    div {
      box-sizing:border-box; display:flex; flex-wrap:wrap; align-items:center; gap:7px;
      max-width:calc(100vw - 24px); max-height:calc(100dvh - 28px); overflow:auto;
      padding:8px 11px; background:#171526; color:#fff2d6;
      border:2px solid #b68b65; outline:2px solid #161322;
      box-shadow:inset 0 0 0 2px #382e3f, 0 4px 0 2px #141223;
      font:600 13px/1.45 var(--mono);
    }
    span { flex:1 1 auto; min-width:0; overflow-wrap:anywhere; }
    span:not(:only-child) { flex-basis:14em; }
    footer { display:flex; gap:7px; flex-wrap:wrap; }
    strong {
      color:#ffb65c; text-transform:uppercase; letter-spacing:.04em;
      white-space:nowrap; text-shadow:1px 2px #842f2b;
    }
    strong::before {
      content:""; display:inline-block; width:15px; height:15px; margin-right:7px;
      vertical-align:-2px; background:currentColor;
      clip-path:polygon(40% 0,60% 0,60% 20%,67% 20%,67% 33%,100% 33%,100% 47%,
        87% 47%,87% 60%,73% 60%,73% 80%,80% 80%,80% 100%,67% 100%,67% 93%,
        53% 93%,53% 80%,47% 80%,47% 93%,33% 93%,33% 100%,20% 100%,20% 80%,
        27% 80%,27% 60%,13% 60%,13% 47%,0 47%,0 33%,33% 33%,33% 20%,40% 20%);
    }
    button {
      border:2px solid #161424; background:#29263e; color:#ffe9ca;
      box-shadow:0 2px #10101b,inset 0 2px #fff4,inset 0 -3px #10121e43;
      padding:7px 10px; font:800 13px var(--mono); text-transform:uppercase; cursor:pointer;
    }
    button:last-child { background:#ffaf50; color:#22192b; }
    button:enabled:hover { filter:brightness(1.14); }
    button:enabled:active { transform:translateY(2px); }
    button:focus-visible { outline:2px solid white; outline-offset:1px; }
    button:disabled { opacity:.65; cursor:wait; }
    @media (max-width:560px) { span:not(:only-child) { flex-basis:100%; } }
  `;
  const panel = document.createElement("div");
  const label = document.createElement("span");
  function showStage() {
    const patrol = document.createElement("strong");
    patrol.textContent = tekst("panel_patrol");
    const mode = step.progress ? opisWyniku(step.game, step.progress) : nazwaTrybu(step.mode);
    const separator = tekst("wspolne_separator");
    label.replaceChildren(patrol, separator + [nazwaGry(step.game), mode].filter(Boolean).join(separator));
  }
  showStage();
  panel.append(label);
  root.append(style,panel);
  // Keep the patrol controls clickable when the game opens its results in a modal.
  function placePanel() {
    const dialogs = document.querySelectorAll("dialog:modal");
    const parent = dialogs[dialogs.length-1] || document.fullscreenElement || document.documentElement;
    if (host.parentElement !== parent) parent.append(host);
  }
  signal.addEventListener("abort",() => host.remove(),{once:true});
  document.addEventListener("toggle",placePanel,{capture:true,signal});
  document.addEventListener("fullscreenchange",placePanel,{signal});
  placePanel();
  const message = (type,extra={}) => send({type,day:step.day,index:step.index,...extra});
  // Only expose the escape hatch on an explicit context-menu gesture.
  const skip = document.createElement("button");
  skip.type = "button";
  skip.textContent = tekst("panel_pomin");
  function dismiss() {
    skip.removeEventListener("blur",dismiss);
    skip.remove();
  }
  let canSkip = true;
  panel.addEventListener("contextmenu",event=>{
    if (!event.isTrusted || !canSkip) return;
    event.preventDefault();
    if (skip.isConnected) return dismiss();
    panel.append(skip);
    skip.addEventListener("blur",dismiss);
    skip.focus();
  });
  skip.addEventListener("keydown",event=>{ if (event.key === "Escape") dismiss(); });
  skip.addEventListener("click",async event=>{
    if (!event.isTrusted || skip.disabled) return;
    dismiss();
    if (!window.confirm(tekst("panel_pomin_pytanie",{gra:nazwaGry(step.game)}))) return;
    skip.disabled=true;
    try {
      const response=await message("skipGame",{game:step.game});
      if(!response?.ok) throw Error();
    } catch {
      skip.disabled=false;
      label.textContent=tekst("panel_nieaktywny");
    }
  });
  function review(score, advanceAt) {
    canSkip = step.game === "LoLdle" && advanceAt === undefined;
    dismiss();
    const result = [nazwaGry(step.game), nazwaTrybu(step.mode), opisWyniku(step.game, score)].filter(Boolean).join(tekst("wspolne_separator"));
    const next = document.createElement("button");
    next.type = "button";
    next.textContent = step.game === "Celuj w niszę!" ? tekst("panel_podsumowanie") : tekst("panel_dalej");
    const stop = document.createElement("button");
    stop.type = "button";
    stop.textContent = tekst("przycisk_stop");
    let timer;
    signal.addEventListener("abort",() => clearTimeout(timer),{once:true});
    async function act(type) {
      clearTimeout(timer);
      next.disabled = stop.disabled = true;
      try {
        const response = await message(type);
        if (!response?.ok) throw new Error("Nieaktywny etap patrolu");
        if (type === "stop") {
          advanceAt = null;
          next.disabled = stop.disabled = false;
          render();
        }
      } catch (error) {
        console.debug("Front Gier:",error.message);
        label.textContent = tekst("panel_wznow", {wynik:result});
      }
    }
    function render() {
      stop.hidden = typeof advanceAt !== "number";
      if (stop.hidden) {
        label.textContent = advanceAt === null ? tekst("panel_zatrzymano", {wynik:result}) : result;
        return;
      }
      const left = advanceAt - Date.now();
      if (left <= 0) {
        void act("advance");
        return;
      }
      const seconds = Math.ceil(left / 1000);
      label.textContent = tekst("panel_odliczanie", {wynik:result, sekundy:seconds});
      timer = setTimeout(render, left - (seconds-1)*1000);
    }
    next.addEventListener("click",event => {
      if (event.isTrusted && !next.disabled) void act("next");
    });
    stop.addEventListener("click",event => {
      if (event.isTrusted && !stop.disabled) void act("stop");
    });
    const controls = document.createElement("footer");
    controls.append(stop,next);
    panel.append(controls);
    render();
  }
  if (step.savedScore && !step.waitingForBonus) { review(step.savedScore,step.advanceAt); return; }
  let lastAnswers = "";
  let showingHint = false;
  async function check() {
    if (signal.aborted) return;
    try {
      const path = location.pathname.replace(/\/$/, "");
      const expected = new URL(step.url).pathname.replace(/\/$/, "");
      const inGame = step.game === "Bandle" ? ["/menu","/daily","/game","/post-game"].includes(path) : path === expected;
      const result = inGame ? await readers[step.game](step) : null;
      if (result?.answers && !result.score) {
        const snapshot = JSON.stringify(result.answers);
        if (snapshot !== lastAnswers && (await message("answers",{answers:result.answers}))?.ok) lastAnswers = snapshot;
      }
      if (result?.songs) {
        const state = await message("songResults",{songs:result.songs});
        if (!state || signal.aborted) return;
        step = state;
        if (step.savedScore) { review(step.savedScore,step.advanceAt); return; }
        showStage();
      }
      if (result?.hint) {
        label.textContent = result.hint;
        showingHint = true;
      } else if (showingHint) {
        showStage();
        showingHint = false;
      }
      if (typeof result === "string" || result?.score) {
        const payload = typeof result === "string" ? {score:result} : result;
        const response = await message("result",payload);
        if (signal.aborted) return;
        if (response?.waitingForBonus) {
          step.savedScore = payload.score;
        } else {
          if (response?.ok) review(payload.score,response.advanceAt);
          if (!response) label.textContent = tekst("panel_nieaktywny");
          return;
        }
      }
    } catch (error) { console.debug("Front Gier:",error.message); }
    setTimeout(check,900);
  }
  await check();
}

(() => {
  const isLol = location.origin === "https://loldle.net";
  let path;
  let controller;
  async function followRoute() {
    const nextPath = location.pathname.replace(/\/$/,"");
    if (path === nextPath) return;
    path = nextPath;
    controller?.abort();
    controller = new AbortController();
    const {signal} = controller;
    const scanUntil = performance.now()+5000;
    while (!signal.aborted) {
      const request = {type:"state"};
      if (isLol) {
        request.lolProgress = lolProgress();
        // Wait briefly for LoLdle's list on resume, then fall back to its normal result reader.
        request.scanPending = !(nextPath.slice(1) in request.lolProgress) && performance.now() < scanUntil;
      }
      const step = await send(request);
      if (!step || signal.aborted) return;
      if (!step.waitingForModes) return playStage(step,signal);
      // LoLdle may still be rendering the daily progress after a mode change.
      await new Promise(resolve => setTimeout(resolve,900));
    }
  }
  const sync = () => followRoute().catch(error => console.debug("Front Gier:",error.message));
  if (isLol) window.navigation.addEventListener("currententrychange",sync);
  sync();
})();
