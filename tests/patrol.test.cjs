"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadWorker() {
  const local = {};
  const session = { activeTab: 1 };
  const destinations = [];
  const opened = [];
  const windows = [];
  let clickIcon;
  function storage(db) {
    return {
      get: async () => structuredClone(db),
      set: async (changes) => Object.assign(db, structuredClone(changes)),
    };
  }
  const chrome = {
    runtime: { getURL: (file) => "chrome-extension://test/" + file, onMessage: { addListener() {} } },
    action: { onClicked: { addListener(listener) { clickIcon = listener; } } },
    tabs: {
      create: async ({ url }) => opened.push(url),
      update: async (id, { url }) => destinations.push(url),
    },
    windows: { update: async (id, { state }) => windows.push([id, state]) },
    storage: { local: storage(local), session: storage(session) },
  };
  const ctx = vm.createContext({ chrome, URL, importScripts: load });
  function load(file) {
    const source = readFileSync(path.join(__dirname, "../dist/wtyczka/tlo", file), "utf8");
    vm.runInContext(source, ctx, { filename: file });
  }
  load("worker.js");
  const home = chrome.runtime.getURL("seria/index.html");
  const day = ctx.localDay();
  const key = "patrol:" + day;
  const send = (url, type, extra = {}, id = 1) =>
    ctx.handle({ type, day, index: local[key]?.index, ...extra }, { tab: { id, windowId: 7 }, frameId: 0, url });
  return { local, key, home, send, destinations, session, ctx, clickIcon, opened, windows };
}

test("Ikona otwiera menu, a dopiero Kontynuuj przenosi patrol do nowej karty", async () => {
  const { local, key, home, send, destinations, session, clickIcon, opened } = loadWorker();
  const saved = { index: 1, startedAt: Date.now() - 60000, scores: ["Annie · próby: 1"] };
  local[key] = structuredClone(saved);

  await clickIcon();
  assert.deepEqual(opened, [home]);
  assert.equal((await send(opened[0], "progress", {}, 2)).inProgress, true);
  assert.deepEqual(destinations, []);
  assert.deepEqual(local[key], saved);
  assert.equal(session.activeTab, 1);

  await send(opened[0], "start", {}, 2);
  assert.deepEqual(destinations, ["https://loldle.net/quote"]);
  assert.equal(session.activeTab, 2);
  assert.deepEqual(local[key], saved);
});

test("Po krótkim patrolu przycisk Podsumowanie otwiera od razu prywatny wynik", async () => {
  const { local, key, home, send, destinations } = loadWorker();
  const game = "https://wnisze.pl/";
  local[key] = {
    index: 16,
    startedAt: Date.now() - 60000,
    scores: [
      ...Array(5).fill("Annie · próby: 1"),
      ...Array(4).fill("1/6"),
      ...Array(5).fill("1/5"),
      "1/6",
      "700 pkt",
    ],
    rounds: { 15: Array(7).fill(100) },
  };
  const result = { score: "595 pkt", rounds: Array(7).fill(85) };
  assert.equal(await send(game, "result", result, 2), null);
  const response = await send(game, "result", result);
  assert.equal(response.ok, true);
  assert.equal(response.advanceAt, undefined);
  await send(home, "start");
  assert.equal(destinations.at(-1), game);
  assert.equal(await send(game, "advance"), null);
  assert.equal((await send(home, "archive")).length, 0);
  await send(game, "next");
  assert.equal(destinations.at(-1), home);
  assert.equal((await send(home, "summary")).total, 630);
  assert.equal((await send(home + "?archive=1", "archive")).length, 1);
  const site = "https://marchlak.github.io/front-gier/seria/";
  assert.equal(await send(site, "summary"), null);
  assert.equal(await send(site, "archive"), null);
  assert.equal((await send(site, "progress")).inProgress, false);
});

