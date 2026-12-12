"use strict";
const send = message => chrome.runtime.sendMessage({...message,path:location.pathname});
async function playStage(step, signal) {
  const host = document.createElement("aside");
  const root = host.attachShadow({mode:"closed"});
  const style = document.createElement("style");
  style.textContent = `:host{all:initial;position:fixed;bottom:12px;left:12px;z-index:2147483646}
    div{display:flex;align-items:center;gap:12px;max-width:85vw;padding:9px 13px;border:1px solid #585b70;border-radius:8px;
    background:#181825;color:#cdd6f4;font:14px/1.35 system-ui,sans-serif;box-shadow:0 2px 12px #1117}
    button{border:0;border-radius:5px;background:#fab387;color:#181825;padding:7px 12px;font:700 14px system-ui;cursor:pointer}`;
  const panel = document.createElement("div");
  const label = document.createElement("span");
  function showStage() {
    label.textContent = [tekst("panel_patrol"), nazwaGry(step.game), step.progress ? opisWyniku(step.game, step.progress) : nazwaTrybu(step.mode)].filter(Boolean).join(tekst("wspolne_separator"));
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
  function review(score, advanceAt) {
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
    panel.append(stop,next);
    render();
  }
  if (step.savedScore && !step.waitingForBonus) { review(step.savedScore,step.advanceAt); return; }
  let lastAnswers = "";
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
      if (result?.hint) label.textContent = result.hint;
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
