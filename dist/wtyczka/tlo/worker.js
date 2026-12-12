"use strict";
importScripts("scoring.js");
importScripts("backup.js");
const lolSteps = [["classic","Klasyczny"],["quote","Cytat"],["ability","Umiejętność"],["emoji","Emotikony"],["splash","Splash"]]
  .map(([path, mode]) => ({game:"LoLdle", mode, url:"https://loldle.net/"+path, splashBonus:path === "splash"}));
const sequence = [
  ...lolSteps,
  ...["Hip-Hop/Rap","Pop","Rock","Wszystkie"].map(mode => ({game:"Jaki to hit?", mode, category:mode, url:"https://jakitohit.pl/"})),
  ...[["Top Hits",0],["Pop",3],["Rock",1],["Hip Hop",2],["EDM",4]]
    .map(([mode, category]) => ({game:"Songless", mode, category, url:"https://lessgames.com/songless"})),
  {game:"Bandle", url:"https://bandle.app/menu"},
  {game:"Krillion", url:"https://krillion.io/", review:true, manualNext:true},
  {game:"Celuj w niszę!", url:"https://wnisze.pl/", review:true, manualNext:true}
];
// These games share a single page for all categories. Keep their scoring slots in sequence order.
function categoryGroup(game, pattern) {
  const steps = sequence.filter(step => step.game === game);
  return {steps, start:sequence.indexOf(steps[0]), pattern};
}
const categoryGroups = {
  "Jaki to hit?":categoryGroup("Jaki to hit?", /^(?:[1-6]\/6|Pudło)(?: · |$)/),
  Songless:categoryGroup("Songless", /^(?:[1-5]\/5|Pudło)(?: · |$)/)
};
const home = chrome.runtime.getURL("seria/index.html");
const publicHome = "https://marchlak.github.io/front-gier/seria/";
chrome.action.onClicked.addListener(() => chrome.tabs.create({url:home+"?resume=1"}));
function localDay() {
  return new Intl.DateTimeFormat("sv-SE").format(new Date());
}
function previousDay(day) {
  const date = new Date(day+"T12:00:00Z");
  date.setUTCDate(date.getUTCDate()-1);
  return date.toISOString().slice(0,10);
}
function unfinished(run) {
  return Boolean(run && sequence[run.index] && (run.startedAt || run.index || run.scores?.length));
}
function homePage(url) {
  const base = url.split(/[?#]/)[0];
  return [home, publicHome, publicHome+"index.html"].includes(base);
}
function nextIndex(saved) {
  if (sequence[saved.index].game !== "LoLdle") return saved.index + 1;
  const unfinished = lolSteps.findIndex((step, i) => !saved.scores[i] || (step.splashBonus && !saved.splashBonusAnswered));
  return unfinished === -1 ? lolSteps.length : unfinished;
}
// LoLdle modes are chosen manually. A null deadline means the player pressed Stop.
function startCountdown(saved) {
  const nextStep = sequence[nextIndex(saved)];
  if (sequence[saved.index].manualNext || !nextStep || nextStep.game === "LoLdle" || saved.advanceAt !== undefined) return false;
  saved.advanceAt = Date.now() + 10_000;
  return true;
}
function stageUrl(saved, day) {
  if (sequence[saved.index]) return sequence[saved.index].url;
  const elapsed = saved.finishedAt-saved.startedAt;
  if (saved.index === sequence.length && sequence.every((_,i) => Boolean(saved.scores[i])) &&
      elapsed >= 0 && elapsed < 45*60*1000) {
    return chrome.runtime.getURL("proby/index.html?day="+day+"#1");
  }
  return day === localDay() ? home : home+"?day="+day;
}
function recordLolProgress(saved, progress) {
  let changed = false;
  for (const [i, step] of lolSteps.entries()) {
    if (saved.scores[i]) continue;
    const mode = new URL(step.url).pathname.slice(1);
    const score = progress?.[mode];
    if (typeof score === "string" && score.length <= 300 && / · próby: [1-9]\d*$/.test(score)) {
      saved.scores[i] = score;
      changed = true;
    }
  }
  return changed;
}
async function categoryState(saved, key, day, group, scores = {}) {
  const {steps,start,pattern} = group;
  let changed = false;
  const remaining = [];
  for (const [offset,step] of steps.entries()) {
    const index = start+offset;
    if (saved.scores[index]) continue;
    const score = scores?.[step.category];
    if (typeof score === "string" && pattern.test(score) && score.length <= 300) {
      saved.scores[index] = score;
      changed = true;
    } else {
      remaining.push(step.category);
    }
  }
  const done = remaining.length === 0;
  const index = done ? start+steps.length-1 : start+steps.findIndex(step => step.category === remaining[0]);
  // Old versions kept a separate countdown on each completed category.
  if (saved.index !== index || (!done && saved.advanceAt !== undefined)) {
    saved.index = index;
    delete saved.advanceAt;
    changed = true;
  }
  if (done && startCountdown(saved)) changed = true;
  if (changed) await chrome.storage.local.set({[key]:saved});
  const total = steps.length;
  const progress = "Kategorie "+(total-remaining.length)+"/"+total;
  return {game:steps[0].game,url:steps[0].url,day,index,remaining,progress,enteredAt:saved.currentGame?.enteredAt,
    savedScore:done ? progress : null,advanceAt:saved.advanceAt};
}
function validAnswers(answers) {
  return Array.isArray(answers) && answers.length >= 1 && answers.length <= 7 && answers.every(round =>
    typeof round?.question === "string" && round.question.trim() && round.question.length <= 2000 &&
    (round.answer === null || (typeof round.answer === "string" && round.answer.length <= 2000)) &&
    Number.isInteger(round.gamePoints) && round.gamePoints >= 0 && round.gamePoints <= 100);
}
async function handle(message, sender) {
  const tab = sender.tab?.id;
  if (tab == null || sender.frameId !== 0) return null;
  const today = localDay();
  const archive = home+"?archive=1";
  const internalHome = sender.url.split(/[?#]/)[0] === home;
  if (message.type === "openArchive" && homePage(sender.url)) {
    await chrome.tabs.update(tab,{url:archive});
    return {ok:true};
  }
  if (internalHome && message.type === "exportArchive") return exportArchive();
  if (internalHome && message.type === "importArchive") return importArchive(message.backup);
  if (message.type === "archive" && internalHome) {
    return finishedPatrols(await chrome.storage.local.get(null)).map(({day,total,limit,isRecord}) => ({day,total,limit,isRecord}));
  }
  if (message.type === "summary" && internalHome) {
    const requested = message.day || today;
    return finishedPatrols(await chrome.storage.local.get(null)).find(run => run.day === requested) || null;
  }
  // A tab owns its patrol's start date across midnight, even when the worker restarts.
  const session = await chrome.storage.session.get(["activeTab","activeDay","scanLol"]);
  const fromHome = homePage(sender.url);
  const yesterday = previousDay(today);
  const resumePrevious = internalHome && message.type === "start" && message.previousDay === yesterday;
  if (message.previousDay && !resumePrevious) return null;
  if (!fromHome && session.activeTab !== tab) return null;
  const day = fromHome ? (resumePrevious ? yesterday : today) : (session.activeDay || today);
  const key = "patrol:"+day;
  const saved = (await chrome.storage.local.get(key))[key] || {index:0, scores:[]};
  let step = sequence[saved.index];
  if (["progress","resume","start"].includes(message.type) && fromHome) {
    const inProgress = unfinished(saved);
    if (resumePrevious && !inProgress) return null;
    if (message.type === "progress" || (message.type === "resume" && !inProgress)) {
      const previousKey = "patrol:"+yesterday;
      const previous = internalHome && (await chrome.storage.local.get(previousKey))[previousKey];
      return {inProgress, previousDay:unfinished(previous) ? yesterday : null};
    }
    if (!step) {
      await chrome.tabs.update(tab,{url:home});
      return {ok:true};
    }
    if (!inProgress) saved.startedAt = Date.now();
    if (step.game === "LoLdle") {
      const unfinished = nextIndex(saved);
      if (unfinished < lolSteps.length) {
        saved.index = unfinished;
        delete saved.advanceAt;
      }
    } else {
      const group = categoryGroups[step.game];
      if (group) saved.index = group.start;
      while (sequence[saved.index] && !sequence[saved.index].manualNext && saved.scores[saved.index]) saved.index++;
      delete saved.advanceAt;
    }
    await chrome.storage.local.set({[key]:saved});
    await chrome.storage.session.set({activeTab:tab,activeDay:day,scanLol:sequence[saved.index]?.game === "LoLdle"});
    await chrome.tabs.update(tab,{url:stageUrl(saved,day)});
    return {ok:true};
  }
  if (!step || fromHome) return null;
  const source = new URL(sender.url);
  if (source.origin !== new URL(step.url).origin) return null;
  // On same-document navigation sender.url can still point to the previous mode.
  if (["LoLdle","Bandle"].includes(step.game) && typeof message.path === "string") source.pathname = message.path;
  const path = source.pathname.replace(/\/$/,"");
  // Discard timers from older versions, including an already expired Krillion countdown.
  if (saved.advanceAt !== undefined &&
      (step.manualNext || (step.game === "LoLdle" && nextIndex(saved) < lolSteps.length))) {
    delete saved.advanceAt;
    await chrome.storage.local.set({[key]:saved});
  }
  if (message.type === "state" && step.game === "LoLdle") {
    const index = lolSteps.findIndex(mode => new URL(mode.url).pathname === path);
    if (index === -1) return null;
    if (session.scanLol && message.scanPending) return {waitingForModes:true};

    const changed = recordLolProgress(saved, message.lolProgress);
    let target = index;
    if (session.scanLol) {
      // On entry, open the first unfinished mode if LoLdle already has today's result here.
      const unfinished = nextIndex(saved);
      if (saved.scores[index] && unfinished < lolSteps.length) target = unfinished;
      await chrome.storage.session.remove("scanLol");
    }
    if (changed || saved.index !== target) {
      saved.index = target;
      await chrome.storage.local.set({[key]:saved});
    }
    if (target !== index) {
      await chrome.tabs.update(tab,{url:lolSteps[target].url});
      return null;
    }
    step = lolSteps[index];
  }
  const inStage = step.game === "Bandle" ? ["/menu","/daily","/game","/post-game"].includes(path) : path === new URL(step.url).pathname.replace(/\/$/,"");
  const savedScore = saved.scores[saved.index];
  if (!inStage) return null;
  if (message.type === "skipGame") {
    if (message.day !== day || message.index !== saved.index || message.game !== step.game) return null;
    const end = sequence.findLastIndex(item => item.game === step.game);
    for (let i=sequence.findIndex(item => item.game === step.game); i<=end; i++) {
      if (!saved.scores[i]) saved.scores[i] = "Pominięto";
    }
    saved.index = end+1;
    delete saved.advanceAt;
    if (saved.index === sequence.length && !saved.finishedAt) saved.finishedAt = Date.now();
    await chrome.storage.local.set({[key]:saved});
    await chrome.tabs.update(tab,{url:stageUrl(saved,day)});
    return {ok:true};
  }
  // Pin dated puzzles when entering each game, not when starting the patrol.
  if (message.type === "state" && ["Bandle","Songless","Krillion","Celuj w niszę!"].includes(step.game)) {
    if (saved.currentGame?.name !== step.game) {
      saved.currentGame = {name:step.game, enteredAt:Date.now()};
      await chrome.storage.local.set({[key]:saved});
    }
  }
  const group = categoryGroups[step.game];
  if (group) {
    if (message.type === "state") return categoryState(saved,key,day,group);
    if (message.type === "songResults" && message.day === day) {
      return categoryState(saved,key,day,group,message.songs);
    }
    // Reject individual results and stale navigation from older versions until the group is complete.
    if (message.type === "result" || saved.index !== group.start+group.steps.length-1 ||
        !group.steps.every((_,i) => Boolean(saved.scores[group.start+i]))) return null;
  }
  if (message.type === "state") {
    if (savedScore && startCountdown(saved)) await chrome.storage.local.set({[key]:saved});
    return {...step,index:saved.index,day,savedScore,advanceAt:saved.advanceAt,enteredAt:saved.currentGame?.enteredAt,
      ...(step.splashBonus && {waitingForBonus:!saved.splashBonusAnswered}),
      ...(step.game === "Celuj w niszę!" && {answers:saved.niszaAnswers})};
  }
  if (message.day !== day || message.index !== saved.index) return null;
  if (message.type === "answers" || message.type === "result") {
    if (step.review && validAnswers(message.answers)) {
      const field = step.game === "Krillion" ? "krillionAnswers" : "niszaAnswers";
      if (message.answers.length >= (saved[field]?.length || 0)) saved[field] = message.answers;
      if (message.type === "answers") {
        await chrome.storage.local.set({[key]:saved});
        return {ok:true};
      }
    }
  }
  if (message.type === "result") {
    if (typeof message.score !== "string" || !message.score.trim() || message.score.length > 300) return null;
    if (step.splashBonus && message.splashBonusAnswered === true) saved.splashBonusAnswered = true;
    if (saved.index === sequence.length-1 && !saved.finishedAt) saved.finishedAt = Date.now();
    saved.scores[saved.index] = message.score;
    if (step.game === "LoLdle") recordLolProgress(saved, message.lolProgress);
    if (step.review && Array.isArray(message.rounds) && message.rounds.length === 7 &&
        message.rounds.every(n => Number.isFinite(n) && n >= 0)) {
      (saved.rounds ??= {})[saved.index] = message.rounds;
    }
    startCountdown(saved);
    await chrome.storage.local.set({[key]:saved});
    return {ok:true,advanceAt:saved.advanceAt,waitingForBonus:step.splashBonus && !saved.splashBonusAnswered};
  }
  if (!savedScore || (step.splashBonus && !saved.splashBonusAnswered)) return null;
  if (message.type === "stop") {
    if (saved.advanceAt === undefined) return null;
    saved.advanceAt = null;
    await chrome.storage.local.set({[key]:saved});
    return {ok:true};
  }
  if (message.type === "advance" && typeof saved.advanceAt !== "number") return null;
  if (message.type !== "next" && message.type !== "advance") return null;
  if (message.type === "advance" && Date.now() < saved.advanceAt) return null;
  delete saved.advanceAt;
  saved.index = nextIndex(saved);
  await chrome.storage.local.set({[key]:saved});
  const next = stageUrl(saved,day);
  if (next === step.url || next === source.href) await chrome.tabs.reload(tab);
  else await chrome.tabs.update(tab,{url:next});
  return {ok:true};
}
// Serialize updates so duplicate results and simultaneous starts cannot skip a stage.
let pending = Promise.resolve();
chrome.runtime.onMessage.addListener((message,sender,reply) => {
  const task = pending.then(() => handle(message,sender));
  pending = task.catch(() => {});
  task.then(reply, () => reply(null));
  return true;
});