test("Pominięcie ostatniej gry od razu otwiera podsumowanie i zapisuje patrol", async () => {
  const { local, key, home, send, destinations } = loadWorker();
  local[key] = { index: 16, startedAt: Date.now() - 60000, scores: Array(16).fill("Pominięto") };
  await send("https://wnisze.pl/", "skipGame", { game: "Celuj w niszę!" });
  assert.deepEqual(destinations, [home]);
  assert.equal((await send(home, "summary")).total, 0);
  assert.equal((await send(home, "archive")).length, 1);
});

test("Jaki to hit? zaczyna odliczanie po komplecie wyników i zachowuje Stop", async () => {
  const { local, key, send, destinations } = loadWorker();
  const game = "https://jakitohit.pl/";
  local[key] = { index: 5, scores: Array(5).fill("Annie · próby: 1") };
  const part = await send(game, "songResults", { songs: { Wszystkie: "2/6", Rock: "Pudło", Pop: "1/6" } });
  assert.equal(part.progress, "Kategorie 3/4");
  assert.equal(part.advanceAt, undefined);
  assert.equal(await send(game, "next"), null);
  const done = await send(game, "songResults", { songs: { "Hip-Hop/Rap": "4/6" } });
  assert.equal(done.progress, "Kategorie 4/4");
  assert.ok(done.advanceAt > Date.now());
  await send(game, "stop");
  assert.equal((await send(game, "state")).advanceAt, null);
  assert.equal(await send(game, "advance"), null);
  await send(game, "next");
  assert.deepEqual(destinations, ["https://lessgames.com/songless"]);
});

test("Po północy sesja i wynik nadal należą do dnia startu", async () => {
  const { ctx, local, key, home, send, session, destinations } = loadWorker();
  const day = key.slice(7);
  const tomorrow = new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
  await send(home, "start");
  assert.equal(session.activeDay, day);
  Object.assign(local[key], { index: 16, scores: Array(16).fill("Pominięto"), startedAt: Date.now() - 3_600_000 });
  const game = "https://wnisze.pl/";
  const before = await send(game, "state");
  ctx.localDay = () => tomorrow;
  assert.equal((await send(game, "state")).enteredAt, before.enteredAt);
  assert.equal((await send(game, "state")).day, day);
  assert.equal((await send(home, "progress")).previousDay, day);
  assert.equal(await send(home, "start", { previousDay: "2000-01-01" }), null);
  delete session.activeDay;
  await send(home, "start", { previousDay: day });
  assert.equal(session.activeDay, day);
  assert.equal(destinations.at(-1), game);
  await send(game, "skipGame", { game: "Celuj w niszę!" });
  assert.equal(destinations.at(-1), home + "?day=" + day);
  assert.equal(local["patrol:" + tomorrow], undefined);
  assert.equal((await send(home, "summary", { day })).total, 0);
  assert.equal((await send(home, "progress")).previousDay, null);
  await send(home, "start");
  assert.equal(session.activeDay, tomorrow);
  assert.equal(local["patrol:" + tomorrow].index, 0);
});

test("Pominięcie obejmuje tylko brakujące wyniki bieżącej gry i wymaga aktywnej karty", async () => {
  const { local, key, send, destinations } = loadWorker();
  const url = "https://jakitohit.pl/";
  local[key] = { index: 5, scores: [...Array(5).fill("Pominięto"), null, "2/6"] };
  const msg = { game: "Jaki to hit?" };
  assert.equal(await send(url, "skipGame", msg, 2), null);
  assert.equal(await send(url, "skipGame", { ...msg, day: "1999-12-31" }), null);
  assert.equal(await send(url, "skipGame", { ...msg, index: 6 }), null);
  assert.equal(await send(url, "skipGame", { game: "Songless" }), null);
  assert.equal((await send(url, "skipGame", msg)).ok, true);
  assert.equal(await send(url, "skipGame", msg), null);
  assert.equal(local[key].index, 9);
  assert.deepEqual(local[key].scores.slice(5), ["Pominięto", "2/6", "Pominięto", "Pominięto"]);
  assert.deepEqual(destinations, ["https://lessgames.com/songless"]);
});

