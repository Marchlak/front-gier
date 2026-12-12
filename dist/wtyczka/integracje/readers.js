"use strict";
const gameDate = (zone, time = Date.now()) => new Intl.DateTimeFormat("sv-SE", {timeZone:zone}).format(new Date(time));
function resetHint(day, zone) {
  if (day !== gameDate(zone)) return {hint:tekst("panel_zmiana_dnia")};
}
function stored(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function lolProgress() {
  const scores = {};
  for (const tile of document.querySelectorAll(".games-progress-container .game-wrapper")) {
    const icon = tile.querySelector(".main-image")?.getAttribute("src") || "";
    const mode = icon.match(/(?:^|\/)(classic|quote|ability|emoji|splash)\./i)?.[1].toLowerCase();
    if (!mode) continue;
    if (!tile.querySelector(".green-check")) {
      scores[mode] ??= null;
      continue;
    }
    const guesses = stored(mode+"_answers");
    const champion = Array.isArray(guesses) && guesses.at(-1);
    if (typeof champion === "string" && champion.trim()) {
      scores[mode] = champion.trim()+" · próby: "+guesses.length;
    }
  }
  return scores;
}
function lolResult(step) {
  const progress = lolProgress();
  const mode = location.pathname.split("/")[1];
  let score = step.savedScore || progress[mode];
  if (score === undefined) {
    const panel = document.querySelector(".end .finished");
    const tries = panel?.querySelector(".nb-tries .nth")?.textContent.trim();
    const champion = panel?.querySelector(".gg-name")?.textContent.trim();
    if (champion && /^[1-9]\d*$/.test(tries)) score = champion+" · próby: "+tries;
  }
  if (step.splashBonus) {
    const bonus = document.querySelector(".splash-name-finder");
    if (!bonus?.querySelector(".end-good-answer, .bad-end")) {
      const hint = tekst("panel_bonus_splash");
      if (score && !step.savedScore) return {score, lolProgress:progress, hint};
      if (score || bonus) return {hint};
      return;
    }
    if (score) return {score, lolProgress:progress, splashBonusAnswered:true};
  } else if (score) {
    return {score, lolProgress:progress};
  }
}
function hitResult(step) {
  const filter = [...document.querySelectorAll("label")].find(label => label.textContent.includes("Tylko polskie"));
  if (filter?.querySelector("input")?.checked) return {hint:tekst("panel_tylko_polskie")};
  const songs = {};
  const tiles = [...document.querySelectorAll("button[aria-pressed]")];
  for (const mode of step.remaining) {
    const tile = tiles.find(button => button.firstElementChild?.textContent.includes(mode));
    if (!tile) continue;
    const status = tile.lastElementChild?.textContent || "";
    const won = status.match(/✓\s*([1-6])\./);
    const score = won ? won[1]+"/6" : status.includes("Pudło") ? "Pudło · 6 prób" : null;
    if (!score) continue;
    // The title on the page belongs only to the selected category.
    const title = tile.getAttribute("aria-pressed") === "true" && document.querySelector("main h2.hero-rise");
    const song = title && title.textContent.trim();
    const artist = song && title.nextElementSibling?.querySelector("span")?.textContent.trim();
    songs[mode] = [score, song && [song,artist].filter(Boolean).join(" — ")].filter(Boolean).join(" · ").slice(0,300);
  }
  if (Object.keys(songs).length) return {songs};
}
function songScore(session) {
  if (!["won","lost"].includes(session?.state)) return;
  const data = session.gameData;
  if (session.state === "won" && !/^[1-5]$/.test(data?.guesses)) return;
  const score = session.state === "won" ? data.guesses+"/5" : "Pudło";
  if (!data?.answer?.track) return score;
  const title = [data.answer.track,data.answer.artist].filter(Boolean).join(" — ");
  return (score+" · "+title).slice(0,300);
}
async function localSongs(day, categories) {
  const scores = {};
  // Avoid creating a database before the game's own migrations run.
  if (!(await indexedDB.databases()).some(db => db.name === "game-store")) return scores;
  return new Promise((resolve,reject) => {
    const open = indexedDB.open("game-store");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains("sessions")) { db.close(); resolve(scores); return; }
      const tx = db.transaction("sessions");
      tx.oncomplete = () => resolve(scores);
      tx.onabort = () => reject(tx.error);
      for (const id of categories) {
        const read = tx.objectStore("sessions").get([day,"songless",id]);
        read.onsuccess = () => {
          const score = songScore(read.result);
          if (score) scores[id] = score;
        };
      }
      db.close();
    };
  });
}
let accountLookupAfter = 0;
async function songResults(step) {
  const day = gameDate("America/New_York",step.enteredAt);
  const scores = await localSongs(day,step.remaining).catch(() => ({}));
  if (Object.keys(scores).length) return {songs:scores};
  if (Date.now() < accountLookupAfter) return resetHint(day,"America/New_York");
  accountLookupAfter = Date.now()+6000;
  const url = new URL("https://api.lessgames.com/sessions");
  url.search = new URLSearchParams({game:"songless",challengeDate:day});
  const response = await fetch(url,{credentials:"include"});
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) accountLookupAfter = Date.now()+60000;
    return;
  }
  for (const row of await response.json()) {
    if (row.challengeDate !== day || row.game !== "songless" || !step.remaining.includes(row.categoryId)) continue;
    const score = songScore(row);
    if (score) scores[row.categoryId] = score;
  }
  if (Object.keys(scores).length) return {songs:scores};
  return resetHint(day,"America/New_York");
}
function bandleRecapPage() {
  // The progress container describes the current page. Its buttons list every page, even the last one.
  for (const bar of document.querySelectorAll("#root div[aria-label]")) {
    const page = bar.getAttribute("aria-label").match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/);
    if (!page || !bar.getClientRects().length || !bar.querySelector("button[aria-label]")) continue;
    const current = Number(page[1]);
    const total = Number(page[2]);
    if (current > 0 && current <= total) return {current,total};
  }
}
function bandleSong() {
  for (const block of document.querySelectorAll("#root div[aria-label]")) {
    const label = block.getAttribute("aria-label")?.trim();
    const lines = [...block.children].map(node => node.innerText?.trim()).filter(Boolean);
    const artist = lines.at(-1);
    const title = lines.at(-2)?.replace(/\s+/g," ");
    if (title && artist && label === artist+" - "+title) return title+" — "+artist;
    if (label && lines.includes(label)) return label;
  }
}
function bandleResult(step) {
  const path = location.pathname.replace(/\/$/,"");
  if (path === "/menu" && !step.openedDaily) {
    const daily = document.querySelector('img[src*="/ui/menu/daily."]')?.closest('[role="button"],button');
    if (daily) {
      step.openedDaily = true;
      daily.click();
    }
    return;
  }
  if (path !== "/post-game") return;
  const status = stored("status");
  const day = gameDate(undefined,step.enteredAt);
  if (status?.day !== day || status.isDaily === false || !(status.win || status.loose)) return resetHint(day);
  const limit = status.guesses?.length-1;
  if (!(limit > 0) || !Number.isInteger(status.step)) return;
  const page = bandleRecapPage();
  if (!page) return;
  // The first page shows the song. A fast click can take us past the stats page between polls.
  if (page.current === 1) step.bandleSong = bandleSong() || step.bandleSong;
  if (page.current < 3) return;
  const score = status.win ? status.step+"/"+limit : "Pudło · "+limit+" prób";
  return step.bandleSong ? (score+" · "+step.bandleSong).slice(0,300) : score;
}
function krillResultData(results) {
  if (!Array.isArray(results) || results.length !== 7 ||
      !results.every(round => Number.isFinite(round?.score) && round.score >= 0)) return;
  const rounds = results.map(round => {
    if (round.tier === "krillion") return 100;
    if (round.tier === "deepcut") return 85;
    return round.score;
  });
  const result = {score:results.reduce((sum,round) => sum+round.score,0)+" pkt",rounds};
  result.answers = krillAnswers(results);
  return result;
}
function krillAnswers(results) {
  if (!Array.isArray(results) || !results.length || !results.every(round => typeof round?.promptText === "string" && round.promptText.trim())) return;
  return results.map(round => ({
    question:round.promptText,
    answer:[round.rawAnswer,round.displayAnswer,round.answer].find(value => typeof value === "string" && value.trim()) ?? null,
    gamePoints:round.score
  }));
}
function krillPrefix() {
  const owner = localStorage.getItem("krillion:account-owner:v1");
  return owner ? "krillion:account:"+encodeURIComponent(owner)+":" : "";
}
function krillDayResult(day, entry, game) {
  const results = entry?.results ?? (game?.date === day && game.phase === "done" ? game.results : null);
  return krillResultData(results);
}
function krillResult(step) {
  const prefix = krillPrefix();
  const day = gameDate("America/New_York",step.enteredAt);
  // SURFACE moves the completed dive into today's history and clears the active game.
  const entry = stored(prefix+"krillion:stats:v1")?.history?.[day];
  const game = stored(prefix+"krillion:game:v1");
  const result = krillDayResult(day,entry,game);
  if (result) return result;
  if (Number.isInteger(entry?.score) && entry.score >= 0 && entry.score <= 700) return entry.score+" pkt";
  const answers = game?.date === day ? krillAnswers(game.results) : undefined;
  if (game?.date === day && game.phase === "feedback" && game.results?.length === 7) {
    return {answers,hint:tekst("panel_surface")};
  }
  if (answers) return {answers};
  return resetHint(day,"America/New_York");
}
let niszaSummarySince;
function niszaResult(step) {
  const day = gameDate("Europe/Warsaw",step.enteredAt);
  const game = stored("celuj:run:v4:"+day);
  const played = Array.isArray(game?.played) ? game.played : [];
  const answers = played.length && played.every(round => typeof round.question === "string" && Number.isInteger(round.points))
    ? played.map((round,i) => ({number:i+1,question:round.question,answer:round.answer || null,gamePoints:round.points}))
    : step.answers || [];
  const complete = rows => {
    const rounds = rows.map(row => row.gamePoints);
    return {score:rounds.reduce((sum,n) => sum+n,0)+" pkt",rounds,answers:rows};
  };
  if (game?.finished && played.length === 7 && answers.length === 7) return complete(answers);

  if (day !== gameDate("Europe/Warsaw")) return resetHint(day,"Europe/Warsaw");
  const panel = document.querySelector('section[aria-labelledby="summary-title"]');
  const header = panel?.querySelector("header");
  if (header && /wieczór/i.test(header.querySelector("p")?.textContent || "")) {
    const score = header.querySelector("p + p > span")?.textContent.trim();
    if (!/^\d+$/.test(score)) return;
    const rows = [...panel.querySelectorAll("ol li details > summary")].map(summary => {
      const [,question,answer,points] = summary.children;
      const label = answer?.textContent.trim();
      return {question:question?.textContent.trim(),answer:label && !/^bez odpowiedzi$/i.test(label) ? label : null,
        gamePoints:/^\d+$/.test(points?.textContent.trim()) ? Number(points.textContent.trim()) : NaN};
    });
    if (rows.length === 7 && rows.every(row => row.question && Number.isFinite(row.gamePoints)) &&
        rows.reduce((sum,row) => sum+row.gamePoints,0) === Number(score)) return complete(rows);
    if (answers.length === 7 && complete(answers).score === score+" pkt") return complete(answers);
    niszaSummarySince ??= Date.now();
    if (Date.now()-niszaSummarySince < 5000) return;
    return Number(score) === 0 ? {score:"0 pkt",rounds:Array(7).fill(0)} : score+" pkt";
  }

  // Account-backed games show the round feedback without writing the guest's local save.
  const form = document.querySelector("main form:has(#answer)");
  const feedback = form?.nextElementSibling;
  const question = form?.parentElement.querySelector("h1");
  const index = Number(question?.previousElementSibling?.textContent.match(/Pytanie\s+(\d+)\s+z 7/i)?.[1])-1;
  const points = feedback?.querySelector("p > span")?.textContent.match(/^\+(\d+) pkt$/);
  if (question && points && index >= 0 && index < 7) {
    const row = {number:index+1,question:question.textContent.trim(),
      answer:feedback.firstElementChild?.querySelector("p + p")?.textContent.trim() || null,gamePoints:Number(points[1])};
    const existing = answers.findIndex((entry,i) => (entry.number ?? i+1) === row.number);
    if (existing < 0) answers.push(row);
    else answers[existing] = row;
    answers.sort((a,b) => a.number-b.number);
  }
  if (answers.length) { step.answers = answers; return {answers}; }
}
const readers = {"LoLdle":lolResult,"Jaki to hit?":hitResult,Songless:songResults,Bandle:bandleResult,Krillion:krillResult,"Celuj w niszę!":niszaResult};