test("Kopia przenosi ukończone patrole z odpowiedziami bez nadpisywania zapisów", async () => {
  const { local, key, home, send } = loadWorker();
  const site = "https://marchlak.github.io/front-gier/seria/";
  local[key] = { index: 5, scores: [] };
  local["patrol:2025-01-01"] = {
    index: 17, scores: [...Array(15).fill("Pominięto"), "595 pkt", "Pominięto"],
    rounds: { 15: Array(7).fill(85) }, advanceAt: 123,
    krillionAnswers: [{ question: "Pytanie", answer: "Odpowiedź", gamePoints: 85 }],
  };
  assert.equal(await send(site, "exportArchive"), null);
  const backup = await send(home, "exportArchive");
  assert.equal(backup.runs.length, 1);
  assert.equal(backup.runs[0].advanceAt, undefined);
  backup.runs.push({ ...backup.runs[0], day: key.slice(7) }, { ...backup.runs[0], day: "2025-01-02" });
  assert.equal(await send(site, "importArchive", { backup }), null);
  const result = await send(home, "importArchive", { backup });
  assert.equal(result.added, 1);
  assert.equal(result.skipped, 2);
  assert.equal(local[key].index, 5);
  assert.equal(local["patrol:2025-01-02"].krillionAnswers[0].answer, "Odpowiedź");
  assert.equal((await send(home, "summary", { day: "2025-01-02" })).total, 100);
  assert.equal((await send(home, "importArchive", { backup })).added, 0);
});

test("Błąd jednego dnia odrzuca cały import", async () => {
  const { local, home, send } = loadWorker();
  const valid = { day: "2025-01-01", scores: Array(17).fill("Pominięto") };
  for (const invalid of [{ day: "2025-02-29" }, { scores: [1] }, { rounds: { 15: Array(7).fill(-1) } }]) {
    const backup = { format: "front-gier", version: 1, runs: [valid, { ...valid, day: "2025-01-02", ...invalid }] };
    assert.equal((await send(home, "importArchive", { backup })).error, "archiwum_plik_blad");
    assert.deepEqual(local, {});
  }
});

test("Po resecie Krillion i Nisza czytają datę wejścia według własnej strefy", () => {
  const data = {};
  const ctx = vm.createContext({ localStorage: { getItem: key => JSON.stringify(data[key]) }, tekst: key => key });
  vm.runInContext(readFileSync(path.join(__dirname, "../dist/wtyczka/integracje/readers.js"), "utf8"), ctx);
  const step = { enteredAt: Date.parse("2025-01-01T23:30:00Z") };
  data["krillion:stats:v1"] = { history: { "2025-01-01": { score: 125 }, "2025-01-02": { score: 400 } } };
  data["celuj:run:v4:2025-01-02"] = { finished: true, played: Array(7).fill({ question: "A", points: 10 }) };
  assert.equal(ctx.krillResult(step), "125 pkt");
  assert.equal(ctx.niszaResult(step).score, "70 pkt");
  delete data["krillion:stats:v1"].history["2025-01-01"];
  assert.equal(ctx.krillResult(step).hint, "panel_zmiana_dnia");
});

test("Pełny ekran strony publicznej przechodzi na okno, zanim otworzy się pierwsza gra", async () => {
  const { send, destinations, windows } = loadWorker();
  const site = "https://marchlak.github.io/front-gier/seria/";

  await send(site, "start", { fullscreen: true });
  assert.deepEqual(windows, [[7, "fullscreen"]]);
  assert.deepEqual(destinations, ["https://loldle.net/classic"]);

  const other = loadWorker();
  await other.send(site, "start", { fullscreen: false });
  assert.deepEqual(other.windows, []);
});
